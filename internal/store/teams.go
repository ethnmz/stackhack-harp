package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgconn"
)

// MaxTeamSize is the most members a team can have (the MLH norm).
const MaxTeamSize = 4

// TeamLookingForOptions are the roles a team can say it is looking for.
var TeamLookingForOptions = []string{
	"frontend", "backend", "design", "data_ai", "hardware", "beginner_friendly",
}

var (
	ErrTeamFull      = fmt.Errorf("%w: team is full", ErrConflict)
	ErrTeamLocked    = fmt.Errorf("%w: team is not accepting new members", ErrConflict)
	ErrAlreadyOnTeam = fmt.Errorf("%w: you are already on a team", ErrConflict)
	ErrTeamNameTaken = fmt.Errorf("%w: that team name is taken", ErrConflict)
	ErrNotOnTeam     = fmt.Errorf("%w: you are not on a team", ErrNotFound)
	ErrNotCaptain    = errors.New("only the team captain can do that")
)

// TeamMemberPublic is what anyone browsing teams sees about a member:
// first name and last initial only. No contact details.
type TeamMemberPublic struct {
	FirstName   string `json:"first_name"`
	LastInitial string `json:"last_initial"`
}

// TeamSummary is a team as shown in the public list.
type TeamSummary struct {
	ID          string             `json:"id"`
	Name        string             `json:"name"`
	LookingFor  []string           `json:"looking_for"`
	IsLocked    bool               `json:"is_locked"`
	MemberCount int                `json:"member_count"`
	MaxSize     int                `json:"max_size"`
	Members     []TeamMemberPublic `json:"members"`
	CreatedAt   time.Time          `json:"created_at"`
}

// TeamMember is a member as seen by their own teammates (and admins).
type TeamMember struct {
	UserID     string    `json:"user_id"`
	FirstName  string    `json:"first_name"`
	LastName   string    `json:"last_name"`
	University string    `json:"university"`
	Discord    *string   `json:"discord"`
	IsCaptain  bool      `json:"is_captain"`
	IsYou      bool      `json:"is_you"`
	JoinedAt   time.Time `json:"joined_at"`
}

// TeamDetail is a team with full member info, for its own members.
type TeamDetail struct {
	ID         string       `json:"id"`
	Name       string       `json:"name"`
	LookingFor []string     `json:"looking_for"`
	IsLocked   bool         `json:"is_locked"`
	MaxSize    int          `json:"max_size"`
	Members    []TeamMember `json:"members"`
	CreatedAt  time.Time    `json:"created_at"`
}

// MarkViewer flags the member who is looking at the team.
func (t *TeamDetail) MarkViewer(userID string) {
	for i := range t.Members {
		t.Members[i].IsYou = t.Members[i].UserID == userID
	}
}

// TeamUpdate holds the captain-editable fields.
type TeamUpdate struct {
	Name       string
	LookingFor []string
	IsLocked   bool
}

type TeamsStore struct {
	db *sql.DB
}

// Names come from the application answers. A preferred name wins over the
// legal first name when the applicant gave one.
const memberFirstNameSQL = `COALESCE(NULLIF(trim(a.responses->>'preferred_name'), ''), NULLIF(trim(a.responses->>'first_name'), ''), 'Hacker')`
const memberLastNameSQL = `COALESCE(trim(a.responses->>'last_name'), '')`

func isUniqueViolation(err error, constraint string) bool {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return constraint == "" || pgErr.ConstraintName == constraint
	}
	return false
}

// List returns every team that has at least one member: open teams first,
// newest first within each group.
func (s *TeamsStore) List(ctx context.Context) ([]TeamSummary, error) {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	query := `
		SELECT t.id, t.name, t.looking_for, t.is_locked, t.created_at,
			count(m.user_id)::int AS member_count,
			json_agg(json_build_object(
				'first_name', ` + memberFirstNameSQL + `,
				'last_initial', upper(left(` + memberLastNameSQL + `, 1))
			) ORDER BY m.joined_at) AS members
		FROM teams t
		JOIN team_members m ON m.team_id = t.id
		LEFT JOIN applications a ON a.user_id = m.user_id
		GROUP BY t.id
		ORDER BY (NOT t.is_locked AND count(m.user_id) < $1) DESC, t.created_at DESC
	`

	rows, err := s.db.QueryContext(ctx, query, MaxTeamSize)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	teams := []TeamSummary{}
	for rows.Next() {
		var t TeamSummary
		var lookingFor StringArray
		var members []byte
		if err := rows.Scan(&t.ID, &t.Name, &lookingFor, &t.IsLocked, &t.CreatedAt, &t.MemberCount, &members); err != nil {
			return nil, err
		}
		t.LookingFor = nonNilStrings(lookingFor)
		t.MaxSize = MaxTeamSize
		if err := json.Unmarshal(members, &t.Members); err != nil {
			return nil, err
		}
		teams = append(teams, t)
	}
	return teams, rows.Err()
}

// GetTeamIDForUser returns the team the user is on, or ErrNotOnTeam.
func (s *TeamsStore) GetTeamIDForUser(ctx context.Context, userID string) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	var teamID string
	err := s.db.QueryRowContext(ctx, `SELECT team_id FROM team_members WHERE user_id = $1`, userID).Scan(&teamID)
	if errors.Is(err, sql.ErrNoRows) {
		return "", ErrNotOnTeam
	}
	return teamID, err
}

// GetDetail returns a team with full member details.
func (s *TeamsStore) GetDetail(ctx context.Context, teamID string) (*TeamDetail, error) {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	var t TeamDetail
	var lookingFor StringArray
	err := s.db.QueryRowContext(ctx,
		`SELECT id, name, looking_for, is_locked, created_at FROM teams WHERE id = $1`, teamID,
	).Scan(&t.ID, &t.Name, &lookingFor, &t.IsLocked, &t.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	t.LookingFor = nonNilStrings(lookingFor)
	t.MaxSize = MaxTeamSize

	rows, err := s.db.QueryContext(ctx, `
		SELECT m.user_id, `+memberFirstNameSQL+`, `+memberLastNameSQL+`,
			COALESCE(trim(a.responses->>'university'), ''), m.discord, m.joined_at
		FROM team_members m
		LEFT JOIN applications a ON a.user_id = m.user_id
		WHERE m.team_id = $1
		ORDER BY m.joined_at, m.user_id
	`, teamID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	t.Members = []TeamMember{}
	for rows.Next() {
		var m TeamMember
		if err := rows.Scan(&m.UserID, &m.FirstName, &m.LastName, &m.University, &m.Discord, &m.JoinedAt); err != nil {
			return nil, err
		}
		m.IsCaptain = len(t.Members) == 0
		t.Members = append(t.Members, m)
	}
	return &t, rows.Err()
}

// Create makes a team and adds the creator as its first member (captain).
func (s *TeamsStore) Create(ctx context.Context, userID, name string, lookingFor []string, discord *string) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()

	var teamID string
	err = tx.QueryRowContext(ctx,
		`INSERT INTO teams (name, looking_for) VALUES ($1, $2) RETURNING id`,
		name, StringArray(nonNilStrings(lookingFor)),
	).Scan(&teamID)
	if isUniqueViolation(err, "teams_name_lower_key") {
		return "", ErrTeamNameTaken
	}
	if err != nil {
		return "", err
	}

	_, err = tx.ExecContext(ctx,
		`INSERT INTO team_members (team_id, user_id, discord) VALUES ($1, $2, $3)`,
		teamID, userID, discord,
	)
	if isUniqueViolation(err, "team_members_user_id_key") {
		return "", ErrAlreadyOnTeam
	}
	if err != nil {
		return "", err
	}

	return teamID, tx.Commit()
}

// Join adds the user to a team if it is open and has room. The team row is
// locked for the duration so two people can't take the last spot at once.
func (s *TeamsStore) Join(ctx context.Context, teamID, userID string, discord *string) error {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var locked bool
	err = tx.QueryRowContext(ctx, `SELECT is_locked FROM teams WHERE id = $1 FOR UPDATE`, teamID).Scan(&locked)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	if locked {
		return ErrTeamLocked
	}

	var count int
	if err := tx.QueryRowContext(ctx, `SELECT count(*) FROM team_members WHERE team_id = $1`, teamID).Scan(&count); err != nil {
		return err
	}
	if count == 0 {
		return ErrNotFound
	}
	if count >= MaxTeamSize {
		return ErrTeamFull
	}

	_, err = tx.ExecContext(ctx,
		`INSERT INTO team_members (team_id, user_id, discord) VALUES ($1, $2, $3)`,
		teamID, userID, discord,
	)
	if isUniqueViolation(err, "") {
		return ErrAlreadyOnTeam
	}
	if err != nil {
		return err
	}
	return tx.Commit()
}

// captainID returns the longest-standing member of a team. Must run inside a
// transaction that has locked the team row.
func captainID(ctx context.Context, tx *sql.Tx, teamID string) (string, error) {
	var id string
	err := tx.QueryRowContext(ctx,
		`SELECT user_id FROM team_members WHERE team_id = $1 ORDER BY joined_at, user_id LIMIT 1`, teamID,
	).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return "", ErrNotFound
	}
	return id, err
}

// lockUsersTeam finds and locks the user's team, returning its ID.
func lockUsersTeam(ctx context.Context, tx *sql.Tx, userID string) (string, error) {
	var teamID string
	err := tx.QueryRowContext(ctx, `
		SELECT t.id FROM teams t
		JOIN team_members m ON m.team_id = t.id
		WHERE m.user_id = $1
		FOR UPDATE OF t
	`, userID).Scan(&teamID)
	if errors.Is(err, sql.ErrNoRows) {
		return "", ErrNotOnTeam
	}
	return teamID, err
}

// Leave removes the user from their team. The next longest-standing member
// becomes captain; the team is deleted when its last member leaves.
func (s *TeamsStore) Leave(ctx context.Context, userID string) error {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	teamID, err := lockUsersTeam(ctx, tx, userID)
	if err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM team_members WHERE user_id = $1`, userID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx,
		`DELETE FROM teams WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM team_members WHERE team_id = $1)`, teamID,
	); err != nil {
		return err
	}
	return tx.Commit()
}

// Update changes the team's details. Captain only.
func (s *TeamsStore) Update(ctx context.Context, userID string, u TeamUpdate) error {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	teamID, err := lockUsersTeam(ctx, tx, userID)
	if err != nil {
		return err
	}
	captain, err := captainID(ctx, tx, teamID)
	if err != nil {
		return err
	}
	if captain != userID {
		return ErrNotCaptain
	}

	_, err = tx.ExecContext(ctx,
		`UPDATE teams SET name = $2, looking_for = $3, is_locked = $4 WHERE id = $1`,
		teamID, u.Name, StringArray(nonNilStrings(u.LookingFor)), u.IsLocked,
	)
	if isUniqueViolation(err, "teams_name_lower_key") {
		return ErrTeamNameTaken
	}
	if err != nil {
		return err
	}
	return tx.Commit()
}

// RemoveMember removes a teammate. Captain only; the captain can't remove
// themselves (they leave instead).
func (s *TeamsStore) RemoveMember(ctx context.Context, captainUserID, memberUserID string) error {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	teamID, err := lockUsersTeam(ctx, tx, captainUserID)
	if err != nil {
		return err
	}
	captain, err := captainID(ctx, tx, teamID)
	if err != nil {
		return err
	}
	if captain != captainUserID {
		return ErrNotCaptain
	}
	if memberUserID == captainUserID {
		return fmt.Errorf("%w: use leave to remove yourself", ErrConflict)
	}

	res, err := tx.ExecContext(ctx,
		`DELETE FROM team_members WHERE team_id = $1 AND user_id = $2`, teamID, memberUserID,
	)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return tx.Commit()
}

// DeleteOwn deletes the user's team. Captain only.
func (s *TeamsStore) DeleteOwn(ctx context.Context, userID string) error {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	teamID, err := lockUsersTeam(ctx, tx, userID)
	if err != nil {
		return err
	}
	captain, err := captainID(ctx, tx, teamID)
	if err != nil {
		return err
	}
	if captain != userID {
		return ErrNotCaptain
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM teams WHERE id = $1`, teamID); err != nil {
		return err
	}
	return tx.Commit()
}

// SetDiscord updates the user's own Discord handle on their team.
func (s *TeamsStore) SetDiscord(ctx context.Context, userID string, discord *string) error {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	res, err := s.db.ExecContext(ctx, `UPDATE team_members SET discord = $2 WHERE user_id = $1`, userID, discord)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotOnTeam
	}
	return nil
}

// AdminList returns every team with full member details, for moderation.
func (s *TeamsStore) AdminList(ctx context.Context) ([]TeamDetail, error) {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	rows, err := s.db.QueryContext(ctx, `SELECT id FROM teams ORDER BY created_at DESC`)
	if err != nil {
		return nil, err
	}
	var ids []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			rows.Close()
			return nil, err
		}
		ids = append(ids, id)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}

	teams := []TeamDetail{}
	for _, id := range ids {
		t, err := s.GetDetail(ctx, id)
		if errors.Is(err, ErrNotFound) {
			continue
		}
		if err != nil {
			return nil, err
		}
		if len(t.Members) == 0 {
			continue
		}
		teams = append(teams, *t)
	}
	return teams, nil
}

// AdminDelete deletes any team.
func (s *TeamsStore) AdminDelete(ctx context.Context, teamID string) error {
	ctx, cancel := context.WithTimeout(ctx, QueryTimeoutDuration)
	defer cancel()

	res, err := s.db.ExecContext(ctx, `DELETE FROM teams WHERE id = $1`, teamID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

func nonNilStrings(in []string) []string {
	if in == nil {
		return []string{}
	}
	return in
}

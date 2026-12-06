package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"unicode/utf8"

	"github.com/go-chi/chi/v5"
	"github.com/hackutd/harp/internal/store"
)

// Team matchmaking. Any hacker who has submitted an application can browse
// public teams, create one, or join one with room. One team per person,
// MaxTeamSize members per team. Contact info (Discord) is only shown to
// teammates, never on the public list.

const (
	teamNameMinLen   = 2
	teamNameMaxLen   = 40
	teamDiscordMaxLn = 64
)

type TeamCreatePayload struct {
	Name       string   `json:"name"`
	LookingFor []string `json:"looking_for"`
	Discord    *string  `json:"discord"`
}

type TeamJoinPayload struct {
	Discord *string `json:"discord"`
}

type TeamUpdatePayload struct {
	Name       string   `json:"name"`
	LookingFor []string `json:"looking_for"`
	IsLocked   bool     `json:"is_locked"`
}

type TeamDiscordPayload struct {
	Discord *string `json:"discord"`
}

type TeamListResponse struct {
	Teams    []store.TeamSummary `json:"teams"`
	MyTeamID *string             `json:"my_team_id"`
}

type MyTeamResponse struct {
	Eligible         bool              `json:"eligible"`
	Team             *store.TeamDetail `json:"team"`
	SuggestedDiscord *string           `json:"suggested_discord"`
	LookingForOpts   []string          `json:"looking_for_options"`
	MaxSize          int               `json:"max_size"`
}

type AdminTeamListResponse struct {
	Teams []store.TeamDetail `json:"teams"`
}

var uuidPattern = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

var errTeamsNotEligible = errors.New("submit your application to use teams")

// teamEligibleApplication returns the caller's application if they have
// submitted it (any status past draft), or nil if they haven't.
func (app *application) teamEligibleApplication(r *http.Request, user *store.User) (*store.Application, error) {
	a, err := app.store.Application.GetByUserID(r.Context(), user.ID)
	if errors.Is(err, store.ErrNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	if a.Status == store.StatusDraft {
		return nil, nil
	}
	return a, nil
}

// requireTeamEligible writes the error response itself and returns false when
// the caller can't use teams.
func (app *application) requireTeamEligible(w http.ResponseWriter, r *http.Request) (*store.User, bool) {
	user := getUserFromContext(r.Context())
	if user == nil {
		app.unauthorizedErrorResponse(w, r, nil)
		return nil, false
	}
	a, err := app.teamEligibleApplication(r, user)
	if err != nil {
		app.internalServerError(w, r, err)
		return nil, false
	}
	if a == nil {
		writeJSONError(w, http.StatusForbidden, errTeamsNotEligible.Error())
		return nil, false
	}
	return user, true
}

func cleanTeamName(name string) (string, error) {
	name = strings.Join(strings.Fields(name), " ")
	n := utf8.RuneCountInString(name)
	if n < teamNameMinLen || n > teamNameMaxLen {
		return "", fmt.Errorf("team name must be %d to %d characters", teamNameMinLen, teamNameMaxLen)
	}
	return name, nil
}

func cleanLookingFor(in []string) ([]string, error) {
	out := []string{}
	for _, v := range in {
		if !slices.Contains(store.TeamLookingForOptions, v) {
			return nil, fmt.Errorf("unknown role %q", v)
		}
		if !slices.Contains(out, v) {
			out = append(out, v)
		}
	}
	return out, nil
}

// cleanDiscord trims the handle and turns blank into nil (it's optional).
func cleanDiscord(in *string) (*string, error) {
	if in == nil {
		return nil, nil
	}
	v := strings.TrimSpace(*in)
	if v == "" {
		return nil, nil
	}
	if utf8.RuneCountInString(v) > teamDiscordMaxLn {
		return nil, fmt.Errorf("discord username must be at most %d characters", teamDiscordMaxLn)
	}
	return &v, nil
}

// writeTeamError maps store errors to responses with readable messages.
func (app *application) writeTeamError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, store.ErrNotCaptain):
		writeJSONError(w, http.StatusForbidden, err.Error())
	case errors.Is(err, store.ErrNotOnTeam):
		writeJSONError(w, http.StatusNotFound, "you are not on a team")
	case errors.Is(err, store.ErrNotFound):
		writeJSONError(w, http.StatusNotFound, "team not found")
	case errors.Is(err, store.ErrConflict):
		msg := err.Error()
		if i := strings.Index(msg, ": "); i >= 0 {
			msg = msg[i+2:]
		}
		app.conflictResponse(w, r, errors.New(msg))
	default:
		app.internalServerError(w, r, err)
	}
}

// listTeamsHandler returns all public teams.
//
//	@Summary		List teams
//	@Description	Returns all public teams with first names and last initials only. Requires a submitted application.
//	@Tags			hackers
//	@Produce		json
//	@Success		200	{object}	TeamListResponse
//	@Failure		403	{object}	object{error=string}
//	@Security		CookieAuth
//	@Router			/teams [get]
func (app *application) listTeamsHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := app.requireTeamEligible(w, r)
	if !ok {
		return
	}

	teams, err := app.store.Teams.List(r.Context())
	if err != nil {
		app.internalServerError(w, r, err)
		return
	}

	resp := TeamListResponse{Teams: teams}
	if id, err := app.store.Teams.GetTeamIDForUser(r.Context(), user.ID); err == nil {
		resp.MyTeamID = &id
	} else if !errors.Is(err, store.ErrNotFound) {
		app.internalServerError(w, r, err)
		return
	}

	if err := app.jsonResponse(w, http.StatusOK, resp); err != nil {
		app.internalServerError(w, r, err)
	}
}

// getMyTeamHandler returns the caller's team (with teammates' contact info),
// whether they can use teams, and a Discord suggestion from their RSVP.
//
//	@Summary		Get my team
//	@Tags			hackers
//	@Produce		json
//	@Success		200	{object}	MyTeamResponse
//	@Security		CookieAuth
//	@Router			/teams/me [get]
func (app *application) getMyTeamHandler(w http.ResponseWriter, r *http.Request) {
	user := getUserFromContext(r.Context())
	if user == nil {
		app.unauthorizedErrorResponse(w, r, nil)
		return
	}

	resp := MyTeamResponse{
		LookingForOpts: store.TeamLookingForOptions,
		MaxSize:        store.MaxTeamSize,
	}

	a, err := app.teamEligibleApplication(r, user)
	if err != nil {
		app.internalServerError(w, r, err)
		return
	}
	if a == nil {
		if err := app.jsonResponse(w, http.StatusOK, resp); err != nil {
			app.internalServerError(w, r, err)
		}
		return
	}
	resp.Eligible = true

	// Pre-fill the optional Discord field from the RSVP form if they've done it.
	if len(a.RSVPResponses) > 0 {
		var rsvp map[string]any
		if json.Unmarshal(a.RSVPResponses, &rsvp) == nil {
			if v, ok := rsvp["discord_username"].(string); ok && strings.TrimSpace(v) != "" {
				v = strings.TrimSpace(v)
				resp.SuggestedDiscord = &v
			}
		}
	}

	teamID, err := app.store.Teams.GetTeamIDForUser(r.Context(), user.ID)
	switch {
	case err == nil:
		team, err := app.store.Teams.GetDetail(r.Context(), teamID)
		if err != nil && !errors.Is(err, store.ErrNotFound) {
			app.internalServerError(w, r, err)
			return
		}
		if team != nil {
			team.MarkViewer(user.ID)
		}
		resp.Team = team
	case !errors.Is(err, store.ErrNotFound):
		app.internalServerError(w, r, err)
		return
	}

	if err := app.jsonResponse(w, http.StatusOK, resp); err != nil {
		app.internalServerError(w, r, err)
	}
}

// createTeamHandler creates a team with the caller as captain.
//
//	@Summary		Create a team
//	@Tags			hackers
//	@Accept			json
//	@Produce		json
//	@Param			team	body		TeamCreatePayload	true	"Team"
//	@Success		201		{object}	store.TeamDetail
//	@Failure		400		{object}	object{error=string}
//	@Failure		403		{object}	object{error=string}
//	@Failure		409		{object}	object{error=string}
//	@Security		CookieAuth
//	@Router			/teams [post]
func (app *application) createTeamHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := app.requireTeamEligible(w, r)
	if !ok {
		return
	}

	var payload TeamCreatePayload
	if err := readJSON(w, r, &payload); err != nil {
		app.badRequestResponse(w, r, err)
		return
	}
	name, err := cleanTeamName(payload.Name)
	if err != nil {
		app.badRequestResponse(w, r, err)
		return
	}
	lookingFor, err := cleanLookingFor(payload.LookingFor)
	if err != nil {
		app.badRequestResponse(w, r, err)
		return
	}
	discord, err := cleanDiscord(payload.Discord)
	if err != nil {
		app.badRequestResponse(w, r, err)
		return
	}

	teamID, err := app.store.Teams.Create(r.Context(), user.ID, name, lookingFor, discord)
	if err != nil {
		app.writeTeamError(w, r, err)
		return
	}

	team, err := app.store.Teams.GetDetail(r.Context(), teamID)
	if err != nil {
		app.internalServerError(w, r, err)
		return
	}
	team.MarkViewer(user.ID)
	if err := app.jsonResponse(w, http.StatusCreated, team); err != nil {
		app.internalServerError(w, r, err)
	}
}

// joinTeamHandler adds the caller to an open team with room.
//
//	@Summary		Join a team
//	@Tags			hackers
//	@Accept			json
//	@Produce		json
//	@Param			teamID	path		string			true	"Team ID"
//	@Param			body	body		TeamJoinPayload	false	"Optional Discord username"
//	@Success		200		{object}	store.TeamDetail
//	@Failure		403		{object}	object{error=string}
//	@Failure		404		{object}	object{error=string}
//	@Failure		409		{object}	object{error=string}
//	@Security		CookieAuth
//	@Router			/teams/{teamID}/join [post]
func (app *application) joinTeamHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := app.requireTeamEligible(w, r)
	if !ok {
		return
	}

	teamID := chi.URLParam(r, "teamID")
	if !uuidPattern.MatchString(teamID) {
		app.badRequestResponse(w, r, errors.New("invalid team ID"))
		return
	}

	var payload TeamJoinPayload
	if r.ContentLength != 0 {
		if err := readJSON(w, r, &payload); err != nil {
			app.badRequestResponse(w, r, err)
			return
		}
	}
	discord, err := cleanDiscord(payload.Discord)
	if err != nil {
		app.badRequestResponse(w, r, err)
		return
	}

	if err := app.store.Teams.Join(r.Context(), teamID, user.ID, discord); err != nil {
		app.writeTeamError(w, r, err)
		return
	}

	team, err := app.store.Teams.GetDetail(r.Context(), teamID)
	if err != nil {
		app.internalServerError(w, r, err)
		return
	}
	team.MarkViewer(user.ID)
	if err := app.jsonResponse(w, http.StatusOK, team); err != nil {
		app.internalServerError(w, r, err)
	}
}

// updateMyTeamHandler edits the team's name, roles and lock. Captain only.
//
//	@Summary		Update my team (captain)
//	@Tags			hackers
//	@Accept			json
//	@Produce		json
//	@Param			team	body		TeamUpdatePayload	true	"Team updates"
//	@Success		200		{object}	store.TeamDetail
//	@Security		CookieAuth
//	@Router			/teams/me [put]
func (app *application) updateMyTeamHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := app.requireTeamEligible(w, r)
	if !ok {
		return
	}

	var payload TeamUpdatePayload
	if err := readJSON(w, r, &payload); err != nil {
		app.badRequestResponse(w, r, err)
		return
	}
	name, err := cleanTeamName(payload.Name)
	if err != nil {
		app.badRequestResponse(w, r, err)
		return
	}
	lookingFor, err := cleanLookingFor(payload.LookingFor)
	if err != nil {
		app.badRequestResponse(w, r, err)
		return
	}

	if err := app.store.Teams.Update(r.Context(), user.ID, store.TeamUpdate{
		Name: name, LookingFor: lookingFor, IsLocked: payload.IsLocked,
	}); err != nil {
		app.writeTeamError(w, r, err)
		return
	}

	app.respondWithMyTeam(w, r, user.ID)
}

// setMyTeamDiscordHandler updates the caller's own Discord on their team.
//
//	@Summary		Set my Discord on my team
//	@Tags			hackers
//	@Accept			json
//	@Param			body	body	TeamDiscordPayload	true	"Discord username (blank clears it)"
//	@Success		200		{object}	store.TeamDetail
//	@Security		CookieAuth
//	@Router			/teams/me/discord [put]
func (app *application) setMyTeamDiscordHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := app.requireTeamEligible(w, r)
	if !ok {
		return
	}

	var payload TeamDiscordPayload
	if err := readJSON(w, r, &payload); err != nil {
		app.badRequestResponse(w, r, err)
		return
	}
	discord, err := cleanDiscord(payload.Discord)
	if err != nil {
		app.badRequestResponse(w, r, err)
		return
	}

	if err := app.store.Teams.SetDiscord(r.Context(), user.ID, discord); err != nil {
		app.writeTeamError(w, r, err)
		return
	}

	app.respondWithMyTeam(w, r, user.ID)
}

// leaveMyTeamHandler removes the caller from their team.
//
//	@Summary		Leave my team
//	@Tags			hackers
//	@Success		204
//	@Security		CookieAuth
//	@Router			/teams/me/leave [post]
func (app *application) leaveMyTeamHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := app.requireTeamEligible(w, r)
	if !ok {
		return
	}
	if err := app.store.Teams.Leave(r.Context(), user.ID); err != nil {
		app.writeTeamError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// removeTeamMemberHandler removes a teammate. Captain only.
//
//	@Summary		Remove a teammate (captain)
//	@Tags			hackers
//	@Param			userID	path	string	true	"Member user ID"
//	@Success		200		{object}	store.TeamDetail
//	@Security		CookieAuth
//	@Router			/teams/me/members/{userID} [delete]
func (app *application) removeTeamMemberHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := app.requireTeamEligible(w, r)
	if !ok {
		return
	}
	memberID := chi.URLParam(r, "userID")
	if !uuidPattern.MatchString(memberID) {
		app.badRequestResponse(w, r, errors.New("invalid user ID"))
		return
	}
	if err := app.store.Teams.RemoveMember(r.Context(), user.ID, memberID); err != nil {
		app.writeTeamError(w, r, err)
		return
	}
	app.respondWithMyTeam(w, r, user.ID)
}

// deleteMyTeamHandler deletes the caller's team. Captain only.
//
//	@Summary		Delete my team (captain)
//	@Tags			hackers
//	@Success		204
//	@Security		CookieAuth
//	@Router			/teams/me [delete]
func (app *application) deleteMyTeamHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := app.requireTeamEligible(w, r)
	if !ok {
		return
	}
	if err := app.store.Teams.DeleteOwn(r.Context(), user.ID); err != nil {
		app.writeTeamError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (app *application) respondWithMyTeam(w http.ResponseWriter, r *http.Request, userID string) {
	teamID, err := app.store.Teams.GetTeamIDForUser(r.Context(), userID)
	if err != nil {
		app.writeTeamError(w, r, err)
		return
	}
	team, err := app.store.Teams.GetDetail(r.Context(), teamID)
	if err != nil {
		app.writeTeamError(w, r, err)
		return
	}
	team.MarkViewer(userID)
	if err := app.jsonResponse(w, http.StatusOK, team); err != nil {
		app.internalServerError(w, r, err)
	}
}

// adminListTeamsHandler returns every team with members, for moderation.
//
//	@Summary		List teams (Admin)
//	@Tags			admin/teams
//	@Produce		json
//	@Success		200	{object}	AdminTeamListResponse
//	@Security		CookieAuth
//	@Router			/admin/teams [get]
func (app *application) adminListTeamsHandler(w http.ResponseWriter, r *http.Request) {
	teams, err := app.store.Teams.AdminList(r.Context())
	if err != nil {
		app.internalServerError(w, r, err)
		return
	}
	if err := app.jsonResponse(w, http.StatusOK, AdminTeamListResponse{Teams: teams}); err != nil {
		app.internalServerError(w, r, err)
	}
}

// adminDeleteTeamHandler deletes any team.
//
//	@Summary		Delete a team (Admin)
//	@Tags			admin/teams
//	@Param			teamID	path	string	true	"Team ID"
//	@Success		204
//	@Security		CookieAuth
//	@Router			/admin/teams/{teamID} [delete]
func (app *application) adminDeleteTeamHandler(w http.ResponseWriter, r *http.Request) {
	teamID := chi.URLParam(r, "teamID")
	if !uuidPattern.MatchString(teamID) {
		app.badRequestResponse(w, r, errors.New("invalid team ID"))
		return
	}
	if err := app.store.Teams.AdminDelete(r.Context(), teamID); err != nil {
		app.writeTeamError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

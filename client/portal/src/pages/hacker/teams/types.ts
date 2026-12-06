export interface TeamMemberPublic {
  first_name: string;
  last_initial: string;
}

export interface TeamSummary {
  id: string;
  name: string;
  looking_for: string[];
  is_locked: boolean;
  member_count: number;
  max_size: number;
  members: TeamMemberPublic[];
  created_at: string;
}

export interface TeamMember {
  user_id: string;
  first_name: string;
  last_name: string;
  university: string;
  discord: string | null;
  is_captain: boolean;
  is_you: boolean;
  joined_at: string;
}

export interface TeamDetail {
  id: string;
  name: string;
  looking_for: string[];
  is_locked: boolean;
  max_size: number;
  members: TeamMember[];
  created_at: string;
}

export interface TeamListResponse {
  teams: TeamSummary[];
  my_team_id: string | null;
}

export interface MyTeamResponse {
  eligible: boolean;
  team: TeamDetail | null;
  suggested_discord: string | null;
  looking_for_options: string[];
  max_size: number;
}

export const ROLE_LABELS: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  design: "Design",
  data_ai: "Data / AI",
  hardware: "Hardware",
  beginner_friendly: "Beginner-friendly",
};

export const roleLabel = (role: string) => ROLE_LABELS[role] ?? role;

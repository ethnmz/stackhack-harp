import {
  deleteRequest,
  getRequest,
  postRequest,
  putRequest,
} from "@/shared/lib/api";
import type { ApiResponse } from "@/types";

import type { MyTeamResponse, TeamDetail, TeamListResponse } from "./types";

export function fetchMyTeam(
  signal?: AbortSignal,
): Promise<ApiResponse<MyTeamResponse>> {
  return getRequest<MyTeamResponse>("/teams/me", "your team", signal);
}

export function fetchTeams(
  signal?: AbortSignal,
): Promise<ApiResponse<TeamListResponse>> {
  return getRequest<TeamListResponse>("/teams", "teams", signal);
}

export function createTeam(body: {
  name: string;
  looking_for: string[];
  discord: string | null;
}): Promise<ApiResponse<TeamDetail>> {
  return postRequest<TeamDetail>("/teams", body, "team");
}

export function joinTeam(
  teamId: string,
  discord: string | null,
): Promise<ApiResponse<TeamDetail>> {
  return postRequest<TeamDetail>(
    `/teams/${encodeURIComponent(teamId)}/join`,
    { discord },
    "team",
  );
}

export function updateMyTeam(body: {
  name: string;
  looking_for: string[];
  is_locked: boolean;
}): Promise<ApiResponse<TeamDetail>> {
  return putRequest<TeamDetail>("/teams/me", body, "team");
}

export function setMyDiscord(
  discord: string | null,
): Promise<ApiResponse<TeamDetail>> {
  return putRequest<TeamDetail>("/teams/me/discord", { discord }, "Discord");
}

export function leaveMyTeam(): Promise<ApiResponse<unknown>> {
  return postRequest<unknown>("/teams/me/leave", {}, "team");
}

export function removeTeammate(userId: string): Promise<ApiResponse<TeamDetail>> {
  return deleteRequest<TeamDetail>(
    `/teams/me/members/${encodeURIComponent(userId)}`,
    "teammate",
  );
}

export function deleteMyTeam(): Promise<ApiResponse<unknown>> {
  return deleteRequest<unknown>("/teams/me", "team");
}

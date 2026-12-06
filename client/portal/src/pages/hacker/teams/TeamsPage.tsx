import {
  ChevronLeft,
  Copy,
  Crown,
  Lock,
  Pencil,
  Plus,
  Search,
  UserMinus,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/shared/lib/utils";

import {
  EmptyState,
  HackerPage,
  PageHeader,
  Panel,
  SectionTitle,
} from "../components/HackerUI";
import {
  createTeam,
  deleteMyTeam,
  fetchMyTeam,
  fetchTeams,
  joinTeam,
  leaveMyTeam,
  removeTeammate,
  setMyDiscord,
  updateMyTeam,
} from "./api";
import {
  type MyTeamResponse,
  roleLabel,
  type TeamDetail,
  type TeamSummary,
} from "./types";

/**
 * Team matchmaking. Anyone who has submitted an application can browse the
 * public list, join a team with room, or start their own. Once you're on a
 * team the page shows that team instead of the list.
 */

const primaryBtn =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#6B0000] px-5 text-sm font-semibold text-[#FBF4E8] transition-colors hover:bg-[#560000] disabled:opacity-50";
const secondaryBtn =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#E6E1DA] bg-white px-5 text-sm font-semibold text-[#2A1715] transition-colors hover:border-[#6B0000]/40 hover:text-[#6B0000] disabled:opacity-50";
const fieldLabel = "mb-1.5 block text-[13px] font-semibold text-[#2A1715]";

function RoleChips({ roles }: { roles: string[] }) {
  if (roles.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {roles.map((r) => (
        <span
          key={r}
          className="rounded-full bg-[#FFF4D6] px-2.5 py-0.5 text-[12px] font-semibold text-[#7A5200]"
        >
          {roleLabel(r)}
        </span>
      ))}
    </div>
  );
}

function RolePicker({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const on = value.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange(on ? value.filter((v) => v !== opt) : [...value, opt])
            }
            className={cn(
              "rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors",
              on
                ? "border-[#6B0000] bg-[#6B0000] text-[#FBF4E8]"
                : "border-[#E6E1DA] bg-white text-[#2A1715]/70 hover:border-[#6B0000]/40",
            )}
          >
            {roleLabel(opt)}
          </button>
        );
      })}
    </div>
  );
}

function DiscordField({
  value,
  onChange,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  id: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={fieldLabel}>
        Your Discord username{" "}
        <span className="font-normal text-[#2A1715]/50">(optional)</span>
      </label>
      <Input
        id={id}
        value={value}
        maxLength={64}
        placeholder="e.g. reveille27"
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="mt-1.5 text-[12px] text-[#2A1715]/55">
        Only your teammates can see this.
      </p>
    </div>
  );
}

/* ---------------------------- Browse view ---------------------------- */

function TeamCard({
  team,
  onJoin,
}: {
  team: TeamSummary;
  onJoin: (team: TeamSummary) => void;
}) {
  const full = team.member_count >= team.max_size;
  const closed = full || team.is_locked;
  return (
    <Panel className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:px-5">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[16px] font-semibold break-words text-[#2A1715]">
            {team.name}
          </p>
          <span className="text-[13px] text-[#2A1715]/55">
            {team.member_count}/{team.max_size} members
            {full ? " · Team full" : team.is_locked ? " · Not accepting members" : ""}
          </span>
        </div>
        {team.looking_for.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-[#2A1715]/55">Looking for</span>
            <RoleChips roles={team.looking_for} />
          </div>
        )}
        <p className="text-[13px] text-[#2A1715]/70">
          {team.members
            .map((m) => `${m.first_name}${m.last_initial ? ` ${m.last_initial}.` : ""}`)
            .join(" · ")}
        </p>
      </div>
      <button
        type="button"
        disabled={closed}
        onClick={() => onJoin(team)}
        className={cn(primaryBtn, "h-10 shrink-0 self-start md:self-center")}
      >
        {closed ? (
          <>
            <Lock className="size-3.5" strokeWidth={2.25} />
            Closed
          </>
        ) : (
          "Join"
        )}
      </button>
    </Panel>
  );
}

function BrowseTeams({
  me,
  onChanged,
}: {
  me: MyTeamResponse;
  onChanged: () => void;
}) {
  const [teams, setTeams] = useState<TeamSummary[] | null>(null);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<string>("");
  const [openOnly, setOpenOnly] = useState(false);

  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState<TeamSummary | null>(null);
  const [name, setName] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [discord, setDiscord] = useState(me.suggested_discord ?? "");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const res = await fetchTeams(signal);
    if (signal?.aborted) return;
    if (res.status === 200 && res.data) setTeams(res.data.teams);
    else setTeams([]);
  }, []);

  useEffect(() => {
    const c = new AbortController();
    load(c.signal);
    return () => c.abort();
  }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (teams ?? []).filter((t) => {
      if (q && !t.name.toLowerCase().includes(q)) return false;
      if (role && !t.looking_for.includes(role)) return false;
      if (openOnly && (t.is_locked || t.member_count >= t.max_size)) return false;
      return true;
    });
  }, [teams, query, role, openOnly]);

  const openCreate = () => {
    setName("");
    setRoles([]);
    setDiscord(me.suggested_discord ?? "");
    setCreating(true);
  };

  const openJoin = (team: TeamSummary) => {
    setDiscord(me.suggested_discord ?? "");
    setJoining(team);
  };

  const submitCreate = async () => {
    setBusy(true);
    const res = await createTeam({
      name,
      looking_for: roles,
      discord: discord.trim() || null,
    });
    setBusy(false);
    if (res.status === 201) {
      toast.success("Team created. You're the captain.");
      setCreating(false);
      onChanged();
    } else {
      toast.error(res.error ?? "Couldn't create the team");
    }
  };

  const submitJoin = async () => {
    if (!joining) return;
    setBusy(true);
    const res = await joinTeam(joining.id, discord.trim() || null);
    setBusy(false);
    if (res.status === 200) {
      toast.success(`You joined ${joining.name}`);
      setJoining(null);
      onChanged();
    } else {
      toast.error(res.error ?? "Couldn't join that team");
      setJoining(null);
      load();
    }
  };

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#2A1715]/40"
            strokeWidth={2}
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search teams"
            aria-label="Search teams"
            className="h-11 rounded-full bg-white pl-10"
          />
        </div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          aria-label="Looking for"
          className="h-11 rounded-full border border-[#E6E1DA] bg-white px-4 text-sm text-[#2A1715]"
        >
          <option value="">Looking for: any role</option>
          {me.looking_for_options.map((o) => (
            <option key={o} value={o}>
              {roleLabel(o)}
            </option>
          ))}
        </select>
        <label className="flex h-11 items-center gap-2 px-1 text-sm text-[#2A1715]/75">
          <Switch checked={openOnly} onCheckedChange={setOpenOnly} />
          Has room
        </label>
      </div>

      {teams === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Users className="size-5" strokeWidth={1.75} />}
          title={teams.length === 0 ? "No teams yet" : "No matches"}
          body={
            teams.length === 0
              ? "Be the first: start a team and others can join you."
              : "Try a different search or filter."
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((t) => (
            <TeamCard key={t.id} team={t} onJoin={openJoin} />
          ))}
        </div>
      )}

      <div className="mt-6 flex justify-center">
        <button type="button" onClick={openCreate} className={primaryBtn}>
          <Plus className="size-4" strokeWidth={2.25} />
          Create a team
        </button>
      </div>

      {/* Create */}
      <Dialog open={creating} onOpenChange={(o) => !busy && setCreating(o)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create a team</DialogTitle>
            <DialogDescription>
              You'll be the captain. Teams can have up to {me.max_size} people.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              submitCreate();
            }}
          >
            <div>
              <label htmlFor="team-name" className={fieldLabel}>
                Team name
              </label>
              <Input
                id="team-name"
                value={name}
                maxLength={40}
                required
                minLength={2}
                autoFocus
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <span className={fieldLabel}>
                Looking for{" "}
                <span className="font-normal text-[#2A1715]/50">(optional)</span>
              </span>
              <RolePicker
                options={me.looking_for_options}
                value={roles}
                onChange={setRoles}
              />
            </div>
            <DiscordField id="create-discord" value={discord} onChange={setDiscord} />
            <DialogFooter>
              <button
                type="submit"
                disabled={busy || name.trim().length < 2}
                className={primaryBtn}
              >
                {busy ? "Creating…" : "Create team"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Join */}
      <Dialog open={joining !== null} onOpenChange={(o) => !busy && !o && setJoining(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Join {joining?.name}?</DialogTitle>
            <DialogDescription>
              You can only be on one team at a time. You can leave whenever you
              want.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              submitJoin();
            }}
          >
            <DiscordField id="join-discord" value={discord} onChange={setDiscord} />
            <DialogFooter>
              <button type="submit" disabled={busy} className={primaryBtn}>
                {busy ? "Joining…" : "Join team"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ----------------------------- My team view ----------------------------- */

function MyTeam({
  team,
  me,
  onChanged,
  onReplace,
}: {
  team: TeamDetail;
  me: MyTeamResponse;
  onChanged: () => void;
  onReplace: (t: TeamDetail) => void;
}) {
  const mine = team.members.find((m) => m.is_you);
  const isCaptain = !!mine?.is_captain;
  const full = team.members.length >= team.max_size;

  const [discord, setDiscord] = useState(mine?.discord ?? "");
  const [savingDiscord, setSavingDiscord] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(team.name);
  const [editRoles, setEditRoles] = useState<string[]>(team.looking_for);
  const [editLocked, setEditLocked] = useState(team.is_locked);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<
    | { kind: "leave" }
    | { kind: "delete" }
    | { kind: "remove"; userId: string; name: string }
    | null
  >(null);

  useEffect(() => setDiscord(mine?.discord ?? ""), [mine?.discord]);

  const discordChanged = (discord.trim() || null) !== (mine?.discord ?? null);

  const saveDiscord = async () => {
    setSavingDiscord(true);
    const res = await setMyDiscord(discord.trim() || null);
    setSavingDiscord(false);
    if (res.status === 200 && res.data) {
      onReplace(res.data);
      toast.success("Discord saved");
    } else {
      toast.error(res.error ?? "Couldn't save your Discord");
    }
  };

  const openEdit = () => {
    setEditName(team.name);
    setEditRoles(team.looking_for);
    setEditLocked(team.is_locked);
    setEditing(true);
  };

  const saveEdit = async () => {
    setBusy(true);
    const res = await updateMyTeam({
      name: editName,
      looking_for: editRoles,
      is_locked: editLocked,
    });
    setBusy(false);
    if (res.status === 200 && res.data) {
      onReplace(res.data);
      setEditing(false);
      toast.success("Team updated");
    } else {
      toast.error(res.error ?? "Couldn't update the team");
    }
  };

  const runConfirm = async () => {
    if (!confirm) return;
    setBusy(true);
    if (confirm.kind === "remove") {
      const res = await removeTeammate(confirm.userId);
      setBusy(false);
      setConfirm(null);
      if (res.status === 200 && res.data) {
        onReplace(res.data);
        toast.success(`${confirm.name} was removed`);
      } else {
        toast.error(res.error ?? "Couldn't remove that teammate");
        onChanged();
      }
      return;
    }
    const res = confirm.kind === "leave" ? await leaveMyTeam() : await deleteMyTeam();
    setBusy(false);
    setConfirm(null);
    if (res.status === 204) {
      toast.success(confirm.kind === "leave" ? "You left the team" : "Team deleted");
      onChanged();
    } else {
      toast.error(res.error ?? "Something went wrong");
      onChanged();
    }
  };

  return (
    <>
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFEBE5] px-4 py-4 md:px-5">
          <div className="min-w-0 space-y-2">
            <p className="font-sage text-[24px] leading-none break-words text-[#6B0000] uppercase">
              {team.name}
            </p>
            <p className="text-[13px] text-[#2A1715]/60">
              {team.members.length}/{team.max_size} members
              {full
                ? " · Team full"
                : team.is_locked
                  ? " · Not accepting new members"
                  : " · Open to new members"}
            </p>
            {team.looking_for.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] text-[#2A1715]/55">Looking for</span>
                <RoleChips roles={team.looking_for} />
              </div>
            )}
          </div>
          {isCaptain && (
            <button
              type="button"
              onClick={openEdit}
              className={cn(secondaryBtn, "h-9 px-4 text-[13px]")}
            >
              <Pencil className="size-3.5" strokeWidth={2.25} />
              Edit
            </button>
          )}
        </div>

        <ul className="divide-y divide-[#EFEBE5]">
          {team.members.map((m) => {
            const you = m.is_you;
            return (
              <li key={m.user_id} className="flex items-center gap-3 px-4 py-3.5 md:px-5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F1EC] text-[14px] font-semibold text-[#6B0000]">
                  {m.first_name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 text-[15px] font-semibold text-[#2A1715]">
                    {m.first_name} {m.last_name}
                    {you && (
                      <span className="text-[12px] font-normal text-[#2A1715]/50">(you)</span>
                    )}
                    {m.is_captain && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4D6] px-2 py-0.5 text-[11px] font-semibold text-[#7A5200]">
                        <Crown className="size-3" strokeWidth={2.25} />
                        Captain
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 truncate text-[13px] text-[#2A1715]/55">
                    {m.university || "School not listed"}
                    {" · "}
                    {m.discord ? (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(m.discord ?? "");
                          toast.success("Discord username copied");
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-[#5865F2] hover:underline"
                      >
                        @{m.discord}
                        <Copy className="size-3" strokeWidth={2.25} />
                      </button>
                    ) : (
                      <span>No Discord added</span>
                    )}
                  </p>
                </div>
                {isCaptain && !you && (
                  <button
                    type="button"
                    aria-label={`Remove ${m.first_name}`}
                    onClick={() =>
                      setConfirm({ kind: "remove", userId: m.user_id, name: m.first_name })
                    }
                    className="flex size-9 items-center justify-center rounded-full text-[#2A1715]/45 transition-colors hover:bg-[#F4F1EC] hover:text-[#B42318]"
                  >
                    <UserMinus className="size-4" strokeWidth={2} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      <div className="mt-6">
        <SectionTitle>Your Discord</SectionTitle>
        <Panel className="px-4 py-4 md:px-5">
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              saveDiscord();
            }}
          >
            <div className="flex-1">
              <DiscordField id="my-discord" value={discord} onChange={setDiscord} />
            </div>
            <button
              type="submit"
              disabled={!discordChanged || savingDiscord}
              className={cn(primaryBtn, "sm:mb-6")}
            >
              {savingDiscord ? "Saving…" : "Save"}
            </button>
          </form>
          {!mine?.discord && me.suggested_discord && !discord && (
            <button
              type="button"
              onClick={() => setDiscord(me.suggested_discord ?? "")}
              className="text-[13px] font-semibold text-[#6B0000] hover:underline"
            >
              Use @{me.suggested_discord} from your RSVP
            </button>
          )}
        </Panel>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => setConfirm({ kind: "leave" })} className={secondaryBtn}>
          Leave team
        </button>
        {isCaptain && (
          <button
            type="button"
            onClick={() => setConfirm({ kind: "delete" })}
            className={cn(secondaryBtn, "text-[#B42318] hover:border-[#B42318]/40 hover:text-[#B42318]")}
          >
            Delete team
          </button>
        )}
      </div>

      {/* Edit (captain) */}
      <Dialog open={editing} onOpenChange={(o) => !busy && setEditing(o)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit team</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              saveEdit();
            }}
          >
            <div>
              <label htmlFor="edit-name" className={fieldLabel}>
                Team name
              </label>
              <Input
                id="edit-name"
                value={editName}
                maxLength={40}
                required
                minLength={2}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div>
              <span className={fieldLabel}>Looking for</span>
              <RolePicker
                options={me.looking_for_options}
                value={editRoles}
                onChange={setEditRoles}
              />
            </div>
            <label className="flex items-start justify-between gap-4">
              <span>
                <span className="block text-[13px] font-semibold text-[#2A1715]">
                  Stop accepting new members
                </span>
                <span className="block text-[12px] text-[#2A1715]/55">
                  Your team stays listed, but no one can join.
                </span>
              </span>
              <Switch checked={editLocked} onCheckedChange={setEditLocked} />
            </label>
            <DialogFooter>
              <button
                type="submit"
                disabled={busy || editName.trim().length < 2}
                className={primaryBtn}
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm leave / delete / remove */}
      <AlertDialog open={confirm !== null} onOpenChange={(o) => !busy && !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.kind === "leave"
                ? "Leave this team?"
                : confirm?.kind === "delete"
                  ? "Delete this team?"
                  : `Remove ${confirm?.kind === "remove" ? confirm.name : ""}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "leave"
                ? isCaptain && team.members.length > 1
                  ? "The teammate who joined next becomes captain."
                  : team.members.length === 1
                    ? "You're the only member, so the team will be deleted."
                    : "You can join another team afterwards."
                : confirm?.kind === "delete"
                  ? "Everyone on the team will be removed. This can't be undone."
                  : "They'll be taken off the team and can join another one."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                runConfirm();
              }}
              className="bg-[#6B0000] text-[#FBF4E8] hover:bg-[#560000]"
            >
              {confirm?.kind === "leave" ? "Leave" : confirm?.kind === "delete" ? "Delete" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/* --------------------------------- Page --------------------------------- */

export default function TeamsPage() {
  const navigate = useNavigate();
  const [me, setMe] = useState<MyTeamResponse | null>(null);
  const [error, setError] = useState(false);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const c = new AbortController();
    (async () => {
      const res = await fetchMyTeam(c.signal);
      if (c.signal.aborted) return;
      if (res.status === 200 && res.data) {
        setMe(res.data);
        setError(false);
      } else {
        setError(true);
      }
    })();
    return () => c.abort();
  }, [version]);

  const replaceTeam = (team: TeamDetail) =>
    setMe((prev) => (prev ? { ...prev, team } : prev));

  return (
    <HackerPage>
      <button
        type="button"
        onClick={() => navigate("/app")}
        className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-[#2A1715]/60 transition-colors hover:text-[#6B0000]"
      >
        <ChevronLeft className="size-4" strokeWidth={2} />
        Home
      </button>
      <PageHeader
        eyebrow="Find your crew"
        title={me?.team ? "Your team" : "Teams"}
        subtitle={
          me?.team
            ? "Your teammates and how to reach them."
            : `Teams have up to ${me?.max_size ?? 4} people. Join one with room, or start your own.`
        }
      />

      {error ? (
        <EmptyState
          icon={<Users className="size-5" strokeWidth={1.75} />}
          title="Couldn't load teams"
          body="Refresh the page to try again."
        />
      ) : me === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : !me.eligible ? (
        <Panel className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F1EC] text-[#6B0000]">
            <Users className="size-5" strokeWidth={1.75} />
          </span>
          <p className="font-sage mt-4 text-lg text-[#6B0000] uppercase">
            Submit your application first
          </p>
          <p className="mt-1 max-w-sm text-sm text-[#2A1715]/55">
            Teams open up once you've sent in your application.
          </p>
          <Link to="/app/apply" className={cn(primaryBtn, "mt-5")}>
            Go to application
          </Link>
        </Panel>
      ) : me.team ? (
        <MyTeam
          key={me.team.id}
          team={me.team}
          me={me}
          onChanged={reload}
          onReplace={replaceTeam}
        />
      ) : (
        <BrowseTeams me={me} onChanged={reload} />
      )}
    </HackerPage>
  );
}

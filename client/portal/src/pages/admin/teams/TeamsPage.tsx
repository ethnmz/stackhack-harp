import { Lock, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteRequest, getRequest } from "@/shared/lib/api";
import { roleLabel, type TeamDetail } from "@/pages/hacker/teams/types";

/** Moderation view: every team with its members, and a delete button. */
export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<TeamDetail[] | null>(null);
  const [toDelete, setToDelete] = useState<TeamDetail | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const res = await getRequest<{ teams: TeamDetail[] }>("/admin/teams", "teams", signal);
    if (signal?.aborted) return;
    if (res.status === 200 && res.data) setTeams(res.data.teams);
    else {
      setTeams([]);
      toast.error(res.error ?? "Couldn't load teams");
    }
  }, []);

  useEffect(() => {
    const c = new AbortController();
    load(c.signal);
    return () => c.abort();
  }, [load]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setBusy(true);
    const res = await deleteRequest<unknown>(`/admin/teams/${toDelete.id}`, "team");
    setBusy(false);
    if (res.status === 204) {
      toast.success(`Deleted ${toDelete.name}`);
      setTeams((t) => (t ?? []).filter((x) => x.id !== toDelete.id));
    } else {
      toast.error(res.error ?? "Couldn't delete the team");
    }
    setToDelete(null);
  };

  const people = (teams ?? []).reduce((n, t) => n + t.members.length, 0);

  return (
    <div className="space-y-6 overflow-auto">
      <Card>
        <CardHeader>
          <CardTitle>
            Teams{" "}
            {teams && (
              <span className="text-muted-foreground text-sm font-normal">
                {teams.length} teams · {people} people
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {teams === null ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : teams.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              No teams yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Team</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Looking for</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {teams.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        {t.name}
                        {t.is_locked && <Lock className="text-muted-foreground size-3.5" />}
                      </span>
                      <div className="text-muted-foreground text-xs">
                        {t.members.length}/{t.max_size}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {t.members.map((m) => (
                        <div key={m.user_id}>
                          {m.first_name} {m.last_name}
                          {m.is_captain && (
                            <Badge variant="secondary" className="ml-1.5 px-1.5 py-0 text-[10px]">
                              Captain
                            </Badge>
                          )}
                          {m.university && (
                            <span className="text-muted-foreground"> · {m.university}</span>
                          )}
                        </div>
                      ))}
                    </TableCell>
                    <TableCell className="text-sm">
                      {t.looking_for.map(roleLabel).join(", ") || "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {new Date(t.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${t.name}`}
                        onClick={() => setToDelete(t)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => !busy && !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              All {toDelete?.members.length} members will be removed from the team. They
              can join or create another one. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
            >
              Delete team
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

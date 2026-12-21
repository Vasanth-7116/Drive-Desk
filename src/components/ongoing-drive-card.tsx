import Link from "next/link";
import {
  Building2,
  Calendar,
  CheckCircle2,
  CircleDot,
  Clock,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatDate,
  formatDateTime,
  PLACEMENT_TYPE_LABELS,
  ROUND_STATUS_LABELS,
  ROUND_TYPE_LABELS,
} from "@/lib/format";

export interface OngoingRoundItem {
  id: string;
  roundNumber: number;
  type: string;
  status: string;
  roundDate: Date | string | null;
  shortlistedCount: number | null;
  description: string | null;
}

export interface OngoingDriveCardData {
  id: string;
  roleTitle: string;
  driveDate: Date | string;
  placementType: string;
  package: string | null;
  stipend: string | null;
  eligibleBatch?: string | null;
  updatedAt: Date | string;
  company: {
    id: string;
    name: string;
  };
  eligibleDepartments: {
    department: {
      id: string;
      code: string;
    };
  }[];
  rounds: OngoingRoundItem[];
}

export function OngoingDriveCard({ drive }: { drive: OngoingDriveCardData }) {
  const rounds = [...drive.rounds].sort((a, b) => a.roundNumber - b.roundNumber);
  const totalRounds = rounds.length;
  const completedRounds = rounds.filter((r) => r.status === "COMPLETED");
  const currentRound = rounds.find((r) => r.status === "IN_PROGRESS");
  const upcomingRounds = rounds.filter((r) => r.status === "UPCOMING");
  const progressPct =
    totalRounds > 0
      ? Math.round((completedRounds.length / totalRounds) * 100)
      : 0;

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader className="pb-3 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <Link
              href={`/companies/${drive.company.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{drive.company.name}</span>
            </Link>
            <CardTitle className="text-lg leading-snug">
              <Link href={`/drives/${drive.id}`} className="hover:underline">
                {drive.roleTitle}
              </Link>
            </CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge className="bg-amber-600 text-white hover:bg-amber-600">
              In Progress
            </Badge>
            <Badge variant="outline">
              {PLACEMENT_TYPE_LABELS[drive.placementType] ?? drive.placementType}
            </Badge>
          </div>
        </div>

        {/* Progress indicator */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium">
              {totalRounds > 0
                ? `Round ${completedRounds.length} of ${totalRounds} completed`
                : "No rounds scheduled yet"}
            </span>
            <span className="text-muted-foreground">
              {totalRounds} total • {completedRounds.length} done •{" "}
              {upcomingRounds.length} upcoming
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 text-sm">
        {/* Eligible departments & batch */}
        {(drive.eligibleDepartments.length > 0 || drive.eligibleBatch) && (
          <div className="flex flex-wrap gap-1">
            {drive.eligibleBatch && (
              <Badge variant="secondary" className="text-[11px]">
                Batch: {drive.eligibleBatch}
              </Badge>
            )}
            {drive.eligibleDepartments.map((ed) => (
              <Badge
                key={ed.department.id}
                variant="outline"
                className="text-[11px]"
              >
                {ed.department.code}
              </Badge>
            ))}
          </div>
        )}

        {/* Timeline view */}
        {rounds.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Round Timeline
            </p>
            <ol className="space-y-2 border-l-2 border-muted pl-3.5">
              {rounds.map((r) => {
                const isCompleted = r.status === "COMPLETED";
                const isInProgress = r.status === "IN_PROGRESS";

                return (
                  <li key={r.id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-background">
                      {isCompleted ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : isInProgress ? (
                        <CircleDot className="h-3.5 w-3.5 text-amber-600" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                    </span>

                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className={
                          isInProgress
                            ? "font-semibold text-foreground"
                            : isCompleted
                            ? "font-medium text-foreground"
                            : "text-muted-foreground"
                        }
                      >
                        R{r.roundNumber}: {ROUND_TYPE_LABELS[r.type] ?? r.type}
                      </span>
                      <Badge
                        variant={
                          isInProgress
                            ? "default"
                            : isCompleted
                            ? "secondary"
                            : "outline"
                        }
                        className="text-[10px] px-1.5 py-0"
                      >
                        {ROUND_STATUS_LABELS[r.status] ?? r.status}
                      </Badge>
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                      {r.roundDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(r.roundDate)}
                        </span>
                      )}
                      {isCompleted && r.shortlistedCount !== null && (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                          <Users className="h-3 w-3" />
                          {r.shortlistedCount} shortlisted
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* Upcoming rounds highlight */}
        {upcomingRounds.length > 0 && (
          <div className="rounded-lg bg-muted/50 p-3 text-xs space-y-1">
            <p className="font-medium text-foreground">
              Upcoming {upcomingRounds.length === 1 ? "Round" : "Rounds"}
            </p>
            <ul className="space-y-0.5 text-muted-foreground">
              {upcomingRounds.map((r) => (
                <li key={r.id}>
                  Round {r.roundNumber}: {ROUND_TYPE_LABELS[r.type] ?? r.type} —{" "}
                  {r.roundDate ? formatDate(r.roundDate) : "Date TBD"}
                </li>
              ))}
            </ul>
          </div>
        )}

        {!currentRound && upcomingRounds.length === 0 && totalRounds > 0 && (
          <p className="text-xs text-muted-foreground">
            All scheduled rounds completed — awaiting final placement results.
          </p>
        )}
      </CardContent>

      <CardFooter className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground border-t">
        <span>Last updated {formatDateTime(drive.updatedAt)}</span>
        <Link
          href={`/drives/${drive.id}`}
          className="font-medium text-primary hover:underline"
        >
          View drive →
        </Link>
      </CardFooter>
    </Card>
  );
}

import Link from "next/link";
import { Calendar, Clock, Users, Building2, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate, PLACEMENT_TYPE_LABELS } from "@/lib/format";

export interface DriveCardData {
  id: string;
  roleTitle: string;
  driveDate: Date | string;
  registrationDeadline: Date | string | null;
  status: string;
  placementType: string;
  package: string | null;
  stipend: string | null;
  internshipDuration: string | null;
  studentsPlaced: number | null;
  offerDetails?: string | null;
  eligibleBatch?: string | null;
  minCgpa: number;
  arrearsAllowed: boolean;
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
  _count?: {
    rounds: number;
  };
}

export function DriveCard({ drive }: { drive: DriveCardData }) {
  const isUpcoming = drive.status === "UPCOMING";

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <Link
              href={`/companies/${drive.company.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
            >
              <Building2 className="h-3.5 w-3.5" />
              {drive.company.name}
            </Link>
            <CardTitle className="text-lg leading-snug">
              <Link href={`/drives/${drive.id}`} className="hover:underline">
                {drive.roleTitle}
              </Link>
            </CardTitle>
          </div>
          <Badge
            variant={
              isUpcoming
                ? "default"
                : drive.status === "ONGOING"
                ? "outline"
                : "secondary"
            }
          >
            {PLACEMENT_TYPE_LABELS[drive.placementType] ?? drive.placementType}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>Drive: {formatDate(drive.driveDate)}</span>
          </div>
          {isUpcoming && drive.registrationDeadline && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>Apply by: {formatDate(drive.registrationDeadline)}</span>
            </div>
          )}
          {!isUpcoming && drive.studentsPlaced !== null && (
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>{drive.studentsPlaced} placed</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-md bg-muted/60 px-3 py-2 text-xs">
          {drive.package && (
            <span>
              <strong className="font-medium">CTC:</strong> {drive.package}
            </span>
          )}
          {drive.stipend && (
            <span>
              <strong className="font-medium">Stipend:</strong> {drive.stipend}
            </span>
          )}
          {drive.internshipDuration && (
            <span>
              <strong className="font-medium">Duration:</strong>{" "}
              {drive.internshipDuration}
            </span>
          )}
          {drive.eligibleBatch && (
            <span>
              <strong className="font-medium">Batch:</strong>{" "}
              {drive.eligibleBatch}
            </span>
          )}
          <span>
            <strong className="font-medium">Min CGPA:</strong>{" "}
            {drive.minCgpa.toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            {drive.arrearsAllowed ? "Arrears allowed" : "No standing arrears"}
          </span>
        </div>

        {drive.offerDetails && drive.status === "COMPLETED" && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            <strong className="font-medium text-foreground">Offer summary:</strong>{" "}
            {drive.offerDetails}
          </p>
        )}

        {drive.eligibleDepartments.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {drive.eligibleDepartments.map((ed) => (
              <Badge key={ed.department.id} variant="outline" className="text-[11px]">
                {ed.department.code}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>{drive._count?.rounds ?? 0} rounds logged</span>
        <Link
          href={`/drives/${drive.id}`}
          className="font-medium text-primary hover:underline"
        >
          View details →
        </Link>
      </CardFooter>
    </Card>
  );
}

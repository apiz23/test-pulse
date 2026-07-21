"use client";

import { format } from "date-fns";
import { TestRun } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RunDiffView } from "@/components/RunDiffView";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

function statusLabel(statusCode: number | null): string {
  return statusCode === null ? "Failed" : String(statusCode);
}

function statusColor(statusCode: number | null): string {
  if (statusCode === null || statusCode >= 500) return "text-destructive";
  if (statusCode >= 300) return "text-warning";
  return "text-success";
}

function formatRunAt(runAt: string): string {
  return format(new Date(runAt), "M/d/yyyy, h:mm:ss a");
}

export function RunHistoryList({ runs }: { runs: TestRun[] }) {
  if (runs.length === 0) {
    return (
      <Card className="items-center px-4 py-14 text-center text-sm text-muted-foreground">
        No test runs yet for this endpoint.
      </Card>
    );
  }

  return (
    <Card className="divide-y divide-border py-0">
      {runs.map((run, i) => (
        <Sheet key={run.id}>
          <SheetTrigger className="flex w-full cursor-pointer items-center gap-4 px-4 py-3 text-left font-mono text-sm hover:bg-muted/40">
            <span className={`w-14 font-semibold ${statusColor(run.status_code)}`}>
              {statusLabel(run.status_code)}
            </span>
            <Badge variant={run.passed ? "default" : "destructive"} className="font-sans">
              {run.passed ? "Pass" : "Fail"}
            </Badge>
            <span className="tabular-nums text-muted-foreground">
              {run.response_time_ms} ms
            </span>
            <span className="ml-auto text-muted-foreground">
              {formatRunAt(run.run_at)}
            </span>
          </SheetTrigger>

          <SheetContent className="gap-0 overflow-y-auto data-[side=right]:sm:max-w-xl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2 font-mono">
                <span className={statusColor(run.status_code)}>
                  {statusLabel(run.status_code)}
                </span>
                <Badge variant={run.passed ? "default" : "destructive"} className="font-sans">
                  {run.passed ? "Pass" : "Fail"}
                </Badge>
              </SheetTitle>
              <SheetDescription>
                {formatRunAt(run.run_at)} · {run.response_time_ms} ms
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-4">
              {runs[i + 1] && <RunDiffView latest={run} previous={runs[i + 1]} />}
              <div>
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Response body
                </p>
                <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-muted/30 p-3 font-mono text-xs">
                  {JSON.stringify(run.response_body, null, 2)}
                </pre>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      ))}
    </Card>
  );
}

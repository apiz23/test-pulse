"use client";

import { diffJson } from "diff";
import { TestRun } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RunDiffView({
  latest,
  previous,
}: {
  latest: TestRun;
  previous: TestRun;
}) {
  const parts = diffJson(previous.response_body ?? {}, latest.response_body ?? {});

  return (
    <Card>
      <CardHeader>
        <CardTitle>Diff vs previous run</CardTitle>
      </CardHeader>
      <CardContent>
        <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-muted/30 p-3 font-mono text-xs">
          {parts.map((part, i) => (
            <span
              key={i}
              className={
                part.added
                  ? "block bg-success/15 text-success"
                  : part.removed
                    ? "block bg-destructive/15 text-destructive"
                    : "block text-foreground/70"
              }
            >
              {part.value}
            </span>
          ))}
        </pre>
      </CardContent>
    </Card>
  );
}

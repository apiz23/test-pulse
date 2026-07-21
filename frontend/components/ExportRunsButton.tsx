"use client";

import { Download } from "lucide-react";
import { TestRun } from "@/lib/types";
import { Button } from "@/components/ui/button";

function toCsv(runs: TestRun[]): string {
  const header = ["run_at", "status_code", "response_time_ms", "passed", "response_body"];
  const rows = runs.map((run) => [
    run.run_at,
    run.status_code ?? "",
    run.response_time_ms,
    run.passed,
    JSON.stringify(run.response_body).replace(/"/g, '""'),
  ]);

  return [header, ...rows]
    .map((row) => row.map((cell) => `"${cell}"`).join(","))
    .join("\n");
}

export function ExportRunsButton({
  runs,
  endpointName,
}: {
  runs: TestRun[];
  endpointName: string;
}) {
  function handleExport() {
    const csv = toCsv(runs);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${endpointName.replace(/\s+/g, "-").toLowerCase()}-history.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button variant="outline" size="sm" onClick={handleExport} disabled={runs.length === 0}>
      <Download />
      Export CSV
    </Button>
  );
}

"use client";

import { Download } from "lucide-react";
import * as XLSX from "xlsx";
import { TestRun } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function runRows(runs: TestRun[]) {
  return runs.map((run) => ({
    run_at: run.run_at,
    status_code: run.status_code ?? "",
    response_time_ms: run.response_time_ms,
    passed: run.passed,
    response_body: JSON.stringify(run.response_body),
  }));
}

function toCsv(runs: TestRun[]): string {
  const header = ["run_at", "status_code", "response_time_ms", "passed", "response_body"];
  const rows = runRows(runs).map((row) => Object.values(row));

  return [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ExportRunsButton({
  runs,
  endpointName,
}: {
  runs: TestRun[];
  endpointName: string;
}) {
  const baseName = endpointName.replace(/\s+/g, "-").toLowerCase();

  function handleExportCsv() {
    const blob = new Blob([toCsv(runs)], { type: "text/csv;charset=utf-8;" });
    downloadBlob(blob, `${baseName}-history.csv`);
  }

  function handleExportExcel() {
    const worksheet = XLSX.utils.json_to_sheet(runRows(runs));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Runs");
    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
    const blob = new Blob([buffer], { type: "application/octet-stream" });
    downloadBlob(blob, `${baseName}-history.xlsx`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" size="sm" disabled={runs.length === 0} />}
      >
        <Download />
        Export
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleExportCsv}>Export CSV</DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportExcel}>Export Excel</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Globe, Link2, Play } from "lucide-react";
import { Endpoint, TestRun } from "@/lib/types";
import { deleteEndpoint, runEndpointTest } from "@/lib/services/endpoints";
import { MethodBadge } from "./MethodBadge";
import { TestResultPanel } from "./TestResultPanel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const BULK_RUN_CONCURRENCY = 3;

export function EndpointList({ endpoints }: { endpoints: Endpoint[] }) {
  const [items, setItems] = useState(endpoints);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [runningIds, setRunningIds] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<Record<string, TestRun>>({});
  const [bulkRun, setBulkRun] = useState<{ done: number; total: number } | null>(
    null,
  );

  function addRunning(id: string) {
    setRunningIds((prev) => new Set(prev).add(id));
  }

  function removeRunning(id: string) {
    setRunningIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this endpoint?")) return;
    setDeletingId(id);
    try {
      await deleteEndpoint(id);
      setItems((prev) => prev.filter((e) => e.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  async function runOne(id: string) {
    addRunning(id);
    try {
      const result = await runEndpointTest(id);
      setResults((prev) => ({ ...prev, [id]: result }));
    } catch {
      // surfaced per-row via absence of a fresh result; bulk run continues regardless
    } finally {
      removeRunning(id);
    }
  }

  async function handleRunAll() {
    const ids = items.map((e) => e.id);
    setBulkRun({ done: 0, total: ids.length });

    let cursor = 0;
    async function worker() {
      while (cursor < ids.length) {
        const id = ids[cursor++];
        await runOne(id);
        setBulkRun((prev) => (prev ? { ...prev, done: prev.done + 1 } : prev));
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(BULK_RUN_CONCURRENCY, ids.length) }, worker),
    );
    setBulkRun(null);
  }

  if (items.length === 0) {
    return (
      <Card className="items-center gap-1.5 px-4 py-14 text-center">
        <p className="text-sm font-medium text-foreground">No endpoints yet</p>
        <p className="text-sm text-muted-foreground">
          Add one to start tracking test runs.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={handleRunAll}
          disabled={Boolean(bulkRun)}
        >
          <Play />
          {bulkRun ? `Running ${bulkRun.done}/${bulkRun.total}…` : "Run all"}
        </Button>
        {bulkRun && (
          <Progress
            value={Math.round((bulkRun.done / bulkRun.total) * 100)}
            className="max-w-64 flex-1"
          />
        )}
      </div>

      <Card className="overflow-hidden py-0">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-20">Method</TableHead>
            <TableHead>Endpoint</TableHead>
            <TableHead className="w-64 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <AnimatePresence initial={false}>
            {items.map((endpoint) => (
              <Fragment key={endpoint.id}>
                <motion.tr
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="border-b border-border transition-colors hover:bg-muted/40"
                >
                  <TableCell>
                    <MethodBadge method={endpoint.method} />
                  </TableCell>
                  <TableCell className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {endpoint.name}
                      </p>
                      {endpoint.schedule_enabled && endpoint.schedule_cron && (
                        <Tooltip>
                          <TooltipTrigger className="text-primary">
                            <Clock className="size-3.5" />
                          </TooltipTrigger>
                          <TooltipContent>
                            Scheduled: {endpoint.schedule_cron}
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {endpoint.environment_id && (
                        <Tooltip>
                          <TooltipTrigger className="text-muted-foreground">
                            <Globe className="size-3.5" />
                          </TooltipTrigger>
                          <TooltipContent>Bound to an environment</TooltipContent>
                        </Tooltip>
                      )}
                      {endpoint.depends_on_endpoint_id && (
                        <Tooltip>
                          <TooltipTrigger className="text-muted-foreground">
                            <Link2 className="size-3.5" />
                          </TooltipTrigger>
                          <TooltipContent>Chained behind another endpoint</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      {endpoint.url}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => runOne(endpoint.id)}
                        disabled={runningIds.has(endpoint.id) || Boolean(bulkRun)}
                      >
                        {runningIds.has(endpoint.id) ? "Running…" : "Run test"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        nativeButton={false}
                        render={
                          <Link href={`/endpoints/${endpoint.id}/history`} />
                        }
                      >
                        History
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={`/endpoints/${endpoint.id}/edit`} />}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(endpoint.id)}
                        disabled={deletingId === endpoint.id}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </motion.tr>

                {results[endpoint.id] && (
                  <tr className="border-b border-border">
                    <td colSpan={3} className="px-3 pb-3">
                      <TestResultPanel result={results[endpoint.id]} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </AnimatePresence>
        </TableBody>
      </Table>
      </Card>
    </div>
  );
}

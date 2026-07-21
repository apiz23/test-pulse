"use client";

import { useState } from "react";
import Link from "next/link";
import { Environment } from "@/lib/types";
import { deleteEnvironment } from "@/lib/services/environments";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function EnvironmentList({
  environments,
  usage = {},
}: {
  environments: Environment[];
  usage?: Record<string, number>;
}) {
  const [items, setItems] = useState(environments);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    if (!confirm("Delete this environment? Endpoints bound to it will stop substituting variables."))
      return;
    setDeletingId(id);
    try {
      await deleteEnvironment(id);
      setItems((prev) => prev.filter((e) => e.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <Card className="items-center gap-1.5 px-4 py-14 text-center">
        <p className="text-sm font-medium text-foreground">No environments yet</p>
        <p className="text-sm text-muted-foreground">
          Add one to reuse variables like base URLs or tokens across endpoints.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden py-0">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Name</TableHead>
            <TableHead>Variables</TableHead>
            <TableHead className="w-32">Used by</TableHead>
            <TableHead className="w-48 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((env) => {
            const usedBy = usage[env.id] ?? 0;
            return (
              <TableRow key={env.id}>
                <TableCell className="font-medium text-foreground">{env.name}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {Object.keys(env.variables ?? {}).length
                    ? Object.keys(env.variables).join(", ")
                    : "—"}
                </TableCell>
                <TableCell>
                  {usedBy > 0 ? (
                    <Badge variant="outline" className="font-mono">
                      {usedBy} endpoint{usedBy === 1 ? "" : "s"}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">unused</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      nativeButton={false}
                      render={<Link href={`/environments/${env.id}/edit`} />}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(env.id)}
                      disabled={deletingId === env.id}
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}

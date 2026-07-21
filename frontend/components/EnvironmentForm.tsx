"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Environment, EnvironmentInput } from "@/lib/types";
import { createEnvironment, updateEnvironment } from "@/lib/services/environments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function stringifyOrEmpty(value: unknown): string {
  return value && Object.keys(value as object).length
    ? JSON.stringify(value, null, 2)
    : "";
}

export function EnvironmentForm({ environment }: { environment?: Environment }) {
  const router = useRouter();
  const isEdit = Boolean(environment);

  const [name, setName] = useState(environment?.name ?? "");
  const [variables, setVariables] = useState(
    stringifyOrEmpty(environment?.variables),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  let preview: Record<string, unknown> | null = null;
  let previewError = false;
  if (variables.trim()) {
    try {
      preview = JSON.parse(variables) as Record<string, unknown>;
    } catch {
      previewError = true;
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    let input: EnvironmentInput;
    try {
      let parsedVariables: Record<string, string> | undefined;
      if (variables.trim()) {
        try {
          parsedVariables = JSON.parse(variables) as Record<string, string>;
        } catch {
          throw new Error("Variables must be valid JSON");
        }
      }
      input = { name, variables: parsedVariables };
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && environment) {
        await updateEnvironment(environment.id, input);
      } else {
        await createEnvironment(input);
      }
      router.push("/environments");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {error && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Environment</CardTitle>
            <CardDescription>
              Variables here can be used in any bound endpoint via{" "}
              <code className="font-mono">{"{{variableName}}"}</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Staging"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="variables">Variables (JSON, optional)</Label>
              <Textarea
                id="variables"
                value={variables}
                onChange={(e) => setVariables(e.target.value)}
                rows={10}
                placeholder='{ "baseUrl": "https://staging.api.example.com", "token": "abc123" }'
                className="font-mono"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>
              What endpoints bound to this environment will see.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {previewError ? (
              <p className="text-sm text-destructive">
                Can&apos;t parse variables as JSON yet.
              </p>
            ) : !preview || Object.keys(preview).length === 0 ? (
              <p className="text-sm text-muted-foreground">No variables defined.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
                {Object.entries(preview).map(([key, value]) => (
                  <li
                    key={key}
                    className="flex items-center justify-between gap-4 px-3 py-2 font-mono text-xs"
                  >
                    <span className="text-primary">{"{{" + key + "}}"}</span>
                    <span className="truncate text-muted-foreground">
                      {String(value)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : isEdit ? "Save changes" : "Add environment"}
        </Button>
        <Link
          href="/environments"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

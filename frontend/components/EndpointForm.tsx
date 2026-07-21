"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Endpoint, EndpointInput, Environment, HttpMethod } from "@/lib/types";
import { createEndpoint, updateEndpoint } from "@/lib/services/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "DELETE"];

const SCHEDULE_PRESETS = [
  { value: "off", label: "Off", cron: null },
  { value: "5m", label: "Every 5 minutes", cron: "*/5 * * * *" },
  { value: "15m", label: "Every 15 minutes", cron: "*/15 * * * *" },
  { value: "1h", label: "Hourly", cron: "0 * * * *" },
  { value: "1d", label: "Daily", cron: "0 0 * * *" },
  { value: "custom", label: "Custom cron", cron: null },
] as const;

function matchSchedulePreset(
  cron: string | null | undefined,
  enabled: boolean | undefined,
): (typeof SCHEDULE_PRESETS)[number]["value"] {
  if (!enabled || !cron) return "off";
  const found = SCHEDULE_PRESETS.find((p) => p.cron === cron);
  return found ? found.value : "custom";
}

function stringifyOrEmpty(value: unknown): string {
  return value ? JSON.stringify(value, null, 2) : "";
}

function parseJsonField<T>(raw: string, label: string): T | undefined {
  if (!raw.trim()) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`${label} must be valid JSON`);
  }
}

export function EndpointForm({
  endpoint,
  environments = [],
  otherEndpoints = [],
}: {
  endpoint?: Endpoint;
  environments?: Environment[];
  otherEndpoints?: Endpoint[];
}) {
  const router = useRouter();
  const isEdit = Boolean(endpoint);

  const [name, setName] = useState(endpoint?.name ?? "");
  const [method, setMethod] = useState<HttpMethod>(endpoint?.method ?? "GET");
  const [url, setUrl] = useState(endpoint?.url ?? "");
  const [headers, setHeaders] = useState(stringifyOrEmpty(endpoint?.headers));
  const [body, setBody] = useState(stringifyOrEmpty(endpoint?.body));
  const [expectedStatusCode, setExpectedStatusCode] = useState(
    endpoint?.expected_status_code?.toString() ?? "",
  );
  const [expectedResponseField, setExpectedResponseField] = useState(
    endpoint?.expected_response_field ?? "",
  );
  const [expectedMaxResponseTimeMs, setExpectedMaxResponseTimeMs] = useState(
    endpoint?.expected_max_response_time_ms?.toString() ?? "",
  );
  const [expectedJsonSchema, setExpectedJsonSchema] = useState(
    stringifyOrEmpty(endpoint?.expected_json_schema),
  );
  const [environmentId, setEnvironmentId] = useState(
    endpoint?.environment_id ?? "none",
  );
  const [dependsOnEndpointId, setDependsOnEndpointId] = useState(
    endpoint?.depends_on_endpoint_id ?? "none",
  );
  const [extractVariableName, setExtractVariableName] = useState(
    endpoint?.extract_variable_name ?? "",
  );
  const [extractVariablePath, setExtractVariablePath] = useState(
    endpoint?.extract_variable_path ?? "",
  );
  const [alertWebhookUrl, setAlertWebhookUrl] = useState(
    endpoint?.alert_webhook_url ?? "",
  );
  const [schedulePreset, setSchedulePreset] = useState<
    (typeof SCHEDULE_PRESETS)[number]["value"]
  >(matchSchedulePreset(endpoint?.schedule_cron, endpoint?.schedule_enabled));
  const [customCron, setCustomCron] = useState(
    schedulePreset === "custom" ? (endpoint?.schedule_cron ?? "") : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    let input: EndpointInput;
    try {
      const preset = SCHEDULE_PRESETS.find((p) => p.value === schedulePreset);
      const scheduleCron =
        schedulePreset === "off"
          ? undefined
          : schedulePreset === "custom"
            ? customCron.trim()
            : (preset?.cron ?? undefined);

      if (schedulePreset === "custom" && !scheduleCron) {
        throw new Error("Custom schedule needs a cron expression");
      }

      if (dependsOnEndpointId !== "none" && (!extractVariableName.trim() || !extractVariablePath.trim())) {
        throw new Error("Chained endpoints need both a variable name and a response path to extract");
      }

      input = {
        name,
        method,
        url,
        headers: parseJsonField<Record<string, string>>(headers, "Headers"),
        body: parseJsonField<Record<string, unknown>>(body, "Body"),
        expectedStatusCode: expectedStatusCode
          ? Number(expectedStatusCode)
          : undefined,
        expectedResponseField: expectedResponseField || undefined,
        expectedMaxResponseTimeMs: expectedMaxResponseTimeMs
          ? Number(expectedMaxResponseTimeMs)
          : null,
        expectedJsonSchema:
          parseJsonField<Record<string, unknown>>(expectedJsonSchema, "JSON schema") ??
          null,
        scheduleEnabled: schedulePreset !== "off",
        scheduleCron,
        environmentId: environmentId !== "none" ? environmentId : null,
        dependsOnEndpointId:
          dependsOnEndpointId !== "none" ? dependsOnEndpointId : null,
        extractVariableName:
          dependsOnEndpointId !== "none" ? extractVariableName.trim() : null,
        extractVariablePath:
          dependsOnEndpointId !== "none" ? extractVariablePath.trim() : null,
        alertWebhookUrl: alertWebhookUrl.trim() || null,
      };
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && endpoint) {
        await updateEndpoint(endpoint.id, input);
      } else {
        await createEndpoint(input);
      }
      router.push("/");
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
            <CardTitle>Request</CardTitle>
            <CardDescription>What to call and how.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="flex gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="method">Method</Label>
                <Select
                  value={method}
                  onValueChange={(value) => setMethod(value as HttpMethod)}
                >
                  <SelectTrigger id="method" className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-1 flex-col gap-1.5">
                <Label htmlFor="url">URL</Label>
                <Input
                  id="url"
                  required
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://api.example.com/resource"
                  className="font-mono"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payload</CardTitle>
            <CardDescription>Optional JSON sent with the request.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="headers">Headers (JSON, optional)</Label>
              <Textarea
                id="headers"
                value={headers}
                onChange={(e) => setHeaders(e.target.value)}
                rows={3}
                placeholder='{ "Authorization": "Bearer ..." }'
                className="font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="body">Body (JSON, optional)</Label>
              <Textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                placeholder='{ "key": "value" }'
                className="font-mono"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Chaining</CardTitle>
          <CardDescription>
            Bind variables from an environment, or run another endpoint first and
            extract a value (e.g. an auth token) into this request.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex flex-col gap-1.5 sm:w-64">
              <Label htmlFor="environment">Environment</Label>
              <Select
                value={environmentId}
                onValueChange={(value) => setEnvironmentId(value ?? "none")}
              >
                <SelectTrigger id="environment" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {environments.map((env) => (
                    <SelectItem key={env.id} value={env.id}>
                      {env.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="dependsOn">Run this endpoint first</Label>
              <Select
                value={dependsOnEndpointId}
                onValueChange={(value) => setDependsOnEndpointId(value ?? "none")}
              >
                <SelectTrigger id="dependsOn" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {otherEndpoints.map((ep) => (
                    <SelectItem key={ep.id} value={ep.id}>
                      {ep.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {dependsOnEndpointId !== "none" && (
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="flex flex-1 flex-col gap-1.5">
                <Label htmlFor="extractVariableName">Save as variable</Label>
                <Input
                  id="extractVariableName"
                  required
                  value={extractVariableName}
                  onChange={(e) => setExtractVariableName(e.target.value)}
                  placeholder="token"
                  className="font-mono"
                />
              </div>

              <div className="flex flex-1 flex-col gap-1.5">
                <Label htmlFor="extractVariablePath">From response path</Label>
                <Input
                  id="extractVariablePath"
                  required
                  value={extractVariablePath}
                  onChange={(e) => setExtractVariablePath(e.target.value)}
                  placeholder="data.token"
                  className="font-mono"
                />
              </div>
            </div>
          )}

          {(environmentId !== "none" || dependsOnEndpointId !== "none") && (
            <p className="text-xs text-muted-foreground">
              Use <code className="font-mono">{"{{variableName}}"}</code> in the
              URL, headers, or body above to substitute values.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Schedule</CardTitle>
          <CardDescription>Auto-run this test on an interval.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1.5 sm:w-56">
            <Label htmlFor="schedule">Interval</Label>
            <Select
              value={schedulePreset}
              onValueChange={(value) =>
                setSchedulePreset(value as typeof schedulePreset)
              }
            >
              <SelectTrigger id="schedule" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCHEDULE_PRESETS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {schedulePreset === "custom" && (
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="customCron">Cron expression</Label>
              <Input
                id="customCron"
                required
                value={customCron}
                onChange={(e) => setCustomCron(e.target.value)}
                placeholder="*/10 * * * *"
                className="font-mono"
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Assertions</CardTitle>
          <CardDescription>What counts as a passing run.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex flex-col gap-1.5 sm:w-56">
              <Label htmlFor="expectedStatusCode">
                Expected status code (optional)
              </Label>
              <Input
                id="expectedStatusCode"
                type="number"
                value={expectedStatusCode}
                onChange={(e) => setExpectedStatusCode(e.target.value)}
              />
            </div>

            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="expectedResponseField">
                Expected response field (optional)
              </Label>
              <Input
                id="expectedResponseField"
                value={expectedResponseField}
                onChange={(e) => setExpectedResponseField(e.target.value)}
                placeholder="e.g. data.status"
              />
            </div>

            <div className="flex flex-col gap-1.5 sm:w-56">
              <Label htmlFor="expectedMaxResponseTimeMs">
                Max response time, ms (optional)
              </Label>
              <Input
                id="expectedMaxResponseTimeMs"
                type="number"
                value={expectedMaxResponseTimeMs}
                onChange={(e) => setExpectedMaxResponseTimeMs(e.target.value)}
                placeholder="500"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="expectedJsonSchema">
              Response JSON schema (optional)
            </Label>
            <Textarea
              id="expectedJsonSchema"
              value={expectedJsonSchema}
              onChange={(e) => setExpectedJsonSchema(e.target.value)}
              rows={4}
              placeholder='{ "type": "object", "required": ["status"] }'
              className="font-mono"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Alerts</CardTitle>
          <CardDescription>Get notified when a run fails.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="alertWebhookUrl">Failure webhook URL (optional)</Label>
            <Input
              id="alertWebhookUrl"
              type="url"
              value={alertWebhookUrl}
              onChange={(e) => setAlertWebhookUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/..."
              className="font-mono"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : isEdit ? "Save changes" : "Add endpoint"}
        </Button>
        <Link
          href="/"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

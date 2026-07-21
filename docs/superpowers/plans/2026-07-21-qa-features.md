# QA Feature Additions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship three independent QA-tool features: Excel export (README's unfinished stretch goal), per-endpoint failure webhook alerts, and a response-time trend chart on the endpoint history page.

**Architecture:** Excel export and the trend chart are pure frontend additions (client-side `xlsx`, recharts via the already-installed shadcn `chart` component). Webhook alerts add one backend column, one new stateless `AlertsService`, and a hook in the existing `TestExecutionService.execute()` flow — nothing changes about how tests run or record.

**Tech Stack:** Next.js App Router (frontend), NestJS + Supabase (backend), `xlsx` (SheetJS, new frontend dep), `recharts` (already installed), `date-fns` (already installed), Jest (already configured, backend only).

## Global Constraints

- Webhook delivery must never fail or delay the actual test run — wrap in try/catch, log via Nest `Logger`, never throw. 5s abort timeout (`AbortSignal.timeout(5000)`).
- No PDF export, no Slack-specific formatting, no global (non-per-endpoint) webhook config — out of scope per the approved spec.
- Date/time formatting anywhere in server-rendered output must use `date-fns` `format()` with an explicit token string, never `toLocaleString()`/`toLocaleDateString()` (this codebase hit a hydration-mismatch bug from this before — see `docs/superpowers/specs/2026-07-21-qa-features-design.md`).
- Chart uses the app's existing `--success`/`--destructive` CSS tokens for pass/fail — no new palette.
- Frontend has no test runner configured; frontend tasks are verified via `pnpm tsc --noEmit -p tsconfig.json`, `pnpm lint`, `pnpm build`, plus manual browser checks. Backend has Jest configured; new backend logic gets real unit tests.
- Follow existing conventions: base-ui `render` prop for trigger composition (see `components/DateField.tsx`, `components/ui/popover.tsx`), snake_case DB columns / camelCase DTO fields mapped explicitly in `endpoints.service.ts`, `null`-vs-`undefined` PATCH-clearing convention (`dto.field !== undefined` spread) already used throughout `endpoints.service.ts`.

---

### Task 1: `alert_webhook_url` schema and type plumbing

**Files:**
- Modify: `backend/src/endpoints/entities/endpoint.entity.ts`
- Modify: `backend/src/endpoints/dto/create-endpoint.dto.ts`
- Modify: `frontend/lib/types.ts`

**Interfaces:**
- Produces: `Endpoint.alert_webhook_url: string | null` (both backend entity and frontend type), `EndpointInput.alertWebhookUrl?: string | null`, `CreateEndpointDto.alertWebhookUrl?: string | null` (and inherited on `UpdateEndpointDto` via `PartialType`).

- [ ] **Step 1: Run this SQL in the Supabase SQL Editor**

```sql
alter table tp_endpoints add column alert_webhook_url text;
```

- [ ] **Step 2: Add the field to the backend entity**

In `backend/src/endpoints/entities/endpoint.entity.ts`, add the field to the `Endpoint` interface, right after `extract_variable_path`:

```ts
  extract_variable_path: string | null;
  alert_webhook_url: string | null;
  created_at: string;
```

- [ ] **Step 3: Add the field to the create DTO**

In `backend/src/endpoints/dto/create-endpoint.dto.ts`, add at the end of the class body:

```ts
  @IsOptional()
  @IsUrl({ require_tld: false })
  alertWebhookUrl?: string | null;
```

- [ ] **Step 4: Add the field to the frontend types**

In `frontend/lib/types.ts`, add to `Endpoint` (after `extract_variable_path`):

```ts
  extract_variable_path: string | null;
  alert_webhook_url: string | null;
  created_at: string;
```

And to `EndpointInput` (after `extractVariablePath`):

```ts
  extractVariablePath?: string | null;
  alertWebhookUrl?: string | null;
```

- [ ] **Step 5: Verify both apps still type-check**

Run: `cd backend && pnpm tsc --noEmit -p tsconfig.json`
Expected: no errors.

Run: `cd frontend && pnpm tsc --noEmit -p tsconfig.json`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add backend/src/endpoints/entities/endpoint.entity.ts backend/src/endpoints/dto/create-endpoint.dto.ts frontend/lib/types.ts
git commit -m "feat: add alert_webhook_url field to endpoint schema and types"
```

---

### Task 2: `AlertsService` with unit tests

**Files:**
- Create: `backend/src/test-runner/alerts.service.ts`
- Test: `backend/src/test-runner/alerts.service.spec.ts`

**Interfaces:**
- Consumes: `Endpoint` (from `../endpoints/entities/endpoint.entity`, has `alert_webhook_url: string | null` per Task 1), `TestRun` (from `./entities/test-run.entity`).
- Produces: `AlertsService.notifyFailure(endpoint: Endpoint, run: TestRun): Promise<void>` — no-ops if `endpoint.alert_webhook_url` is falsy; otherwise POSTs a JSON payload and never throws.

- [ ] **Step 1: Write the failing test**

Create `backend/src/test-runner/alerts.service.spec.ts`:

```ts
import { AlertsService } from './alerts.service';
import { Endpoint } from '../endpoints/entities/endpoint.entity';
import { TestRun } from './entities/test-run.entity';

function makeEndpoint(overrides: Partial<Endpoint> = {}): Endpoint {
  return {
    id: 'endpoint-1',
    name: 'Test Endpoint',
    method: 'GET',
    url: 'https://api.example.com',
    headers: null,
    body: null,
    expected_status_code: null,
    expected_response_field: null,
    expected_max_response_time_ms: null,
    expected_json_schema: null,
    schedule_cron: null,
    schedule_enabled: false,
    environment_id: null,
    depends_on_endpoint_id: null,
    extract_variable_name: null,
    extract_variable_path: null,
    alert_webhook_url: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeRun(overrides: Partial<TestRun> = {}): TestRun {
  return {
    id: 'run-1',
    endpoint_id: 'endpoint-1',
    status_code: 500,
    response_time_ms: 120,
    response_body: { error: 'boom' },
    passed: false,
    run_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('AlertsService', () => {
  let service: AlertsService;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    service = new AlertsService();
    fetchMock = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it('does nothing when the endpoint has no webhook url', async () => {
    await service.notifyFailure(
      makeEndpoint({ alert_webhook_url: null }),
      makeRun(),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('POSTs the run payload to the configured webhook url', async () => {
    const endpoint = makeEndpoint({
      alert_webhook_url: 'https://hooks.example.com/x',
    });
    const run = makeRun();

    await service.notifyFailure(endpoint, run);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://hooks.example.com/x');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toMatchObject({
      endpoint_id: 'endpoint-1',
      endpoint_name: 'Test Endpoint',
      status_code: 500,
      passed: false,
    });
  });

  it('swallows webhook failures without throwing', async () => {
    fetchMock.mockRejectedValue(new Error('network down'));
    const endpoint = makeEndpoint({
      alert_webhook_url: 'https://hooks.example.com/x',
    });

    await expect(
      service.notifyFailure(endpoint, makeRun()),
    ).resolves.toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && pnpm test alerts.service.spec.ts`
Expected: FAIL — `Cannot find module './alerts.service'`.

- [ ] **Step 3: Write the implementation**

Create `backend/src/test-runner/alerts.service.ts`:

```ts
import { Injectable, Logger } from '@nestjs/common';
import { Endpoint } from '../endpoints/entities/endpoint.entity';
import { TestRun } from './entities/test-run.entity';

const WEBHOOK_TIMEOUT_MS = 5000;

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  async notifyFailure(endpoint: Endpoint, run: TestRun): Promise<void> {
    if (!endpoint.alert_webhook_url) return;

    const payload = {
      endpoint_id: endpoint.id,
      endpoint_name: endpoint.name,
      method: endpoint.method,
      url: endpoint.url,
      status_code: run.status_code,
      response_time_ms: run.response_time_ms,
      passed: run.passed,
      run_at: run.run_at,
      response_body: run.response_body,
    };

    try {
      await fetch(endpoint.alert_webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
      });
    } catch (err) {
      this.logger.warn(
        `Failure webhook for endpoint ${endpoint.id} failed: ${(err as Error).message}`,
      );
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && pnpm test alerts.service.spec.ts`
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add backend/src/test-runner/alerts.service.ts backend/src/test-runner/alerts.service.spec.ts
git commit -m "feat: add AlertsService for failure webhook delivery"
```

---

### Task 3: Wire alerts into test execution and endpoint persistence

**Files:**
- Modify: `backend/src/test-runner/test-runner.module.ts`
- Modify: `backend/src/test-runner/test-execution.service.ts`
- Modify: `backend/src/endpoints/endpoints.service.ts`

**Interfaces:**
- Consumes: `AlertsService.notifyFailure(endpoint, run)` from Task 2; `TestRun.passed: boolean` (existing field).
- Produces: `TestExecutionService.execute()` now fires the webhook on any run where `run.passed === false`, no change to its existing `Promise<TestRun>` return type.

- [ ] **Step 1: Register `AlertsService` in the module**

In `backend/src/test-runner/test-runner.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { TestRunnerService } from './test-runner.service';
import { TestRunsService } from './test-runs.service';
import { TestExecutionService } from './test-execution.service';
import { AlertsService } from './alerts.service';

@Module({
  providers: [
    TestRunnerService,
    TestRunsService,
    TestExecutionService,
    AlertsService,
  ],
  exports: [TestRunnerService, TestRunsService, TestExecutionService],
})
export class TestRunnerModule {}
```

- [ ] **Step 2: Call the alert after recording a run**

In `backend/src/test-runner/test-execution.service.ts`, add the import and constructor param:

```ts
import { TestRunnerService } from './test-runner.service';
import { TestRunsService } from './test-runs.service';
import { AlertsService } from './alerts.service';
import { getByPath, resolveEndpoint } from './utils';
```

```ts
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly testRunnerService: TestRunnerService,
    private readonly testRunsService: TestRunsService,
    private readonly alertsService: AlertsService,
  ) {}

  async execute(endpoint: Endpoint): Promise<TestRun> {
    const vars = await this.resolveVariables(
      endpoint,
      new Set([endpoint.id]),
      0,
    );
    const resolved = resolveEndpoint(endpoint, vars);
    const result = await this.testRunnerService.run(resolved);
    const run = await this.testRunsService.record(endpoint, result);

    if (!run.passed) {
      await this.alertsService.notifyFailure(endpoint, run);
    }

    return run;
  }
```

- [ ] **Step 3: Map the new field in `EndpointsService`**

In `backend/src/endpoints/endpoints.service.ts`, `create()` — add to the `.insert({...})` object, after `extract_variable_path`:

```ts
        extract_variable_path: dto.extractVariablePath ?? null,
        alert_webhook_url: dto.alertWebhookUrl ?? null,
```

`update()` — add to the `.update({...})` object, after the `extractVariablePath` spread:

```ts
        ...(dto.extractVariablePath !== undefined && {
          extract_variable_path: dto.extractVariablePath,
        }),
        ...(dto.alertWebhookUrl !== undefined && {
          alert_webhook_url: dto.alertWebhookUrl,
        }),
```

- [ ] **Step 4: Verify**

Run: `cd backend && pnpm tsc --noEmit -p tsconfig.json`
Expected: no errors.

Run: `cd backend && pnpm test`
Expected: all tests pass (including `alerts.service.spec.ts` from Task 2).

Run: `cd backend && pnpm build`
Expected: builds clean.

- [ ] **Step 5: Commit**

```bash
git add backend/src/test-runner/test-runner.module.ts backend/src/test-runner/test-execution.service.ts backend/src/endpoints/endpoints.service.ts
git commit -m "feat: fire failure webhook after a failed test run"
```

---

### Task 4: Endpoint form field and end-to-end verification

**Files:**
- Modify: `frontend/components/EndpointForm.tsx`

**Interfaces:**
- Consumes: `EndpointInput.alertWebhookUrl?: string | null` (Task 1).

- [ ] **Step 1: Add state**

In `frontend/components/EndpointForm.tsx`, after the `extractVariablePath` state declaration:

```ts
  const [extractVariablePath, setExtractVariablePath] = useState(
    endpoint?.extract_variable_path ?? "",
  );
  const [alertWebhookUrl, setAlertWebhookUrl] = useState(
    endpoint?.alert_webhook_url ?? "",
  );
```

- [ ] **Step 2: Include it in the submitted input**

In the `input = {...}` object inside `handleSubmit`, after `extractVariablePath`:

```ts
        extractVariablePath:
          dependsOnEndpointId !== "none" ? extractVariablePath.trim() : null,
        alertWebhookUrl: alertWebhookUrl.trim() || null,
```

- [ ] **Step 3: Add the field UI**

Add a new `Card` after the "Assertions" card (before the final `<div className="flex items-center gap-3">` submit row):

```tsx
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
```

- [ ] **Step 4: Verify types/lint/build**

Run: `cd frontend && pnpm tsc --noEmit -p tsconfig.json && pnpm lint && pnpm build`
Expected: no errors.

- [ ] **Step 5: Manual end-to-end check**

1. Start both dev servers: `cd backend && pnpm start:dev`, `cd frontend && pnpm dev`.
2. Get a throwaway URL from `https://webhook.site`.
3. Edit an endpoint, set "Failure webhook URL" to that URL, save.
4. Make the endpoint fail (e.g. set an expected status code it won't return, or point it at a URL that 500s).
5. Click "Run Test". Confirm on webhook.site that a POST arrived with `endpoint_id`, `endpoint_name`, `status_code`, `passed: false`, `run_at`, `response_body`.
6. Change the webhook URL to garbage (`https://nonexistent.invalid/x`), run again. Confirm the test run still completes and appears correctly in history (the broken webhook must not break the run) and the backend logs a `Logger.warn` line for the failed delivery.

- [ ] **Step 6: Commit**

```bash
git add frontend/components/EndpointForm.tsx
git commit -m "feat: add failure webhook URL field to endpoint form"
```

---

### Task 5: Excel export

**Files:**
- Modify: `frontend/package.json` (adds `xlsx`)
- Create: `frontend/components/ui/dropdown-menu.tsx` (generated)
- Modify: `frontend/components/ExportRunsButton.tsx`

**Interfaces:**
- No cross-task interface — `ExportRunsButton` keeps its existing public props (`runs: TestRun[]`, `endpointName: string`).

- [ ] **Step 1: Install dependencies**

Run: `cd frontend && pnpm add xlsx`
Expected: `xlsx` added to `frontend/package.json` dependencies.

Run: `cd frontend && pnpm dlx shadcn@latest add dropdown-menu`
Expected: creates `frontend/components/ui/dropdown-menu.tsx` (base-ui `Menu`-backed, matching this project's `base-nova` style — same pattern as the existing `select.tsx`/`popover.tsx`).

- [ ] **Step 2: Rewrite the export button as a dropdown**

Replace the full contents of `frontend/components/ExportRunsButton.tsx`:

```tsx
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
```

- [ ] **Step 3: Verify**

Run: `cd frontend && pnpm tsc --noEmit -p tsconfig.json && pnpm lint && pnpm build`
Expected: no errors. If `DropdownMenuTrigger` doesn't forward a `render` prop the way `PopoverTrigger`/`SelectTrigger` do, `tsc` will surface it here — check the generated `dropdown-menu.tsx`'s `DropdownMenuTrigger` prop type and match its actual composition prop name.

- [ ] **Step 4: Manual check**

`pnpm dev`, open an endpoint's history page with at least one run, click "Export" → "Export CSV" (unchanged behavior, sanity check) and "Export Excel" (new — confirm the downloaded `.xlsx` opens and the rows match the CSV content).

- [ ] **Step 5: Commit**

```bash
git add frontend/package.json frontend/pnpm-lock.yaml frontend/components/ui/dropdown-menu.tsx frontend/components/ExportRunsButton.tsx
git commit -m "feat: add Excel export alongside CSV"
```

---

### Task 6: Extract shared `formatRunAt`

**Files:**
- Create: `frontend/lib/format.ts`
- Modify: `frontend/components/RunHistoryList.tsx`

**Interfaces:**
- Produces: `formatRunAt(runAt: string): string` — deterministic, locale-independent (`date-fns` `format()`, not `toLocaleString()`). Task 7's chart consumes this.

- [ ] **Step 1: Create the shared formatter**

Create `frontend/lib/format.ts`:

```ts
import { format } from "date-fns";

export function formatRunAt(runAt: string): string {
  return format(new Date(runAt), "M/d/yyyy, h:mm:ss a");
}
```

- [ ] **Step 2: Point `RunHistoryList` at it**

In `frontend/components/RunHistoryList.tsx`, replace:

```ts
import { format } from "date-fns";
import { TestRun } from "@/lib/types";
```

with:

```ts
import { TestRun } from "@/lib/types";
import { formatRunAt } from "@/lib/format";
```

and delete the local `formatRunAt` function definition (currently right after `statusColor`):

```ts
function formatRunAt(runAt: string): string {
  return format(new Date(runAt), "M/d/yyyy, h:mm:ss a");
}
```

- [ ] **Step 3: Verify**

Run: `cd frontend && pnpm tsc --noEmit -p tsconfig.json && pnpm lint && pnpm build`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add frontend/lib/format.ts frontend/components/RunHistoryList.tsx
git commit -m "refactor: extract shared formatRunAt into lib/format"
```

---

### Task 7: `ResponseTimeChart` component

**Files:**
- Create: `frontend/components/ResponseTimeChart.tsx`

**Interfaces:**
- Consumes: `TestRun[]` (existing type), `formatRunAt` (Task 6), `ChartConfig`/`ChartContainer`/`ChartTooltip`/`ChartTooltipContent` (existing `components/ui/chart.tsx`).
- Produces: `ResponseTimeChart({ runs: TestRun[] })` — renders `null` when `runs.length === 0`.

- [ ] **Step 1: Write the component**

Create `frontend/components/ResponseTimeChart.tsx`:

```tsx
"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { TestRun } from "@/lib/types";
import { formatRunAt } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

const chartConfig = {
  response_time_ms: {
    label: "Response time (ms)",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

function TrendDot(props: { cx?: number; cy?: number; payload?: TestRun }) {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null || !payload) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={3}
      fill={payload.passed ? "var(--success)" : "var(--destructive)"}
      stroke="var(--background)"
      strokeWidth={1}
    />
  );
}

export function ResponseTimeChart({ runs }: { runs: TestRun[] }) {
  if (runs.length === 0) return null;

  const data = [...runs].sort(
    (a, b) => new Date(a.run_at).getTime() - new Date(b.run_at).getTime(),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Response time trend</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-56 w-full">
          <LineChart accessibilityLayer data={data}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="run_at"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={formatRunAt}
              minTickGap={40}
            />
            <YAxis tickLine={false} axisLine={false} width={40} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => formatRunAt(String(value))}
                  formatter={(value, _name, _item, _index, payload) => (
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {(payload as TestRun).passed ? "Pass" : "Fail"}
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        {String(value)} ms
                      </span>
                    </div>
                  )}
                />
              }
            />
            <Line
              dataKey="response_time_ms"
              type="monotone"
              stroke="var(--color-response_time_ms)"
              strokeWidth={2}
              dot={<TrendDot />}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Verify**

Run: `cd frontend && pnpm tsc --noEmit -p tsconfig.json && pnpm lint && pnpm build`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/components/ResponseTimeChart.tsx
git commit -m "feat: add ResponseTimeChart component"
```

---

### Task 8: Wire the chart into the history page

**Files:**
- Modify: `frontend/app/endpoints/[id]/history/page.tsx`

**Interfaces:**
- Consumes: `ResponseTimeChart` (Task 7).

- [ ] **Step 1: Import and render it**

In `frontend/app/endpoints/[id]/history/page.tsx`, add the import:

```tsx
import { RunHistoryList } from "@/components/RunHistoryList";
import { ResponseTimeChart } from "@/components/ResponseTimeChart";
```

Add the chart above the diff/history section:

```tsx
      <ResponseTimeChart runs={runs} />

      {runs.length >= 2 && <RunDiffView latest={runs[0]} previous={runs[1]} />}

      <RunHistoryList runs={runs} />
```

- [ ] **Step 2: Verify**

Run: `cd frontend && pnpm tsc --noEmit -p tsconfig.json && pnpm lint && pnpm build`
Expected: no errors.

- [ ] **Step 3: Manual visual check**

`pnpm dev`, open an endpoint history page with several runs (mix of pass/fail if possible). Confirm: chart renders above the diff/history list, x-axis dates match the format used elsewhere (`M/d/yyyy, h:mm:ss a`), dots are colored green for pass / red for fail, hovering shows a tooltip with the exact ms value and Pass/Fail label, and the chart doesn't render (no empty chart shell) on an endpoint with zero runs.

- [ ] **Step 4: Commit**

```bash
git add "frontend/app/endpoints/[id]/history/page.tsx"
git commit -m "feat: show response-time trend chart on endpoint history page"
```

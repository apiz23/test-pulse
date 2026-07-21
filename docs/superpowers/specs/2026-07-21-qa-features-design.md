# QA Feature Additions — Excel Export, Failure Webhooks, Response-Time Trend Chart

Date: 2026-07-21

## Context

README lists "Export test results/history to PDF or Excel" as an unfinished stretch
goal (CSV export exists, PDF/Excel does not). Diff checking is already done
(`RunDiffView.tsx` colored JSON diff) despite the README wording implying it's a
stretch goal too — no work needed there.

Two additional features chosen as natural extensions of an API-testing/monitoring
tool, using data already collected in `tp_test_runs`:

- Failure alerts (nothing currently notifies you when a scheduled test starts failing)
- Response-time trend chart (response time is recorded per run but never visualized
  over time)

Three independent, separately shippable pieces.

## A. Excel export

- Add `xlsx` (SheetJS) as a frontend dependency. Client-side only — no backend
  change, mirrors the existing CSV export which already works entirely in the
  browser off the `runs` array the history page already fetched.
- `components/ExportRunsButton.tsx`: replace the single "Export CSV" button with a
  small dropdown menu (base-ui `Menu`, consistent with the rest of the app's
  primitives) offering "Export CSV" and "Export Excel". Excel path builds the same
  row shape as `toCsv()` via `XLSX.utils.json_to_sheet` → `XLSX.writeFile`.
- No new column/schema changes.

## B. Failure webhook alerts

- DB migration: `alter table tp_endpoints add column alert_webhook_url text;`
  (nullable — opt-in per endpoint).
- `Endpoint` entity/DTOs (`backend/src/endpoints/entities/endpoint.entity.ts`,
  `create-endpoint.dto.ts`, `update-endpoint.dto.ts`) and frontend `lib/types.ts` /
  `EndpointInput` gain `alert_webhook_url: string | null`.
- `EndpointForm.tsx`: new optional text field, "Alert webhook URL", grouped near the
  other expectation fields. Same null-vs-undefined clearing pattern already used for
  the other optional fields in this form (send explicit `null` to clear).
- Backend: new `AlertsService` (`backend/src/test-runner/alerts.service.ts` or its
  own `alerts` module — colocate in `test-runner` since it's only consumed there) —
  `notifyFailure(endpoint: Endpoint, run: TestRun): Promise<void>`:
  - No-op if `endpoint.alert_webhook_url` is falsy.
  - `fetch(url, { method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify(payload), signal: AbortSignal.timeout(5000) })`.
  - Payload: `{ endpoint_id, endpoint_name, method, url, status_code,
    response_time_ms, passed, run_at, response_body }`.
  - Wrapped in try/catch; failures are logged via Nest's `Logger`, never thrown.
- Hook point: `TestExecutionService.execute()` in
  `backend/src/test-runner/test-execution.service.ts`, right after
  `testRunsService.record(...)` returns — if `run.passed === false`, call
  `alertsService.notifyFailure(endpoint, run)` without awaiting failure to
  propagate (await the call, but its own internals swallow errors so `execute()`
  can't fail because of it).
  - Fires on the top-level endpoint only, not on dependency-chain sub-requests
    (`resolveVariables`'s internal `testRunnerService.run(resolvedDep)` calls stay
    as-is — those aren't persisted as their own `TestRun` rows today either).

## C. Response-time trend chart

- shadcn `chart` component and `recharts` are already installed
  (`components/ui/chart.tsx` present, `recharts@3.8.0` in `frontend/package.json`)
  — no install step needed.
- New `components/ResponseTimeChart.tsx`, client component. Props: `runs: TestRun[]`
  (reuses the array already fetched on the history page — sort ascending by
  `run_at` for the x-axis, the page currently receives them newest-first).
- Single-series `LineChart`, `dataKey="response_time_ms"`. `ChartConfig`:
  `{ response_time_ms: { label: "Response time (ms)", color: "var(--chart-1)" } }`.
  Single series → chart title ("Response time trend") names the axis, no
  `ChartLegend` needed per the dataviz skill's single-series rule.
- Custom `dot` render on `<Line>`: color each point via the run's `passed` field
  using the app's existing status tokens — `var(--success)` / `var(--destructive)`
  (same semantics as `statusColor()` in `RunHistoryList.tsx`, no new palette
  introduced). `<XAxis dataKey="run_at" tickFormatter={formatRunAt}>` reusing the
  existing `date-fns`-based formatter (extract it from `RunHistoryList.tsx` into a
  shared `lib/format.ts` so both components use the identical deterministic
  formatting — avoids re-introducing a hydration-mismatch risk).
- `ChartTooltip`/`ChartTooltipContent` on hover shows the exact response time and
  (via a `formatter`) the pass/fail label, so status is never conveyed by dot color
  alone.
- Placed on `app/endpoints/[id]/history/page.tsx`, above the existing
  `RunDiffView`/`RunHistoryList` section. Hidden (or shows an empty state) when
  `runs.length === 0`, matching `RunHistoryList`'s existing empty state.

## Error handling

- B is designed to fail silently by contract — a broken/slow webhook must never
  block or fail the actual test run. 5s abort timeout prevents a hung endpoint from
  delaying `execute()`.
- A and C have no new failure modes; both degrade to existing empty/zero-run states.

## Testing

- Standard verification sequence both apps: `pnpm tsc --noEmit`, `pnpm lint`,
  `pnpm build`.
- B: manual check against a throwaway webhook receiver (e.g. `webhook.site`) —
  trigger one failing run, confirm payload shape and confirm a run continues to
  record correctly when the webhook URL is unreachable/garbage.
- A: manual check that the generated `.xlsx` opens and matches the CSV content.
- C: manual check in-browser — points render in run order, colors match pass/fail,
  tooltip shows correct values, empty state with 0/1 runs doesn't crash.

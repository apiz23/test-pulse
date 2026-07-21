import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Clock,
  Globe,
  Link2,
  ListChecks,
  Ruler,
  TrendingUp,
  Webhook,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MethodBadge } from "@/components/MethodBadge";
import { HttpMethod } from "@/lib/types";

export const metadata: Metadata = {
  title: "About — TestPulse",
  description: "What TestPulse is and how it tracks API tests over time.",
};

const STEPS = [
  {
    n: "01",
    title: "Add an endpoint",
    body: "Register a request: method, URL, headers, body. Pin an expected status, response field, response-time budget, or JSON schema — whatever counts as \"passing\" for this call.",
  },
  {
    n: "02",
    title: "Run it — by hand, on a schedule, or chained",
    body: "Fire it manually, let a cron interval run it unattended, or chain it behind another endpoint to pull in a fresh auth token first. The backend makes the request server-side, so no CORS and no credentials in the browser.",
  },
  {
    n: "03",
    title: "Track it over time",
    body: "Every run is logged — timestamp, status, timing, pass/fail. History is filterable by date and outcome, and exportable to CSV or Excel.",
  },
  {
    n: "04",
    title: "Catch regressions",
    body: "The diff view compares the latest response body against the previous run and highlights exactly what changed — the part that turns \"seems fine\" into \"here's proof.\"",
  },
];

const POWERS = [
  {
    icon: Clock,
    title: "Scheduled runs",
    body: "Cron per endpoint — every 5 minutes, hourly, daily. Regressions get caught while you're not looking.",
    sample: "0 * * * *",
  },
  {
    icon: Link2,
    title: "Chained requests",
    body: "Run one endpoint to get a token, extract it from the response, and hand it to the next — up to 5 links deep.",
    sample: "data.token → {{token}}",
  },
  {
    icon: Globe,
    title: "Environments",
    body: "One endpoint, several targets. Swap base URLs and secrets per environment without touching the request.",
    sample: "{{baseUrl}}/v1/users",
  },
  {
    icon: Ruler,
    title: "Richer assertions",
    body: "Status code, response field, response-time budget, and JSON schema — combine any of them into one pass/fail.",
    sample: "≤ 500ms · schema valid",
  },
  {
    icon: ListChecks,
    title: "Bulk run",
    body: "Run every saved endpoint in one pass, three at a time, with a live progress bar for the whole batch.",
    sample: "Run all →",
  },
  {
    icon: Webhook,
    title: "Failure alerts",
    body: "Set a webhook per endpoint and get notified the moment a run fails — Slack, Discord, or anything that takes a POST.",
    sample: "POST → on fail",
  },
  {
    icon: TrendingUp,
    title: "Response-time trends",
    body: "Every run's timing plotted over time, color-coded by pass/fail, so a slow creep shows up before it's an outage.",
    sample: "ms over time",
  },
];

const STACK = [
  { name: "Next.js", role: "Frontend — App Router, Server Components" },
  { name: "NestJS", role: "Backend — schedules and fires the real requests" },
  { name: "Supabase", role: "Postgres — endpoints, environments, run history" },
];

const MONITOR_ROWS: {
  method: HttpMethod;
  name: string;
  status: number;
  ms: number;
  passed: boolean;
}[] = [
  { method: "GET", name: "auth / session", status: 200, ms: 61, passed: true },
  { method: "POST", name: "orders / create", status: 201, ms: 142, passed: true },
  { method: "GET", name: "inventory / sync", status: 503, ms: 812, passed: false },
  { method: "PUT", name: "profile / update", status: 200, ms: 96, passed: true },
];

function statusColor(status: number): string {
  if (status >= 500) return "text-destructive";
  if (status >= 300) return "text-warning";
  return "text-success";
}

export default function AboutPage() {
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-1 flex-col px-6 py-10 sm:px-8 md:px-12 md:py-14 lg:px-16 2xl:px-24">
      {/* Hero */}
      <section className="grid grid-cols-1 gap-10 border-b border-border pb-12 lg:grid-cols-12 lg:items-center lg:gap-12 lg:pb-16">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <span className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
            </span>
            self-hosted · v1
          </span>
          <h1 className="max-w-xl text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
            A personal Postman that never forgets a response.
          </h1>
          <p className="max-w-xl text-base text-pretty text-muted-foreground">
            TestPulse saves a request once, then re-runs it — by hand, on a
            cron schedule, or chained behind another call — and keeps every
            response so you can see exactly how, and when, it changed.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <Button nativeButton={false} render={<Link href="/" />}>
              Go to dashboard
              <ArrowRight />
            </Button>
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href="/endpoints/new" />}
            >
              Add an endpoint
            </Button>
          </div>
        </div>

        <Card className="gap-0 py-0 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Recent runs
            </span>
            <span className="flex items-center gap-1.5 font-mono text-[0.7rem] text-muted-foreground">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
              </span>
              live
            </span>
          </div>
          <CardContent className="flex flex-col divide-y divide-border px-0 py-0">
            {MONITOR_ROWS.map((row) => (
              <div
                key={row.name}
                className="flex items-center gap-3 px-4 py-2.5 font-mono text-xs"
              >
                <MethodBadge method={row.method} />
                <span className="min-w-0 flex-1 truncate text-foreground/80">
                  {row.name}
                </span>
                <span className={statusColor(row.status)}>{row.status}</span>
                <span className="w-12 shrink-0 text-right tabular-nums text-muted-foreground">
                  {row.ms}ms
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* Why + How it works */}
      <section className="grid grid-cols-1 gap-10 border-b border-border py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
        <div className="flex flex-col gap-3 lg:col-span-4">
          <h2 className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Why it exists
          </h2>
          <p className="text-sm text-pretty text-foreground/90">
            Manual API checks disappear the moment you close the tab.
            TestPulse was built as prep for QA and data-testing work — where
            the job isn&apos;t just &ldquo;does this endpoint work,&rdquo;
            it&apos;s &ldquo;does it still work the same way it did last
            week, and can you prove it.&rdquo; Every run gets logged,
            compared, and kept, so regressions show up as a diff instead of
            a support ticket.
          </p>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-8">
          <h2 className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase lg:hidden">
            How it works
          </h2>
          <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {STEPS.map((step) => (
              <li key={step.n} className="flex flex-col gap-2">
                <span className="font-mono text-sm font-medium text-primary">
                  {step.n}
                </span>
                <h3 className="text-sm font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="text-sm text-pretty text-muted-foreground">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Core testing power */}
      <section className="flex flex-col gap-6 border-b border-border py-12 lg:py-16">
        <h2 className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Core testing power
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {POWERS.map((power) => (
            <Card key={power.title} className="gap-3 py-4">
              <CardContent className="flex flex-col gap-2">
                <power.icon className="size-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  {power.title}
                </h3>
                <p className="text-sm text-pretty text-muted-foreground">
                  {power.body}
                </p>
                <code className="mt-1 w-fit rounded-md bg-muted/50 px-2 py-1 font-mono text-[0.7rem] text-foreground/70">
                  {power.sample}
                </code>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Stack + CTA */}
      <section className="grid grid-cols-1 gap-10 py-12 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-16">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <h2 className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Built with
          </h2>
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {STACK.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <span className="font-mono text-sm font-medium text-foreground">
                  {item.name}
                </span>
                <span className="text-sm text-muted-foreground">
                  {item.role}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <Card className="lg:col-span-5">
          <CardContent className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-foreground">
              Ready to track your first endpoint?
            </h2>
            <p className="text-sm text-pretty text-muted-foreground">
              Takes under a minute — name it, point it at a URL, and TestPulse
              starts keeping score.
            </p>
            <Button
              className="mt-1 w-fit"
              nativeButton={false}
              render={<Link href="/endpoints/new" />}
            >
              Add an endpoint
              <ArrowRight />
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

import Link from "next/link";
import { getEndpoint, listTestRuns } from "@/lib/services/endpoints";
import { MethodBadge } from "@/components/MethodBadge";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { RunDiffView } from "@/components/RunDiffView";
import { RunHistoryList } from "@/components/RunHistoryList";
import { ResponseTimeChart } from "@/components/ResponseTimeChart";
import { ExportRunsButton } from "@/components/ExportRunsButton";
import { DateField } from "@/components/DateField";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default async function EndpointHistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; to?: string; passed?: string }>;
}) {
  const { id } = await params;
  const filters = await searchParams;
  const [endpoint, runs] = await Promise.all([
    getEndpoint(id),
    listTestRuns(id, {
      from: filters.from,
      to: filters.to,
      passed:
        filters.passed === "true" || filters.passed === "false"
          ? filters.passed
          : undefined,
    }),
  ]);

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/" />}>Endpoints</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{endpoint.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <MethodBadge method={endpoint.method} />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight text-foreground">
              {endpoint.name}
            </h1>
            <p className="truncate font-mono text-xs text-muted-foreground">
              {endpoint.url}
            </p>
          </div>
        </div>
      </div>

      <form className="flex flex-wrap items-end gap-3 rounded-lg border border-border p-3">
        <DateField name="from" label="From" defaultValue={filters.from} />
        <DateField name="to" label="To" defaultValue={filters.to} />
        <div className="flex flex-col gap-1">
          <label className="text-sm text-muted-foreground">Status</label>
          <Select name="passed" defaultValue={filters.passed ?? "all"}>
            <SelectTrigger size="sm" className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="true">Pass</SelectItem>
              <SelectItem value="false">Fail</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" size="sm">
          Filter
        </Button>
        <div className="ml-auto">
          <ExportRunsButton runs={runs} endpointName={endpoint.name} />
        </div>
      </form>

      <ResponseTimeChart runs={runs} />

      {runs.length >= 2 && <RunDiffView latest={runs[0]} previous={runs[1]} />}

      <RunHistoryList runs={runs} />
    </div>
  );
}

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
                        {(payload as unknown as TestRun).passed
                          ? "Pass"
                          : "Fail"}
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

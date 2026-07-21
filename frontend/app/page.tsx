import Link from "next/link";
import { listEndpoints } from "@/lib/services/endpoints";
import { listEnvironments } from "@/lib/services/environments";
import { EndpointList } from "@/components/EndpointList";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default async function Home() {
  const [endpoints, environments] = await Promise.all([
    listEndpoints(),
    listEnvironments().catch(() => []),
  ]);

  const scheduled = endpoints.filter((e) => e.schedule_enabled).length;
  const chained = endpoints.filter((e) => e.depends_on_endpoint_id).length;

  const stats = [
    { label: "Endpoints", value: endpoints.length },
    { label: "Scheduled", value: scheduled },
    { label: "Chained", value: chained },
    { label: "Environments", value: environments.length },
  ];

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-8">
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Endpoints
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {endpoints.length === 0
              ? "no endpoints configured"
              : `${endpoints.length} endpoint${endpoints.length === 1 ? "" : "s"} tracked`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link href="/environments" />}
          >
            Environments
          </Button>
          <Button nativeButton={false} render={<Link href="/endpoints/new" />}>
            Add endpoint
          </Button>
        </div>
      </div>

      {endpoints.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label} className="gap-1 px-4 py-3">
              <p className="font-mono text-xs text-muted-foreground uppercase tracking-wide">
                {stat.label}
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                {stat.value}
              </p>
            </Card>
          ))}
        </div>
      )}

      <EndpointList endpoints={endpoints} />
    </div>
  );
}

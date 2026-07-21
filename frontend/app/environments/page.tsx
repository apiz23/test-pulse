import Link from "next/link";
import { listEnvironments } from "@/lib/services/environments";
import { listEndpoints } from "@/lib/services/endpoints";
import { EnvironmentList } from "@/components/EnvironmentList";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default async function EnvironmentsPage() {
  const [environments, endpoints] = await Promise.all([
    listEnvironments(),
    listEndpoints().catch(() => []),
  ]);

  const usage: Record<string, number> = {};
  for (const endpoint of endpoints) {
    if (!endpoint.environment_id) continue;
    usage[endpoint.environment_id] = (usage[endpoint.environment_id] ?? 0) + 1;
  }

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Environments
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {environments.length} environment{environments.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/environments/new" />}>
          <Plus />
          Add environment
        </Button>
      </div>

      <EnvironmentList environments={environments} usage={usage} />
    </div>
  );
}

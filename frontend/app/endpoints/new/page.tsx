import Link from "next/link";
import { EndpointForm } from "@/components/EndpointForm";
import { listEndpoints } from "@/lib/services/endpoints";
import { listEnvironments } from "@/lib/services/environments";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export default async function NewEndpointPage() {
  const [environments, endpoints] = await Promise.all([
    listEnvironments().catch(() => []),
    listEndpoints().catch(() => []),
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
            <BreadcrumbPage>Add endpoint</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Add endpoint
        </h1>
        <p className="text-sm text-muted-foreground">
          Define a request to test and track over time.
        </p>
      </div>

      <div className="w-full max-w-4xl">
        <EndpointForm environments={environments} otherEndpoints={endpoints} />
      </div>
    </div>
  );
}

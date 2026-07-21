import Link from "next/link";
import { getEndpoint, listEndpoints } from "@/lib/services/endpoints";
import { listEnvironments } from "@/lib/services/environments";
import { EndpointForm } from "@/components/EndpointForm";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export default async function EditEndpointPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [endpoint, environments, endpoints] = await Promise.all([
    getEndpoint(id),
    listEnvironments().catch(() => []),
    listEndpoints().catch(() => []),
  ]);
  const otherEndpoints = endpoints.filter((e) => e.id !== id);

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/" />}>Endpoints</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={`/endpoints/${id}/history`} />}>
              {endpoint.name}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Edit</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Edit endpoint
        </h1>
        <p className="text-sm text-muted-foreground">{endpoint.name}</p>
      </div>

      <div className="w-full max-w-4xl">
        <EndpointForm
          endpoint={endpoint}
          environments={environments}
          otherEndpoints={otherEndpoints}
        />
      </div>
    </div>
  );
}

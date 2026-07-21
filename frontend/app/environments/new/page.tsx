import Link from "next/link";
import { EnvironmentForm } from "@/components/EnvironmentForm";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export default function NewEnvironmentPage() {
  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/environments" />}>
              Environments
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Add environment</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Add environment
        </h1>
        <p className="text-sm text-muted-foreground">
          Group reusable variables like base URLs or auth tokens.
        </p>
      </div>

      <div className="w-full max-w-4xl">
        <EnvironmentForm />
      </div>
    </div>
  );
}

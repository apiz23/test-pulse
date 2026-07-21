import { cn } from "@/lib/utils";
import { HttpMethod } from "@/lib/types";

const STYLES: Record<HttpMethod, string> = {
  GET: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  POST: "border-primary/40 bg-primary/10 text-primary",
  PUT: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  DELETE: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
};

export function MethodBadge({ method }: { method: HttpMethod }) {
  return (
    <span
      className={cn(
        "inline-flex w-14 shrink-0 items-center justify-center rounded-md border px-1.5 py-1 font-mono text-[0.7rem] font-semibold tracking-wide",
        STYLES[method],
      )}
    >
      {method}
    </span>
  );
}

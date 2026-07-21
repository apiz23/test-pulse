import { format } from "date-fns";

export function formatRunAt(runAt: string): string {
  return format(new Date(runAt), "M/d/yyyy, h:mm:ss a");
}

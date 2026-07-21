import { motion } from "framer-motion";
import { TestRun } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

function statusTone(statusCode: number | null, success: boolean) {
  if (!success || statusCode === null) {
    return {
      border: "border-destructive/30",
      bg: "bg-destructive/10",
      text: "text-destructive",
      label: "Failed",
    };
  }
  if (statusCode < 300) {
    return {
      border: "border-success/30",
      bg: "bg-success/10",
      text: "text-success",
      label: `${statusCode}`,
    };
  }
  if (statusCode < 500) {
    return {
      border: "border-warning/40",
      bg: "bg-warning/10",
      text: "text-warning",
      label: `${statusCode}`,
    };
  }
  return {
    border: "border-destructive/30",
    bg: "bg-destructive/10",
    text: "text-destructive",
    label: `${statusCode}`,
  };
}

export function TestResultPanel({ result }: { result: TestRun }) {
  const success = result.status_code !== null;
  const tone = statusTone(result.status_code, success);
  const bodyText =
    typeof result.response_body === "string"
      ? result.response_body
      : JSON.stringify(result.response_body, null, 2);

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className={`overflow-hidden rounded-lg border ${tone.border} ${tone.bg}`}
    >
      <div className="flex items-center gap-3 px-3 py-2 font-mono text-xs">
        <span className={`font-semibold ${tone.text}`}>{tone.label}</span>
        <Badge variant={result.passed ? "default" : "destructive"} className="font-sans">
          {result.passed ? "Pass" : "Fail"}
        </Badge>
        <span className="tabular-nums text-muted-foreground">
          {result.response_time_ms} ms
        </span>
      </div>
      <pre className="max-h-64 overflow-auto px-3 pb-3 font-mono text-xs text-foreground/80">
        {bodyText}
      </pre>
    </motion.div>
  );
}

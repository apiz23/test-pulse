export interface TestRun {
  id: string;
  endpoint_id: string;
  status_code: number | null;
  response_time_ms: number;
  response_body: unknown;
  passed: boolean;
  run_at: string;
}

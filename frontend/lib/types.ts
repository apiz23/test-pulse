export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

export interface Endpoint {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers: Record<string, string> | null;
  body: Record<string, unknown> | null;
  expected_status_code: number | null;
  expected_response_field: string | null;
  expected_max_response_time_ms: number | null;
  expected_json_schema: Record<string, unknown> | null;
  schedule_cron: string | null;
  schedule_enabled: boolean;
  environment_id: string | null;
  depends_on_endpoint_id: string | null;
  extract_variable_name: string | null;
  extract_variable_path: string | null;
  alert_webhook_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface EndpointInput {
  name: string;
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  body?: Record<string, unknown>;
  expectedStatusCode?: number;
  expectedResponseField?: string;
  expectedMaxResponseTimeMs?: number | null;
  expectedJsonSchema?: Record<string, unknown> | null;
  scheduleEnabled?: boolean;
  scheduleCron?: string;
  environmentId?: string | null;
  dependsOnEndpointId?: string | null;
  extractVariableName?: string | null;
  extractVariablePath?: string | null;
  alertWebhookUrl?: string | null;
}

export interface Environment {
  id: string;
  name: string;
  variables: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface EnvironmentInput {
  name: string;
  variables?: Record<string, string>;
}

export interface TestRun {
  id: string;
  endpoint_id: string;
  status_code: number | null;
  response_time_ms: number;
  response_body: unknown;
  passed: boolean;
  run_at: string;
}

export interface ListTestRunsParams {
  from?: string;
  to?: string;
  passed?: "true" | "false";
}

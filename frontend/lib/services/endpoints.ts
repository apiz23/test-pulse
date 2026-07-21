import {
  Endpoint,
  EndpointInput,
  ListTestRunsParams,
  TestRun,
} from "../types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Request failed with status ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function listEndpoints(): Promise<Endpoint[]> {
  return request<Endpoint[]>("/endpoints");
}

export function getEndpoint(id: string): Promise<Endpoint> {
  return request<Endpoint>(`/endpoints/${id}`);
}

export function createEndpoint(input: EndpointInput): Promise<Endpoint> {
  return request<Endpoint>("/endpoints", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateEndpoint(
  id: string,
  input: Partial<EndpointInput>,
): Promise<Endpoint> {
  return request<Endpoint>(`/endpoints/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteEndpoint(id: string): Promise<void> {
  return request<void>(`/endpoints/${id}`, { method: "DELETE" });
}

export function runEndpointTest(id: string): Promise<TestRun> {
  return request<TestRun>(`/endpoints/${id}/run`, { method: "POST" });
}

export function listTestRuns(
  id: string,
  params: ListTestRunsParams = {},
): Promise<TestRun[]> {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v) as [string, string][],
  ).toString();
  return request<TestRun[]>(
    `/endpoints/${id}/runs${query ? `?${query}` : ""}`,
  );
}

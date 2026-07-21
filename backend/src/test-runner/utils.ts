import { Endpoint } from '../endpoints/entities/endpoint.entity';

export function getByPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (
      acc &&
      typeof acc === 'object' &&
      key in (acc as Record<string, unknown>)
    ) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function substitute(value: string, vars: Record<string, unknown>): string {
  return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

export function resolveEndpoint(
  endpoint: Endpoint,
  vars: Record<string, unknown>,
): Endpoint {
  if (Object.keys(vars).length === 0) return endpoint;

  return {
    ...endpoint,
    url: substitute(endpoint.url, vars),
    headers: endpoint.headers
      ? Object.fromEntries(
          Object.entries(endpoint.headers).map(([key, value]) => [
            key,
            substitute(value, vars),
          ]),
        )
      : endpoint.headers,
    body: endpoint.body
      ? (JSON.parse(substitute(JSON.stringify(endpoint.body), vars)) as Record<
          string,
          unknown
        >)
      : endpoint.body,
  };
}

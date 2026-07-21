import { Injectable } from '@nestjs/common';
import { Endpoint, TestResult } from '../endpoints/entities/endpoint.entity';

const REQUEST_TIMEOUT_MS = 10_000;

async function parseResponseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

@Injectable()
export class TestRunnerService {
  async run(endpoint: Endpoint): Promise<TestResult> {
    const init: RequestInit = { method: endpoint.method };

    if (endpoint.method !== 'GET' && endpoint.body) {
      init.body = JSON.stringify(endpoint.body);
      init.headers = {
        'Content-Type': 'application/json',
        ...endpoint.headers,
      };
    } else if (endpoint.headers) {
      init.headers = endpoint.headers;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const start = performance.now();

    try {
      const res = await fetch(endpoint.url, {
        ...init,
        signal: controller.signal,
      });
      const responseBody = await parseResponseBody(res);

      return {
        statusCode: res.status,
        responseTimeMs: Math.round(performance.now() - start),
        responseBody,
        success: true,
      };
    } catch (err) {
      return {
        statusCode: null,
        responseTimeMs: Math.round(performance.now() - start),
        responseBody: { error: (err as Error).message },
        success: false,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

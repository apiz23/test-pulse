import { Injectable, Logger } from '@nestjs/common';
import { Endpoint } from '../endpoints/entities/endpoint.entity';
import { TestRun } from './entities/test-run.entity';

const WEBHOOK_TIMEOUT_MS = 5000;

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  async notifyFailure(endpoint: Endpoint, run: TestRun): Promise<void> {
    if (!endpoint.alert_webhook_url) return;

    const payload = {
      endpoint_id: endpoint.id,
      endpoint_name: endpoint.name,
      method: endpoint.method,
      url: endpoint.url,
      status_code: run.status_code,
      response_time_ms: run.response_time_ms,
      passed: run.passed,
      run_at: run.run_at,
      response_body: run.response_body,
    };

    try {
      await fetch(endpoint.alert_webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
      });
    } catch (err) {
      this.logger.warn(
        `Failure webhook for endpoint ${endpoint.id} failed: ${(err as Error).message}`,
      );
    }
  }
}

import { AlertsService } from './alerts.service';
import { Endpoint } from '../endpoints/entities/endpoint.entity';
import { TestRun } from './entities/test-run.entity';

function makeEndpoint(overrides: Partial<Endpoint> = {}): Endpoint {
  return {
    id: 'endpoint-1',
    name: 'Test Endpoint',
    method: 'GET',
    url: 'https://api.example.com',
    headers: null,
    body: null,
    expected_status_code: null,
    expected_response_field: null,
    expected_max_response_time_ms: null,
    expected_json_schema: null,
    schedule_cron: null,
    schedule_enabled: false,
    environment_id: null,
    depends_on_endpoint_id: null,
    extract_variable_name: null,
    extract_variable_path: null,
    alert_webhook_url: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeRun(overrides: Partial<TestRun> = {}): TestRun {
  return {
    id: 'run-1',
    endpoint_id: 'endpoint-1',
    status_code: 500,
    response_time_ms: 120,
    response_body: { error: 'boom' },
    passed: false,
    run_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('AlertsService', () => {
  let service: AlertsService;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    service = new AlertsService();
    fetchMock = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it('does nothing when the endpoint has no webhook url', async () => {
    await service.notifyFailure(
      makeEndpoint({ alert_webhook_url: null }),
      makeRun(),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('POSTs the run payload to the configured webhook url', async () => {
    const endpoint = makeEndpoint({
      alert_webhook_url: 'https://hooks.example.com/x',
    });
    const run = makeRun();

    await service.notifyFailure(endpoint, run);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://hooks.example.com/x');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toMatchObject({
      endpoint_id: 'endpoint-1',
      endpoint_name: 'Test Endpoint',
      status_code: 500,
      passed: false,
    });
  });

  it('swallows webhook failures without throwing', async () => {
    fetchMock.mockRejectedValue(new Error('network down'));
    const endpoint = makeEndpoint({
      alert_webhook_url: 'https://hooks.example.com/x',
    });

    await expect(
      service.notifyFailure(endpoint, makeRun()),
    ).resolves.toBeUndefined();
  });
});

import { Injectable } from '@nestjs/common';
import Ajv from 'ajv';
import { SupabaseService } from '../supabase/supabase.service';
import { Endpoint, TestResult } from '../endpoints/entities/endpoint.entity';
import { TestRun } from './entities/test-run.entity';
import { ListTestRunsDto } from './dto/list-test-runs.dto';
import { getByPath } from './utils';

const TABLE = 'tp_test_runs';
const ajv = new Ajv({ allErrors: false, strict: false });

interface SupabaseResult<T> {
  data: T;
  error: Error | null;
}

function matchesJsonSchema(
  schema: Record<string, unknown>,
  data: unknown,
): boolean {
  try {
    const validate = ajv.compile(schema);
    return Boolean(validate(data));
  } catch {
    return false;
  }
}

function computePassed(endpoint: Endpoint, result: TestResult): boolean {
  if (!result.success) return false;

  let passed: boolean;

  if (!endpoint.expected_status_code && !endpoint.expected_response_field) {
    passed =
      result.statusCode !== null &&
      result.statusCode >= 200 &&
      result.statusCode < 300;
  } else {
    passed = true;

    if (endpoint.expected_status_code != null) {
      passed = passed && result.statusCode === endpoint.expected_status_code;
    }

    if (endpoint.expected_response_field) {
      const [path, expectedValue] = endpoint.expected_response_field
        .split('=')
        .map((part) => part.trim());
      const actual = getByPath(result.responseBody, path);
      passed =
        passed &&
        (expectedValue
          ? String(actual) === expectedValue
          : actual !== undefined);
    }
  }

  if (endpoint.expected_max_response_time_ms != null) {
    passed =
      passed && result.responseTimeMs <= endpoint.expected_max_response_time_ms;
  }

  if (endpoint.expected_json_schema) {
    passed =
      passed &&
      matchesJsonSchema(endpoint.expected_json_schema, result.responseBody);
  }

  return passed;
}

@Injectable()
export class TestRunsService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async record(endpoint: Endpoint, result: TestResult): Promise<TestRun> {
    const passed = computePassed(endpoint, result);

    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .insert({
        endpoint_id: endpoint.id,
        status_code: result.statusCode,
        response_time_ms: result.responseTimeMs,
        response_body: result.responseBody,
        passed,
      })
      .select('*')
      .single()) as SupabaseResult<TestRun>;

    if (error) throw error;
    return data;
  }

  async findAllForEndpoint(
    endpointId: string,
    filters: ListTestRunsDto,
  ): Promise<TestRun[]> {
    const baseQuery = this.supabaseService
      .getClient()
      .from(TABLE)
      .select('*')
      .eq('endpoint_id', endpointId);

    const withFrom = filters.from
      ? baseQuery.gte('run_at', filters.from)
      : baseQuery;
    const withTo = filters.to ? withFrom.lte('run_at', filters.to) : withFrom;
    const withPassed =
      filters.passed !== undefined
        ? withTo.eq('passed', filters.passed === 'true')
        : withTo;

    const { data, error } = (await withPassed.order('run_at', {
      ascending: false,
    })) as SupabaseResult<TestRun[] | null>;

    if (error) throw error;
    return data ?? [];
  }
}

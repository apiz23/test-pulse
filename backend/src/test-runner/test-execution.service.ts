import { BadRequestException, Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { Endpoint } from '../endpoints/entities/endpoint.entity';
import { Environment } from '../environments/entities/environment.entity';
import { TestRun } from './entities/test-run.entity';
import { TestRunnerService } from './test-runner.service';
import { TestRunsService } from './test-runs.service';
import { AlertsService } from './alerts.service';
import { getByPath, resolveEndpoint } from './utils';

const ENDPOINTS_TABLE = 'tp_endpoints';
const ENVIRONMENTS_TABLE = 'tp_environments';
const MAX_CHAIN_DEPTH = 5;

interface SupabaseResult<T> {
  data: T;
  error: Error | null;
}

@Injectable()
export class TestExecutionService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly testRunnerService: TestRunnerService,
    private readonly testRunsService: TestRunsService,
    private readonly alertsService: AlertsService,
  ) {}

  async execute(endpoint: Endpoint): Promise<TestRun> {
    const vars = await this.resolveVariables(
      endpoint,
      new Set([endpoint.id]),
      0,
    );
    const resolved = resolveEndpoint(endpoint, vars);
    const result = await this.testRunnerService.run(resolved);
    const run = await this.testRunsService.record(endpoint, result);

    if (!run.passed) {
      await this.alertsService.notifyFailure(endpoint, run);
    }

    return run;
  }

  private async resolveVariables(
    endpoint: Endpoint,
    visited: Set<string>,
    depth: number,
  ): Promise<Record<string, unknown>> {
    let vars: Record<string, unknown> = {};

    if (endpoint.environment_id) {
      const env = await this.fetchEnvironment(endpoint.environment_id);
      if (env) vars = { ...env.variables };
    }

    if (endpoint.depends_on_endpoint_id) {
      if (depth >= MAX_CHAIN_DEPTH) {
        throw new BadRequestException(
          `Dependency chain too deep (max ${MAX_CHAIN_DEPTH})`,
        );
      }
      if (visited.has(endpoint.depends_on_endpoint_id)) {
        throw new BadRequestException('Circular endpoint dependency detected');
      }

      const dep = await this.fetchEndpoint(endpoint.depends_on_endpoint_id);
      if (dep) {
        visited.add(dep.id);
        const depVars = await this.resolveVariables(dep, visited, depth + 1);
        const resolvedDep = resolveEndpoint(dep, depVars);
        const depResult = await this.testRunnerService.run(resolvedDep);

        if (endpoint.extract_variable_name && endpoint.extract_variable_path) {
          vars[endpoint.extract_variable_name] = getByPath(
            depResult.responseBody,
            endpoint.extract_variable_path,
          );
        }
      }
    }

    return vars;
  }

  private async fetchEndpoint(id: string): Promise<Endpoint | null> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(ENDPOINTS_TABLE)
      .select('*')
      .eq('id', id)
      .maybeSingle()) as SupabaseResult<Endpoint | null>;

    if (error) throw error;
    return data;
  }

  private async fetchEnvironment(id: string): Promise<Environment | null> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(ENVIRONMENTS_TABLE)
      .select('*')
      .eq('id', id)
      .maybeSingle()) as SupabaseResult<Environment | null>;

    if (error) throw error;
    return data;
  }
}

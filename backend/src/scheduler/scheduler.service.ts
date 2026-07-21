import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { SupabaseService } from '../supabase/supabase.service';
import { TestExecutionService } from '../test-runner/test-execution.service';
import { Endpoint } from '../endpoints/entities/endpoint.entity';

const TABLE = 'tp_endpoints';
const JOB_PREFIX = 'endpoint-schedule:';

interface SupabaseResult<T> {
  data: T;
  error: Error | null;
}

@Injectable()
export class SchedulerService implements OnModuleInit {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly supabaseService: SupabaseService,
    private readonly testExecutionService: TestExecutionService,
  ) {}

  async onModuleInit(): Promise<void> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .select('*')
      .eq('schedule_enabled', true)) as SupabaseResult<Endpoint[] | null>;

    if (error) {
      this.logger.error(`Failed to load scheduled endpoints: ${error.message}`);
      return;
    }

    for (const endpoint of data ?? []) {
      if (endpoint.schedule_cron) this.registerJob(endpoint);
    }
  }

  syncJob(endpoint: Endpoint): void {
    this.removeJob(endpoint.id);
    if (endpoint.schedule_enabled && endpoint.schedule_cron) {
      this.registerJob(endpoint);
    }
  }

  removeJob(endpointId: string): void {
    const name = JOB_PREFIX + endpointId;
    if (this.schedulerRegistry.doesExist('cron', name)) {
      this.schedulerRegistry.deleteCronJob(name);
    }
  }

  private registerJob(endpoint: Endpoint): void {
    const name = JOB_PREFIX + endpoint.id;
    const job = new CronJob(endpoint.schedule_cron as string, () => {
      void this.runScheduled(endpoint.id);
    });

    this.schedulerRegistry.addCronJob(name, job);
    job.start();
    this.logger.log(`Scheduled "${endpoint.name}" (${endpoint.schedule_cron})`);
  }

  private async runScheduled(endpointId: string): Promise<void> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .select('*')
      .eq('id', endpointId)
      .maybeSingle()) as SupabaseResult<Endpoint | null>;

    if (error || !data) {
      this.logger.error(
        `Scheduled run skipped, endpoint ${endpointId} missing`,
      );
      return;
    }

    const run = await this.testExecutionService.execute(data);
    this.logger.log(
      `Scheduled run for "${data.name}": ${run.status_code ?? 'failed'}`,
    );
  }
}

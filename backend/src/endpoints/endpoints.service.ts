import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CronJob } from 'cron';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateEndpointDto } from './dto/create-endpoint.dto';
import { UpdateEndpointDto } from './dto/update-endpoint.dto';
import { Endpoint } from './entities/endpoint.entity';

const TABLE = 'tp_endpoints';

interface SupabaseResult<T> {
  data: T;
  error: Error | null;
}

function assertValidCron(expression: string): void {
  try {
    new CronJob(expression, () => {});
  } catch {
    throw new BadRequestException(`Invalid cron expression: ${expression}`);
  }
}

@Injectable()
export class EndpointsService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async findAll(): Promise<Endpoint[]> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: false })) as SupabaseResult<
      Endpoint[] | null
    >;

    if (error) throw error;
    return data ?? [];
  }

  async findOne(id: string): Promise<Endpoint> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .maybeSingle()) as SupabaseResult<Endpoint | null>;

    if (error) throw error;
    if (!data) throw new NotFoundException(`Endpoint ${id} not found`);
    return data;
  }

  async create(dto: CreateEndpointDto): Promise<Endpoint> {
    if (dto.scheduleCron) assertValidCron(dto.scheduleCron);

    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .insert({
        name: dto.name,
        method: dto.method,
        url: dto.url,
        headers: dto.headers ?? null,
        body: dto.body ?? null,
        expected_status_code: dto.expectedStatusCode ?? null,
        expected_response_field: dto.expectedResponseField ?? null,
        expected_max_response_time_ms: dto.expectedMaxResponseTimeMs ?? null,
        expected_json_schema: dto.expectedJsonSchema ?? null,
        schedule_cron: dto.scheduleCron ?? null,
        schedule_enabled: dto.scheduleEnabled ?? false,
        environment_id: dto.environmentId ?? null,
        depends_on_endpoint_id: dto.dependsOnEndpointId ?? null,
        extract_variable_name: dto.extractVariableName ?? null,
        extract_variable_path: dto.extractVariablePath ?? null,
        alert_webhook_url: dto.alertWebhookUrl ?? null,
      })
      .select('*')
      .single()) as SupabaseResult<Endpoint>;

    if (error) throw error;
    return data;
  }

  async update(id: string, dto: UpdateEndpointDto): Promise<Endpoint> {
    await this.findOne(id);

    if (dto.scheduleCron) assertValidCron(dto.scheduleCron);
    if (dto.dependsOnEndpointId === id) {
      throw new BadRequestException('An endpoint cannot depend on itself');
    }

    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .update({
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.method !== undefined && { method: dto.method }),
        ...(dto.url !== undefined && { url: dto.url }),
        ...(dto.headers !== undefined && { headers: dto.headers }),
        ...(dto.body !== undefined && { body: dto.body }),
        ...(dto.expectedStatusCode !== undefined && {
          expected_status_code: dto.expectedStatusCode,
        }),
        ...(dto.expectedResponseField !== undefined && {
          expected_response_field: dto.expectedResponseField,
        }),
        ...(dto.expectedMaxResponseTimeMs !== undefined && {
          expected_max_response_time_ms: dto.expectedMaxResponseTimeMs,
        }),
        ...(dto.expectedJsonSchema !== undefined && {
          expected_json_schema: dto.expectedJsonSchema,
        }),
        ...(dto.scheduleCron !== undefined && {
          schedule_cron: dto.scheduleCron,
        }),
        ...(dto.scheduleEnabled !== undefined && {
          schedule_enabled: dto.scheduleEnabled,
        }),
        ...(dto.environmentId !== undefined && {
          environment_id: dto.environmentId,
        }),
        ...(dto.dependsOnEndpointId !== undefined && {
          depends_on_endpoint_id: dto.dependsOnEndpointId,
        }),
        ...(dto.extractVariableName !== undefined && {
          extract_variable_name: dto.extractVariableName,
        }),
        ...(dto.extractVariablePath !== undefined && {
          extract_variable_path: dto.extractVariablePath,
        }),
        ...(dto.alertWebhookUrl !== undefined && {
          alert_webhook_url: dto.alertWebhookUrl,
        }),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single()) as SupabaseResult<Endpoint>;

    if (error) throw error;
    return data;
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);

    const { error } = await this.supabaseService
      .getClient()
      .from(TABLE)
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}

import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Min,
} from 'class-validator';
import type { HttpMethod } from '../entities/endpoint.entity';

export class CreateEndpointDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsIn(['GET', 'POST', 'PUT', 'DELETE'])
  method: HttpMethod;

  @IsUrl({ require_tld: false })
  url: string;

  @IsOptional()
  @IsObject()
  headers?: Record<string, string>;

  @IsOptional()
  @IsObject()
  body?: Record<string, unknown>;

  @IsOptional()
  @IsInt()
  expectedStatusCode?: number;

  @IsOptional()
  @IsString()
  expectedResponseField?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  expectedMaxResponseTimeMs?: number | null;

  @IsOptional()
  @IsObject()
  expectedJsonSchema?: Record<string, unknown> | null;

  @IsOptional()
  @IsBoolean()
  scheduleEnabled?: boolean;

  @IsOptional()
  @IsString()
  scheduleCron?: string;

  @IsOptional()
  @IsUUID()
  environmentId?: string | null;

  @IsOptional()
  @IsUUID()
  dependsOnEndpointId?: string | null;

  @IsOptional()
  @IsString()
  extractVariableName?: string | null;

  @IsOptional()
  @IsString()
  extractVariablePath?: string | null;

  @IsOptional()
  @IsUrl({ require_tld: false })
  alertWebhookUrl?: string | null;
}

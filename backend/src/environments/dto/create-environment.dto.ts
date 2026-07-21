import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateEnvironmentDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsObject()
  variables?: Record<string, string>;
}

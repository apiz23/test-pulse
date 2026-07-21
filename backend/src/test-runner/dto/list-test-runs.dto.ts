import { IsIn, IsISO8601, IsOptional } from 'class-validator';

export class ListTestRunsDto {
  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  passed?: string;
}

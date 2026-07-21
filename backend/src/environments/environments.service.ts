import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateEnvironmentDto } from './dto/create-environment.dto';
import { UpdateEnvironmentDto } from './dto/update-environment.dto';
import { Environment } from './entities/environment.entity';

const TABLE = 'tp_environments';

interface SupabaseResult<T> {
  data: T;
  error: Error | null;
}

@Injectable()
export class EnvironmentsService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async findAll(): Promise<Environment[]> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: false })) as SupabaseResult<
      Environment[] | null
    >;

    if (error) throw error;
    return data ?? [];
  }

  async findOne(id: string): Promise<Environment> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .maybeSingle()) as SupabaseResult<Environment | null>;

    if (error) throw error;
    if (!data) throw new NotFoundException(`Environment ${id} not found`);
    return data;
  }

  async create(dto: CreateEnvironmentDto): Promise<Environment> {
    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .insert({
        name: dto.name,
        variables: dto.variables ?? {},
      })
      .select('*')
      .single()) as SupabaseResult<Environment>;

    if (error) throw error;
    return data;
  }

  async update(id: string, dto: UpdateEnvironmentDto): Promise<Environment> {
    await this.findOne(id);

    const { data, error } = (await this.supabaseService
      .getClient()
      .from(TABLE)
      .update({
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.variables !== undefined && { variables: dto.variables }),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single()) as SupabaseResult<Environment>;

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

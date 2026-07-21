import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

type UntypedSupabaseClient = SupabaseClient<any, any, any>;

@Injectable()
export class SupabaseService {
  private readonly client: UntypedSupabaseClient;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.getOrThrow<string>('SUPABASE_URL');
    const serviceRoleKey = this.configService.getOrThrow<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false },
    }) as UntypedSupabaseClient;
  }

  getClient(): UntypedSupabaseClient {
    return this.client;
  }
}

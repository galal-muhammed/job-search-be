import { Module } from '@nestjs/common';
import { EmailService } from './services/email.service.js';
import { SupabaseStorageService } from './services/supabase-storage.service.js';

@Module({
  providers: [EmailService, SupabaseStorageService],
  exports: [EmailService, SupabaseStorageService],
})
export class SharedModule {}

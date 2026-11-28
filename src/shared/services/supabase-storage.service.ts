import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';

@Injectable()
export class SupabaseStorageService {
  private readonly logger = new Logger(SupabaseStorageService.name);
  private readonly supabase: SupabaseClient;
  private readonly bucketName: string;

  constructor(private readonly configService: ConfigService) {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseKey = this.configService.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );
    this.bucketName =
      this.configService.get<string>('SUPABASE_BUCKET_NAME') ?? 'resumes';

    if (!supabaseUrl || !supabaseKey) {
      throw new Error(
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured',
      );
    }

    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  async uploadPdf(fileBuffer: Buffer): Promise<{ url: string; path: string }> {
    const path = `resumes/${randomUUID()}.pdf`;

    const { error: uploadError } = await this.supabase.storage
      .from(this.bucketName)
      .upload(path, fileBuffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (uploadError) {
      this.logger.error('Failed to upload PDF to Supabase', uploadError.stack);
      throw new Error(`Supabase upload failed: ${uploadError.message}`);
    }

    const { data: publicUrlData } = this.supabase.storage
      .from(this.bucketName)
      .getPublicUrl(path);

    return {
      url: publicUrlData.publicUrl,
      path,
    };
  }

  async deleteFile(path: string): Promise<void> {
    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .remove([path]);

    if (error) {
      this.logger.error(
        `Failed to delete file ${path} from Supabase`,
        error.stack,
      );
      throw new Error(`Supabase delete failed: ${error.message}`);
    }
  }
}

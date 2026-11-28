import { Module } from '@nestjs/common';
import { CompanyService } from './company.service.js';
import { CompanyController } from './company.controller.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Company, CompanySchema } from './schema/company.schema.js';
import { JwtModule } from '../jwt/jwt.module.js';
import { SharedModule } from '../../shared/shared.module.js';
import { Job, JobSchema } from '../job/schema/job.schema.js';
import {
  Application,
  ApplicationSchema,
} from '../application/schema/application.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Company.name, schema: CompanySchema },
      { name: Job.name, schema: JobSchema },
      { name: Application.name, schema: ApplicationSchema },
    ]),
    JwtModule,
    SharedModule,
  ],
  controllers: [CompanyController],
  providers: [CompanyService],
  exports: [MongooseModule],
})
export class CompanyModule {}

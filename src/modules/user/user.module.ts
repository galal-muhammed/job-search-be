import { Module } from '@nestjs/common';
import { UserService } from './user.service.js';
import { UserController } from './user.controller.js';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schema/user.schema.js';
import { JwtModule } from '../jwt/jwt.module.js';
import { SharedModule } from '../../shared/shared.module.js';
import { Company, CompanySchema } from '../company/schema/company.schema.js';
import { Job, JobSchema } from '../job/schema/job.schema.js';
import {
  Application,
  ApplicationSchema,
} from '../application/schema/application.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: Job.name, schema: JobSchema },
      { name: Application.name, schema: ApplicationSchema },
    ]),
    JwtModule,
    SharedModule,
  ],
  controllers: [UserController],
  providers: [UserService],
  exports: [MongooseModule],
})
export class UserModule {}

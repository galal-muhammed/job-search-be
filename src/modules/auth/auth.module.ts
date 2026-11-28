import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { UserModule } from '../user/user.module.js';
import { JwtModule } from '@/modules/jwt/jwt.module.js';
import { SharedModule } from '../../shared/shared.module.js';
import {
  RefreshToken,
  RefreshTokenSchema,
} from './schema/refresh-token.schema.js';

@Module({
  imports: [
    JwtModule,
    UserModule,
    SharedModule,
    MongooseModule.forFeature([
      { name: RefreshToken.name, schema: RefreshTokenSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}

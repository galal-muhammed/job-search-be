import { IsString, IsNotEmpty, Matches, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  PASSWORD_MESSAGE,
  PASSWORD_REGEX,
} from '../../../common/constants/password.constant.js';

export class UpdatePasswordDto {
  @ApiProperty({ example: 'oldPassword123' })
  @IsString()
  @IsNotEmpty()
  oldPassword: string;

  @ApiProperty({ example: 'NewPass123!', minLength: 8, maxLength: 32 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32, { message: 'Password must be at most 32 characters long' })
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  newPassword: string;
}

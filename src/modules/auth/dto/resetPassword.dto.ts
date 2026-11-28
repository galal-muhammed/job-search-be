import { IsEmail, IsNotEmpty, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  PASSWORD_MESSAGE,
  PASSWORD_REGEX,
} from '../../../common/constants/password.constant.js';

export class ResetPassDto {
  @ApiProperty({ example: 'john.doe@example.com' })
  @IsEmail({allow_display_name: true},{message: "Please enter a valid email address"})
  email: string;

  @ApiProperty({ example: 'NewPass123!', minLength: 8,maxLength:32 })
  @IsNotEmpty({message: "Password is required"})
  @IsString({message: "Password must be a string"})
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  password: string;
}

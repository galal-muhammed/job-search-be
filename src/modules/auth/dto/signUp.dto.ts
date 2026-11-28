import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsOptional,
  IsDateString,
  IsEnum,
  Matches,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../../user/enum/role.enum.js';
import {
  PASSWORD_MESSAGE,
  PASSWORD_REGEX,
} from '../../../common/constants/password.constant.js';

export class SignUpDto {
  @ApiProperty({ example: 'John' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'NewPass123!', minLength: 8, maxLength: 32 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32, { message: 'Password must be at most 32 characters long' })
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  password: string;

  @ApiPropertyOptional({ example: 'recovery@example.com' })
  @IsEmail()
  @IsOptional()
  recoveryEmail?: string;

  @ApiProperty({ example: '1990-01-01' })
  @IsDateString()
  @IsNotEmpty()
  DOB: string;

  @ApiProperty({ example: '+1234567890' })
  @IsString()
  @IsNotEmpty()
  mobileNumber: string;

  @ApiPropertyOptional({ enum: Role, example: Role.User })
  @IsEnum(Role)
  @IsOptional()
  role?: Role;
}

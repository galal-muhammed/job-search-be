import { IsEmail, IsNotEmpty, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResetPassDto {
  @ApiProperty({ example: 'john.doe@example.com' })
  @IsEmail({allow_display_name: true},{message: "Please enter a valid email address"})
  email: string;

  @ApiProperty({ example: 'NewPass123!', minLength: 8 })
  @IsNotEmpty({message: "Password is required"})
  @IsString({message: "Password must be a string"})
  @Matches(/^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/, {
    message: 'Password must be at least 8 characters long, include at least one uppercase letter, and one symbol',
  })
  password: string;
}

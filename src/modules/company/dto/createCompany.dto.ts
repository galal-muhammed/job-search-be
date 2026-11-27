import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsEnum,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CompanySize } from '../enum/companySize.enum.js';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Acme Inc.' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiProperty({ example: 'A leading technology company...' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'Technology' })
  @IsString()
  @IsNotEmpty()
  industry: string;

  @ApiProperty({ example: '123 Main St, City' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ enum: CompanySize, example: CompanySize.Medium })
  @IsEnum(CompanySize)
  @IsNotEmpty()
  numberOfEmployees: CompanySize;

  @ApiProperty({ example: 'hr@acme.com' })
  @IsEmail()
  @IsNotEmpty()
  companyEmail: string;
}

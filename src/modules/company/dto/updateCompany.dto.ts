import {
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CompanySize } from '../enum/companySize.enum.js';

export class UpdateCompanyDto {
  @ApiPropertyOptional({ example: 'Acme Inc.' })
  @IsString()
  @IsOptional()
  companyName?: string;

  @ApiPropertyOptional({ example: 'A leading technology company...' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'Technology' })
  @IsString()
  @IsOptional()
  industry?: string;

  @ApiPropertyOptional({ example: '123 Main St, City' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ enum: CompanySize, example: CompanySize.Medium })
  @IsEnum(CompanySize)
  @IsOptional()
  numberOfEmployees?: CompanySize;

  @ApiPropertyOptional({ example: 'hr@acme.com' })
  @IsEmail()
  @IsOptional()
  companyEmail?: string;
}

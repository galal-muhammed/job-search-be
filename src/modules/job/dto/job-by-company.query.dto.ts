import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class JobByCompanyQueryDto {
  @ApiProperty({
    example: 'Acme',
    description: 'Company name to search jobs by',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  companyName: string;
}

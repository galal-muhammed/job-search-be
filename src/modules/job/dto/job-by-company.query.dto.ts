import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

export class JobByCompanyQueryDto extends PaginationDto {
  @ApiProperty({
    example: 'Acme',
    description: 'Company name to search jobs by',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  companyName: string;
}

import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

export class SearchCompanyQueryDto extends PaginationDto {
  @ApiProperty({ example: 'Acme', description: 'Company name to search for' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}

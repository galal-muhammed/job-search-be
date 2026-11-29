import { IntersectionType } from '@nestjs/swagger';
import { FilterJobsDto } from './filterJobs.dto.js';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

export class FilterJobsQueryDto extends IntersectionType(
  FilterJobsDto,
  PaginationDto,
) {}

import { IntersectionType } from '@nestjs/mapped-types';
import { FilterJobsDto } from './filterJobs.dto.js';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

export class FilterJobsQueryDto extends IntersectionType(
  FilterJobsDto,
  PaginationDto,
) {}

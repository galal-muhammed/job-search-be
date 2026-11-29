import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JobService } from './job.service.js';
import { CreateJobDto } from './dto/createJob.dto.js';
import { UpdateJobDto } from './dto/updateJob.dto.js';
import { FilterJobsDto } from './dto/filterJobs.dto.js';
import { JobByCompanyQueryDto } from './dto/job-by-company.query.dto.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwtAuth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ResponseMessage } from '../../common/decorators/responseMessage.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { Role } from '../user/enum/role.enum.js';

@ApiTags('Job')
@ApiBearerAuth()
@Controller('job')
export class JobController {
  constructor(private readonly jobService: JobService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Create a new job (Company HR only)' })
  @ApiResponse({ status: 201, description: 'Job created successfully' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - requires Company_HR role',
  })
  @ResponseMessage('Job created successfully')
  create(@CurrentUser('sub') userId: string, @Body() dto: CreateJobDto) {
    return this.jobService.create(userId, dto);
  }

  @Get('filter')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.User, Role.Company_HR])
  @ApiOperation({
    summary: 'Filter jobs by location, time, seniority, title, or skills',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Filtered jobs retrieved successfully',
  })
  @ResponseMessage('Filtered jobs retrieved successfully')
  filter(@Query() filters: FilterJobsDto, @Query() pagination: PaginationDto) {
    return this.jobService.filter(filters, pagination);
  }

  @Get('by-company')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.User, Role.Company_HR])
  @ApiOperation({ summary: 'Get jobs by company name' })
  @ApiQuery({ name: 'companyName', required: true, example: 'Acme' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Company jobs retrieved successfully',
  })
  @ResponseMessage('Company jobs retrieved successfully')
  findByCompany(
    @Query() query: JobByCompanyQueryDto,
    @Query() pagination: PaginationDto,
  ) {
    return this.jobService.findByCompanyName(query.companyName, pagination);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.User, Role.Company_HR])
  @ApiOperation({ summary: 'Get all jobs with company info' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Jobs retrieved successfully' })
  @ResponseMessage('Jobs retrieved successfully')
  findAll(@Query() pagination: PaginationDto) {
    return this.jobService.findAllWithCompany(pagination);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Update a job' })
  @ApiParam({
    name: 'id',
    description: 'Job ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({ status: 200, description: 'Job updated successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - not the job owner' })
  @ResponseMessage('Job updated successfully')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobService.update(id, userId, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Delete a job' })
  @ApiParam({
    name: 'id',
    description: 'Job ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({ status: 200, description: 'Job deleted successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - not the job owner' })
  @ResponseMessage('Job deleted successfully')
  remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.jobService.remove(id, userId);
  }
}

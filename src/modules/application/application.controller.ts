import {
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { FileInterceptor } from '@nestjs/platform-express';

import { ApplicationService } from './application.service.js';
import { CreateApplicationDto } from './dto/create-application.dto.js';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto.js';

import { JwtAuthGuard } from '../../common/guards/jwtAuth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ResponseMessage } from '../../common/decorators/responseMessage.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';

import { Role } from '../user/enum/role.enum.js';

@ApiTags('Applications')
@ApiBearerAuth()
@Controller('application')
export class ApplicationController {
  constructor(private readonly applicationService: ApplicationService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.User])
  @UseInterceptors(
    FileInterceptor('resume', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Apply to a job with a PDF resume' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Job application data and PDF resume',
    schema: {
      type: 'object',
      properties: {
        jobId: {
          type: 'string',
          example: '507f1f77bcf86cd799439011',
        },
        userTechSkills: {
          type: 'array',
          items: { type: 'string' },
          example: ['Node.js', 'TypeScript'],
        },
        userSoftSkills: {
          type: 'array',
          items: { type: 'string' },
          example: ['Communication', 'Teamwork'],
        },
        resume: {
          type: 'string',
          format: 'binary',
          description: 'PDF resume file (max 5MB)',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Application submitted successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid input or file' })
  @ApiResponse({ status: 409, description: 'Already applied to this job' })
  @ResponseMessage('Application submitted successfully')
  create(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateApplicationDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: 'application/pdf' }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.applicationService.create(
      userId,
      dto.jobId,
      dto.userTechSkills,
      dto.userSoftSkills,
      file,
    );
  }

  @Get('my-applications')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.User])
  @ApiOperation({ summary: 'Get current user applications' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Applications retrieved successfully',
  })
  @ResponseMessage('Applications retrieved successfully')
  findMyApplications(
    @CurrentUser('sub') userId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.applicationService.findMyApplications(userId, pagination);
  }

  @Get('job/:jobId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({
    summary: 'Get applications for a specific job (Company HR only)',
  })
  @ApiParam({
    name: 'jobId',
    description: 'Job ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Job applications retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - not the company HR' })
  @ResponseMessage('Job applications retrieved successfully')
  findByJob(
    @Param('jobId', ParseObjectIdPipe) jobId: string,
    @CurrentUser('sub') hrId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.applicationService.findByJob(jobId, hrId, pagination);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.User, Role.Company_HR])
  @ApiOperation({ summary: 'Get a single application by ID' })
  @ApiParam({
    name: 'id',
    description: 'Application ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'Application retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Application not found' })
  @ResponseMessage('Application retrieved successfully')
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.applicationService.findOne(id, userId);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Update application status (Company HR only)' })
  @ApiParam({
    name: 'id',
    description: 'Application ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'Application status updated successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - not the company HR' })
  @ResponseMessage('Application status updated successfully')
  updateStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser('sub') hrId: string,
    @Body() dto: UpdateApplicationStatusDto,
  ) {
    return this.applicationService.updateStatus(id, hrId, dto.status);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.User])
  @ApiOperation({ summary: 'Withdraw/delete an application' })
  @ApiParam({
    name: 'id',
    description: 'Application ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'Application withdrawn successfully',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - not the application owner',
  })
  @ResponseMessage('Application withdrawn successfully')
  remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.applicationService.remove(id, userId);
  }
}

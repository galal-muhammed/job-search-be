import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { JobLocation } from '../enum/jobLocation.enum.js';
import { WorkingTime } from '../enum/workingTime.enum.js';
import { SeniorityLevel } from '../enum/seniorityLevel.enum.js';

export class FilterJobsDto {
  @ApiPropertyOptional({ enum: WorkingTime, example: WorkingTime.FullTime })
  @IsEnum(WorkingTime)
  @IsOptional()
  workingTime?: WorkingTime;

  @ApiPropertyOptional({ enum: JobLocation, example: JobLocation.Hybrid })
  @IsEnum(JobLocation)
  @IsOptional()
  jobLocation?: JobLocation;

  @ApiPropertyOptional({ enum: SeniorityLevel, example: SeniorityLevel.Senior })
  @IsEnum(SeniorityLevel)
  @IsOptional()
  seniorityLevel?: SeniorityLevel;

  @ApiPropertyOptional({ example: 'Backend Engineer' })
  @IsString()
  @IsOptional()
  jobTitle?: string;

  @ApiPropertyOptional({ example: 'Node.js,TypeScript' })
  @IsString()
  @IsOptional()
  technicalSkills?: string;
}

import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  ArrayMinSize,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { JobLocation } from '../enum/jobLocation.enum.js';
import { WorkingTime } from '../enum/workingTime.enum.js';
import { SeniorityLevel } from '../enum/seniorityLevel.enum.js';

export class UpdateJobDto {
  @ApiPropertyOptional({ example: 'Senior Backend Engineer' })
  @IsString()
  @IsOptional()
  jobTitle?: string;

  @ApiPropertyOptional({ enum: JobLocation, example: JobLocation.Hybrid })
  @IsEnum(JobLocation)
  @IsOptional()
  jobLocation?: JobLocation;

  @ApiPropertyOptional({ enum: WorkingTime, example: WorkingTime.FullTime })
  @IsEnum(WorkingTime)
  @IsOptional()
  workingTime?: WorkingTime;

  @ApiPropertyOptional({ enum: SeniorityLevel, example: SeniorityLevel.Senior })
  @IsEnum(SeniorityLevel)
  @IsOptional()
  seniorityLevel?: SeniorityLevel;

  @ApiPropertyOptional({
    example: 'We are looking for a skilled backend engineer...',
  })
  @IsString()
  @IsOptional()
  jobDescription?: string;

  @ApiPropertyOptional({
    example: ['Node.js', 'TypeScript', 'MongoDB'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  @IsOptional()
  technicalSkills?: string[];

  @ApiPropertyOptional({
    example: ['Communication', 'Teamwork'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  softSkills?: string[];
}

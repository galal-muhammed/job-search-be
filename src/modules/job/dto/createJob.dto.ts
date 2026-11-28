import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsArray,
  IsMongoId,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { JobLocation } from '../enum/jobLocation.enum.js';
import { WorkingTime } from '../enum/workingTime.enum.js';
import { SeniorityLevel } from '../enum/seniorityLevel.enum.js';

export class CreateJobDto {
  @ApiProperty({ example: 'Senior Backend Engineer' })
  @IsString()
  @IsNotEmpty()
  jobTitle: string;

  @ApiProperty({ enum: JobLocation, example: JobLocation.Hybrid })
  @IsEnum(JobLocation)
  @IsNotEmpty()
  jobLocation: JobLocation;

  @ApiProperty({ enum: WorkingTime, example: WorkingTime.FullTime })
  @IsEnum(WorkingTime)
  @IsNotEmpty()
  workingTime: WorkingTime;

  @ApiProperty({ enum: SeniorityLevel, example: SeniorityLevel.Senior })
  @IsEnum(SeniorityLevel)
  @IsNotEmpty()
  seniorityLevel: SeniorityLevel;

  @ApiProperty({ example: 'We are looking for a skilled backend engineer...' })
  @IsString()
  @IsNotEmpty()
  jobDescription: string;

  @ApiProperty({
    example: ['Node.js', 'TypeScript', 'MongoDB'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  technicalSkills: string[];

  @ApiProperty({ example: ['Communication', 'Teamwork'], type: [String] })
  @IsArray()
  @IsString({ each: true })
  softSkills: string[];

  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  @IsNotEmpty()
  companyId: string;
}

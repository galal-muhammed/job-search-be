import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ApplicationStatus } from '../enum/applicationStatus.enum.js';

export class UpdateApplicationStatusDto {
  @ApiProperty({ enum: ApplicationStatus, example: ApplicationStatus.Accepted })
  @IsEnum(ApplicationStatus)
  status: ApplicationStatus;
}

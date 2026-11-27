import { Transform } from 'class-transformer';
import { IsArray, IsMongoId, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

// multipart/form-data sends a single value as a string and repeated
// fields as an array, so normalize both (and a missing field) to string[].
const toArray = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') return [];
  return Array.isArray(value) ? value : [value];
};

export class CreateApplicationDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  jobId: string;

  @ApiProperty({ example: ['Node.js', 'TypeScript'], type: [String] })
  @Transform(toArray)
  @IsArray()
  @IsString({ each: true })
  userTechSkills: string[];

  @ApiProperty({ example: ['Communication'], type: [String] })
  @Transform(toArray)
  @IsArray()
  @IsString({ each: true })
  userSoftSkills: string[];
}

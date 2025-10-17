import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength, IsDateString, IsOptional } from 'class-validator';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'ISO 8601 format: yyyy-MM-ddTHH:mm:ss'
  })
  @IsDateString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({
    description: 'ISO 8601 format: yyyy-MM-ddTHH:mm:ss'
  })
  @IsDateString()
  @IsNotEmpty()
  endTime: string;
}
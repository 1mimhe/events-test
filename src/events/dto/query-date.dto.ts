import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty } from 'class-validator';

export class QueryDateDto {
  @ApiProperty({
    description: 'Format: yyyy-MM-dd'
  })
  @IsDateString()
  @IsNotEmpty()
  date: string;
}
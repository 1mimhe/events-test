import { IsDateString, IsNotEmpty } from 'class-validator';

export class DeleteEventDto {
  @IsDateString()
  @IsNotEmpty()
  startTime: string;
}
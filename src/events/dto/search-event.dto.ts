import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class SearchEventDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  keyword: string;
}
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { IsTimeZone } from '../../common/validators/is-time-zone.validator.js';

export class UpdateMeDto {
  @ApiPropertyOptional({ example: 'Kamila' })
  @IsOptional()
  @IsString()
  @Length(1, 50)
  name?: string;

  @ApiPropertyOptional({ example: 2000 })
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear())
  birth_year?: number;

  @ApiPropertyOptional({ example: 480, minimum: 180, maximum: 720 })
  @IsOptional()
  @IsInt()
  @Min(180)
  @Max(720)
  sleep_goal_minutes?: number;

  @ApiPropertyOptional({ example: 1380, minimum: 0, maximum: 1439 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1439)
  bedtime_minutes?: number;

  @ApiPropertyOptional({ example: 420, minimum: 0, maximum: 1439 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1439)
  wake_minutes?: number;

  @ApiPropertyOptional({ example: 'Asia/Almaty' })
  @IsOptional()
  @IsTimeZone()
  timezone?: string;

  @ApiPropertyOptional({
    description: 'Set to true when onboarding is finished',
  })
  @IsOptional()
  @IsBoolean()
  onboarded?: boolean;
}

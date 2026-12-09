import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, Matches } from 'class-validator';
import { SleepSessionDto } from '../../sleep/dto/sleep-session.dto.js';

export const SKY_RANGES = ['week', 'month'] as const;
export type SkyRange = (typeof SKY_RANGES)[number];

export class SkyQueryDto {
  @ApiPropertyOptional({ enum: SKY_RANGES, default: 'week' })
  @IsOptional()
  @IsIn(SKY_RANGES)
  range?: SkyRange;

  @ApiPropertyOptional({
    example: '2026-10-25',
    description: 'Any day inside the wanted week/month. Defaults to today.',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date?: string;
}

export class SkyStatsDto {
  @ApiProperty({ example: 7 })
  nights: number;

  @ApiProperty({ example: 4 })
  bright: number;

  @ApiProperty({ example: 3500 })
  coins_earned: number;
}

export class SkyResponseDto {
  @ApiProperty({ enum: SKY_RANGES })
  range: SkyRange;

  @ApiProperty({ type: String, format: 'date', example: '2026-10-19' })
  range_start: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-10-25' })
  range_end: string;

  @ApiProperty({ type: [SleepSessionDto] })
  nights: SleepSessionDto[];

  @ApiProperty({ type: SkyStatsDto })
  stats: SkyStatsDto;
}

export class SkyNightDetailDto extends SleepSessionDto {
  @ApiProperty({
    example: 480,
    description: 'Sleep goal at the time of viewing',
  })
  goal_minutes: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'A calm moon for steady nights.',
  })
  sky_item_description: string | null;
}

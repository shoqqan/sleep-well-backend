import { ApiProperty } from '@nestjs/swagger';
import { SleepStage } from '../../generated/prisma/enums.js';
import { SkyItemSummaryDto } from '../../common/presenters/sky-item.presenter.js';

export class SleepSessionDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, format: 'date-time' })
  started_at: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  ended_at: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 475 })
  duration_minutes: number | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    example: '2026-10-25',
  })
  night_date: string | null;

  @ApiProperty({ enum: SleepStage, enumName: 'SleepStage', nullable: true })
  stage: SleepStage | null;

  @ApiProperty({ example: 500 })
  coins_earned: number;

  @ApiProperty({ type: SkyItemSummaryDto, nullable: true })
  sky_item: SkyItemSummaryDto | null;
}

export class CurrentSleepDto {
  @ApiProperty({ type: SleepSessionDto, nullable: true })
  session: SleepSessionDto | null;
}

export class RewardDto {
  @ApiProperty({ enum: SleepStage, enumName: 'SleepStage' })
  stage: SleepStage;

  @ApiProperty({ example: 500 })
  coins: number;
}

export class StreakDto {
  @ApiProperty({ example: 4 })
  current: number;

  @ApiProperty({ example: 12 })
  best: number;

  @ApiProperty({ description: 'This night extended the streak' })
  extended: boolean;
}

export class FinishSleepResponseDto {
  @ApiProperty({ type: SleepSessionDto })
  session: SleepSessionDto;

  @ApiProperty({ type: RewardDto })
  reward: RewardDto;

  @ApiProperty({ type: StreakDto })
  streak: StreakDto;

  @ApiProperty({ example: 4700, description: 'Coin balance after the reward' })
  coins: number;
}

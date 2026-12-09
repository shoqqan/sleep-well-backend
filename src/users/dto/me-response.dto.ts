import { ApiProperty } from '@nestjs/swagger';
import { SkyItemSummaryDto } from '../../common/presenters/sky-item.presenter.js';

export class MeResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'kamila@example.com' })
  email: string;

  @ApiProperty({ example: 'Kamila' })
  name: string;

  @ApiProperty({ type: Number, nullable: true, example: 2000 })
  birth_year: number | null;

  @ApiProperty({ example: 480, description: 'Sleep goal in minutes' })
  sleep_goal_minutes: number;

  @ApiProperty({
    example: 1380,
    description: 'Bedtime, minutes from local midnight',
  })
  bedtime_minutes: number;

  @ApiProperty({
    example: 420,
    description: 'Wake-up, minutes from local midnight',
  })
  wake_minutes: number;

  @ApiProperty({ example: 'Asia/Almaty' })
  timezone: string;

  @ApiProperty({ example: 4200 })
  coins: number;

  @ApiProperty({ example: 3 })
  current_streak: number;

  @ApiProperty({ example: 12 })
  best_streak: number;

  @ApiProperty({ example: 3720 })
  total_sleep_minutes: number;

  @ApiProperty({ type: SkyItemSummaryDto, nullable: true })
  active_sky_item: SkyItemSummaryDto | null;

  @ApiProperty({ example: true })
  onboarded: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  created_at: string;
}

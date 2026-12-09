import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiProperty, ApiTags } from '@nestjs/swagger';
import { SleepStage } from '../generated/prisma/enums.js';
import { Public } from '../common/decorators/public.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';

export class CommunityStatsDto {
  @ApiProperty({ example: 222293, description: 'Hours slept by all users' })
  total_sleep_hours: number;

  @ApiProperty({ example: 1520, description: 'Registered users' })
  dreamers: number;
}

@ApiTags('community')
@Public()
@Controller('community')
export class CommunityController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('stats')
  @ApiOkResponse({ type: CommunityStatsDto })
  async stats(): Promise<CommunityStatsDto> {
    const [sleep, dreamers] = await Promise.all([
      this.prisma.sleepSession.aggregate({
        where: { stage: { in: [SleepStage.BRIGHT, SleepStage.DIM] } },
        _sum: { durationMinutes: true },
      }),
      this.prisma.user.count(),
    ]);
    return {
      total_sleep_hours: Math.floor((sleep._sum.durationMinutes ?? 0) / 60),
      dreamers,
    };
  }
}

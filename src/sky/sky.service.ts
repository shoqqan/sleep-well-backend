import { Injectable, NotFoundException } from '@nestjs/common';
import { SleepStage } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  addDays,
  formatDate,
  nightDateFor,
  parseDate,
} from '../common/time/local-time.js';
import { SleepSessionPresenter } from '../sleep/sleep-session.presenter.js';
import {
  SkyNightDetailDto,
  SkyQueryDto,
  SkyRange,
  SkyResponseDto,
} from './dto/sky.dto.js';

const COUNTED_STAGES = [SleepStage.BRIGHT, SleepStage.DIM];

/** First and last day (inclusive) of the week (Mon–Sun) or month containing `day`. */
export function rangeBounds(
  range: SkyRange,
  day: Date,
): { start: Date; end: Date } {
  switch (range) {
    case 'week': {
      const mondayOffset = (day.getUTCDay() + 6) % 7;
      const start = addDays(day, -mondayOffset);
      return { start, end: addDays(start, 6) };
    }
    case 'month': {
      const start = new Date(
        Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1),
      );
      const end = new Date(
        Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0),
      );
      return { start, end };
    }
  }
}

@Injectable()
export class SkyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presenter: SleepSessionPresenter,
  ) {}

  async list(userId: string, query: SkyQueryDto): Promise<SkyResponseDto> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { timezone: true },
    });
    const range = query.range ?? 'week';
    const day = query.date
      ? parseDate(query.date)
      : nightDateFor(new Date(), user.timezone);
    const { start, end } = rangeBounds(range, day);

    // One night = the first counted sleep of that date.
    const sessions = await this.prisma.sleepSession.findMany({
      where: {
        userId,
        stage: { in: COUNTED_STAGES },
        nightDate: { gte: start, lte: end },
      },
      orderBy: [{ nightDate: 'asc' }, { startedAt: 'asc' }],
      distinct: ['nightDate'],
      include: { skyItem: true },
    });

    return {
      range,
      range_start: formatDate(start),
      range_end: formatDate(end),
      nights: sessions.map((s) => this.presenter.present(s)),
      stats: {
        nights: sessions.length,
        bright: sessions.filter((s) => s.stage === SleepStage.BRIGHT).length,
        coins_earned: sessions.reduce((sum, s) => sum + s.coinsEarned, 0),
      },
    };
  }

  async night(userId: string, sessionId: string): Promise<SkyNightDetailDto> {
    const session = await this.prisma.sleepSession.findFirst({
      where: { id: sessionId, userId, stage: { in: COUNTED_STAGES } },
      include: { skyItem: true, user: { select: { sleepGoalMinutes: true } } },
    });
    if (!session) throw new NotFoundException('Night not found');

    return {
      ...this.presenter.present(session),
      goal_minutes: session.user.sleepGoalMinutes,
      sky_item_description: session.skyItem?.description ?? null,
    };
  }
}

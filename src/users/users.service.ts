import { Injectable, NotFoundException } from '@nestjs/common';
import { SleepStage } from '../generated/prisma/enums.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SkyItemPresenter } from '../common/presenters/sky-item.presenter.js';
import { nightDateFor } from '../common/time/local-time.js';
import { effectiveStreak } from '../sleep/sleep-rules.js';
import { MeResponseDto } from './dto/me-response.dto.js';
import { UpdateMeDto } from './dto/update-me.dto.js';

const userWithActiveItem = {
  include: { activeSkyItem: true },
} satisfies Prisma.UserDefaultArgs;

type UserWithActiveItem = Prisma.UserGetPayload<typeof userWithActiveItem>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly skyItems: SkyItemPresenter,
  ) {}

  async getMe(userId: string): Promise<MeResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      ...userWithActiveItem,
    });
    if (!user) throw new NotFoundException('User not found');
    return this.present(user);
  }

  async updateMe(userId: string, dto: UpdateMeDto): Promise<MeResponseDto> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name,
        birthYear: dto.birth_year,
        sleepGoalMinutes: dto.sleep_goal_minutes,
        bedtimeMinutes: dto.bedtime_minutes,
        wakeMinutes: dto.wake_minutes,
        timezone: dto.timezone,
        onboardedAt:
          dto.onboarded === undefined
            ? undefined
            : dto.onboarded
              ? new Date()
              : null,
      },
      ...userWithActiveItem,
    });
    return this.present(user);
  }

  async present(user: UserWithActiveItem): Promise<MeResponseDto> {
    const total = await this.prisma.sleepSession.aggregate({
      where: {
        userId: user.id,
        stage: { in: [SleepStage.BRIGHT, SleepStage.DIM] },
      },
      _sum: { durationMinutes: true },
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      birth_year: user.birthYear,
      sleep_goal_minutes: user.sleepGoalMinutes,
      bedtime_minutes: user.bedtimeMinutes,
      wake_minutes: user.wakeMinutes,
      timezone: user.timezone,
      coins: user.coins,
      current_streak: effectiveStreak(
        user.currentStreak,
        user.lastStreakNight,
        nightDateFor(new Date(), user.timezone),
      ),
      best_streak: user.bestStreak,
      total_sleep_minutes: total._sum.durationMinutes ?? 0,
      active_sky_item: user.activeSkyItem
        ? this.skyItems.summary(user.activeSkyItem)
        : null,
      onboarded: user.onboardedAt !== null,
      created_at: user.createdAt.toISOString(),
    };
  }
}

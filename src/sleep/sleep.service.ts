import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SleepStage } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { localMinutesOfDay, nightDateFor } from '../common/time/local-time.js';
import {
  CurrentSleepDto,
  FinishSleepResponseDto,
  SleepSessionDto,
} from './dto/sleep-session.dto.js';
import { calculateReward, nextStreak } from './sleep-rules.js';
import { SleepSessionPresenter } from './sleep-session.presenter.js';

const MS_PER_MINUTE = 60_000;

@Injectable()
export class SleepService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presenter: SleepSessionPresenter,
  ) {}

  async current(userId: string): Promise<CurrentSleepDto> {
    const session = await this.prisma.sleepSession.findFirst({
      where: { userId, endedAt: null },
      include: { skyItem: true },
    });
    return { session: session ? this.presenter.present(session) : null };
  }

  async start(userId: string): Promise<SleepSessionDto> {
    const active = await this.prisma.sleepSession.findFirst({
      where: { userId, endedAt: null },
      select: { id: true },
    });
    if (active)
      throw new ConflictException('A sleep session is already running');

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { activeSkyItemId: true },
    });
    const session = await this.prisma.sleepSession.create({
      data: {
        userId,
        startedAt: new Date(),
        skyItemId: user.activeSkyItemId,
      },
      include: { skyItem: true },
    });
    return this.presenter.present(session);
  }

  async finish(
    userId: string,
    sessionId: string,
  ): Promise<FinishSleepResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      const session = await tx.sleepSession.findFirst({
        where: { id: sessionId, userId },
      });
      if (!session) throw new NotFoundException('Sleep session not found');
      if (session.endedAt)
        throw new ConflictException('Sleep session already finished');

      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      const endedAt = new Date();
      const night = nightDateFor(session.startedAt, user.timezone);

      const reward = calculateReward({
        durationMinutes: Math.floor(
          (endedAt.getTime() - session.startedAt.getTime()) / MS_PER_MINUTE,
        ),
        goalMinutes: user.sleepGoalMinutes,
        scheduledWakeMinutes: user.wakeMinutes,
        actualWakeMinutes: localMinutesOfDay(endedAt, user.timezone),
      });

      // Only the first counted sleep of a night pays out and moves the streak.
      const nightAlreadyRewarded =
        reward.stage !== SleepStage.TOO_EARLY &&
        (await tx.sleepSession.count({
          where: {
            userId,
            nightDate: night,
            stage: { in: [SleepStage.BRIGHT, SleepStage.DIM] },
          },
        })) > 0;

      const coins = nightAlreadyRewarded ? 0 : reward.coins;
      const streak = nightAlreadyRewarded
        ? {
            current: user.currentStreak,
            best: user.bestStreak,
            lastNight: user.lastStreakNight,
            extended: false,
          }
        : nextStreak(
            {
              current: user.currentStreak,
              best: user.bestStreak,
              lastNight: user.lastStreakNight,
            },
            reward.stage,
            night,
          );

      const updatedSession = await tx.sleepSession.update({
        where: { id: session.id },
        data: {
          endedAt,
          durationMinutes: reward.countedMinutes,
          nightDate: night,
          stage: reward.stage,
          coinsEarned: coins,
        },
        include: { skyItem: true },
      });

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          coins: { increment: coins },
          currentStreak: streak.current,
          bestStreak: streak.best,
          lastStreakNight: streak.lastNight,
        },
        select: { coins: true },
      });

      return {
        session: this.presenter.present(updatedSession),
        reward: { stage: reward.stage, coins },
        streak: {
          current: streak.current,
          best: streak.best,
          extended: streak.extended,
        },
        coins: updatedUser.coins,
      };
    });
  }
}

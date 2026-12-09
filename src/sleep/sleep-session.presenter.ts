import { Injectable } from '@nestjs/common';
import type { SkyItem, SleepSession } from '../generated/prisma/client.js';
import { SkyItemPresenter } from '../common/presenters/sky-item.presenter.js';
import { formatDate } from '../common/time/local-time.js';
import { SleepSessionDto } from './dto/sleep-session.dto.js';

export type SessionWithItem = SleepSession & { skyItem: SkyItem | null };

@Injectable()
export class SleepSessionPresenter {
  constructor(private readonly skyItems: SkyItemPresenter) {}

  present(session: SessionWithItem): SleepSessionDto {
    return {
      id: session.id,
      started_at: session.startedAt.toISOString(),
      ended_at: session.endedAt?.toISOString() ?? null,
      duration_minutes: session.durationMinutes,
      night_date: session.nightDate ? formatDate(session.nightDate) : null,
      stage: session.stage,
      coins_earned: session.coinsEarned,
      sky_item: session.skyItem ? this.skyItems.summary(session.skyItem) : null,
    };
  }
}

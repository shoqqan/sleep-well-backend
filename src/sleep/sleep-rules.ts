import { SleepStage } from '../generated/prisma/enums.js';
import { addDays, isSameDate } from '../common/time/local-time.js';

/** Pure business rules for rewards and streaks. No I/O, fully unit-tested. */

export const MIN_SLEEP_MINUTES = 3 * 60;
export const MAX_COUNTED_MINUTES = 16 * 60;
export const LATE_WAKE_TOLERANCE_MINUTES = 60;
export const BRIGHT_REWARD = 500;
export const DIM_MAX_REWARD = 350;

const MINUTES_PER_DAY = 24 * 60;

export interface RewardInput {
  durationMinutes: number;
  goalMinutes: number;
  /** Scheduled wake-up, minutes from local midnight. */
  scheduledWakeMinutes: number;
  /** Actual wake-up, minutes from local midnight. */
  actualWakeMinutes: number;
}

export interface Reward {
  stage: SleepStage;
  coins: number;
  /** Duration actually used for the calculation (capped). */
  countedMinutes: number;
}

/** How many minutes after the scheduled wake-up the user got up (0 if early). */
export function minutesLate(scheduled: number, actual: number): number {
  const diff = (actual - scheduled + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  // Up to 12h after the schedule counts as "late"; more than that means early.
  return diff <= MINUTES_PER_DAY / 2 ? diff : 0;
}

export function calculateReward(input: RewardInput): Reward {
  const countedMinutes = Math.min(
    Math.max(input.durationMinutes, 0),
    MAX_COUNTED_MINUTES,
  );

  if (countedMinutes < MIN_SLEEP_MINUTES) {
    return { stage: SleepStage.TOO_EARLY, coins: 0, countedMinutes };
  }

  const reachedGoal = countedMinutes >= input.goalMinutes;
  const wokeOnTime =
    minutesLate(input.scheduledWakeMinutes, input.actualWakeMinutes) <=
    LATE_WAKE_TOLERANCE_MINUTES;

  if (reachedGoal && wokeOnTime) {
    return { stage: SleepStage.BRIGHT, coins: BRIGHT_REWARD, countedMinutes };
  }

  const ratio = Math.min(countedMinutes / input.goalMinutes, 1);
  return {
    stage: SleepStage.DIM,
    coins: Math.round(DIM_MAX_REWARD * ratio),
    countedMinutes,
  };
}

export interface StreakState {
  current: number;
  best: number;
  lastNight: Date | null;
}

export interface StreakUpdate extends StreakState {
  extended: boolean;
}

/** Applies one finished night to the streak. */
export function nextStreak(
  state: StreakState,
  stage: SleepStage,
  night: Date,
): StreakUpdate {
  switch (stage) {
    case SleepStage.BRIGHT: {
      const continues =
        state.lastNight !== null &&
        isSameDate(addDays(state.lastNight, 1), night);
      const current = continues ? state.current + 1 : 1;
      return {
        current,
        best: Math.max(state.best, current),
        lastNight: night,
        extended: true,
      };
    }
    case SleepStage.DIM:
      return { ...state, current: 0, extended: false };
    case SleepStage.TOO_EARLY:
      return { ...state, extended: false };
  }
}

/**
 * The streak shown to the user: if the last bright night is older than
 * the previous night, the streak has silently expired.
 */
export function effectiveStreak(
  current: number,
  lastNight: Date | null,
  todayNight: Date,
): number {
  if (lastNight === null) return 0;
  const yesterdayNight = addDays(todayNight, -1);
  const alive =
    isSameDate(lastNight, todayNight) || isSameDate(lastNight, yesterdayNight);
  return alive ? current : 0;
}

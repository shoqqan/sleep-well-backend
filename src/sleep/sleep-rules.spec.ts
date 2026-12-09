import { SleepStage } from '../generated/prisma/enums.js';
import { parseDate } from '../common/time/local-time.js';
import {
  BRIGHT_REWARD,
  DIM_MAX_REWARD,
  calculateReward,
  effectiveStreak,
  minutesLate,
  nextStreak,
} from './sleep-rules.js';

const base = { goalMinutes: 480, scheduledWakeMinutes: 420 };

describe('minutesLate', () => {
  it('is 0 when waking before the schedule', () => {
    expect(minutesLate(420, 400)).toBe(0);
  });

  it('counts minutes after the schedule', () => {
    expect(minutesLate(420, 485)).toBe(65);
  });

  it('handles schedules across midnight', () => {
    expect(minutesLate(1430, 20)).toBe(30);
  });
});

describe('calculateReward', () => {
  it('gives TOO_EARLY and no coins under 3 hours', () => {
    const r = calculateReward({
      ...base,
      durationMinutes: 120,
      actualWakeMinutes: 420,
    });
    expect(r).toEqual({
      stage: SleepStage.TOO_EARLY,
      coins: 0,
      countedMinutes: 120,
    });
  });

  it('gives BRIGHT for reaching the goal and waking on time', () => {
    const r = calculateReward({
      ...base,
      durationMinutes: 490,
      actualWakeMinutes: 450,
    });
    expect(r.stage).toBe(SleepStage.BRIGHT);
    expect(r.coins).toBe(BRIGHT_REWARD);
  });

  it('gives DIM when waking more than an hour late', () => {
    const r = calculateReward({
      ...base,
      durationMinutes: 540,
      actualWakeMinutes: 500,
    });
    expect(r.stage).toBe(SleepStage.DIM);
    expect(r.coins).toBe(DIM_MAX_REWARD);
  });

  it('pays DIM coins in proportion to the goal', () => {
    const r = calculateReward({
      ...base,
      durationMinutes: 240,
      actualWakeMinutes: 400,
    });
    expect(r.stage).toBe(SleepStage.DIM);
    expect(r.coins).toBe(175);
  });

  it('caps very long sessions at 16 hours', () => {
    const r = calculateReward({
      ...base,
      durationMinutes: 2000,
      actualWakeMinutes: 420,
    });
    expect(r.countedMinutes).toBe(960);
  });
});

describe('nextStreak', () => {
  const night = parseDate('2026-10-25');

  it('starts a streak on the first bright night', () => {
    const s = nextStreak(
      { current: 0, best: 0, lastNight: null },
      SleepStage.BRIGHT,
      night,
    );
    expect(s).toMatchObject({ current: 1, best: 1, extended: true });
  });

  it('continues the streak on consecutive nights', () => {
    const s = nextStreak(
      { current: 4, best: 4, lastNight: parseDate('2026-10-24') },
      SleepStage.BRIGHT,
      night,
    );
    expect(s).toMatchObject({ current: 5, best: 5 });
  });

  it('restarts after a gap', () => {
    const s = nextStreak(
      { current: 4, best: 9, lastNight: parseDate('2026-10-20') },
      SleepStage.BRIGHT,
      night,
    );
    expect(s).toMatchObject({ current: 1, best: 9 });
  });

  it('resets on a DIM night but keeps the best', () => {
    const s = nextStreak(
      { current: 4, best: 9, lastNight: parseDate('2026-10-24') },
      SleepStage.DIM,
      night,
    );
    expect(s).toMatchObject({ current: 0, best: 9, extended: false });
  });

  it('ignores TOO_EARLY nights', () => {
    const state = { current: 4, best: 9, lastNight: parseDate('2026-10-24') };
    expect(nextStreak(state, SleepStage.TOO_EARLY, night)).toEqual({
      ...state,
      extended: false,
    });
  });
});

describe('effectiveStreak', () => {
  const today = parseDate('2026-10-25');

  it('keeps the streak if last night was bright', () => {
    expect(effectiveStreak(3, parseDate('2026-10-24'), today)).toBe(3);
  });

  it('expires the streak after a missed night', () => {
    expect(effectiveStreak(3, parseDate('2026-10-22'), today)).toBe(0);
  });
});

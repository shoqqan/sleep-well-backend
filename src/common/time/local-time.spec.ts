import { formatDate, localMinutesOfDay, nightDateFor } from './local-time.js';

describe('local time helpers', () => {
  it('converts UTC to local minutes in Almaty (UTC+5)', () => {
    expect(
      localMinutesOfDay(new Date('2026-10-25T02:30:00Z'), 'Asia/Almaty'),
    ).toBe(450);
  });

  it('assigns a 01:00 bedtime to the previous night', () => {
    // 01:00 Friday in Almaty = 20:00 Thursday UTC
    const night = nightDateFor(new Date('2026-10-22T20:00:00Z'), 'Asia/Almaty');
    expect(formatDate(night)).toBe('2026-10-22');
  });

  it('assigns a 23:00 bedtime to the same day', () => {
    const night = nightDateFor(new Date('2026-10-22T18:00:00Z'), 'Asia/Almaty');
    expect(formatDate(night)).toBe('2026-10-22');
  });
});

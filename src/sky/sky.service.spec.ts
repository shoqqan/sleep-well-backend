import { formatDate, parseDate } from '../common/time/local-time.js';
import { rangeBounds } from './sky.service.js';

describe('rangeBounds', () => {
  it('returns Monday–Sunday for a week', () => {
    const { start, end } = rangeBounds('week', parseDate('2026-10-25')); // Sunday
    expect([formatDate(start), formatDate(end)]).toEqual([
      '2026-10-19',
      '2026-10-25',
    ]);
  });

  it('returns the calendar month', () => {
    const { start, end } = rangeBounds('month', parseDate('2026-02-14'));
    expect([formatDate(start), formatDate(end)]).toEqual([
      '2026-02-01',
      '2026-02-28',
    ]);
  });
});

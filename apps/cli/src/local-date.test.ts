import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { localISODate } from './local-date';

describe('localISODate', () => {
  const originalTz = process.env.TZ;

  beforeEach(() => {
    delete process.env.TZ;
  });
  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it('is already the new day in Seoul while UTC is still on the day before', () => {
    process.env.TZ = 'Asia/Seoul';
    expect(localISODate(new Date('2026-12-28T15:00:00Z'))).toBe('2026-12-29'); // 00:00 KST
    expect(localISODate(new Date('2026-12-28T23:59:59Z'))).toBe('2026-12-29'); // 08:59 KST
    expect(localISODate(new Date('2026-12-28T14:59:59Z'))).toBe('2026-12-28'); // 23:59 KST
  });

  it('is still the old day in Los Angeles while UTC is already on the next', () => {
    process.env.TZ = 'America/Los_Angeles';
    expect(localISODate(new Date('2026-12-29T07:59:59Z'))).toBe('2026-12-28');
  });

  it('pads months and days, and rolls over the year', () => {
    process.env.TZ = 'Asia/Seoul';
    expect(localISODate(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01');
  });
});

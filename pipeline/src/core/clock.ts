import { readFileSync } from 'node:fs';

export function clock(clockFile = process.env.CLOCK_FILE) {
  return {
    now(): Date {
      if (!clockFile) return new Date();
      const value = new Date(readFileSync(clockFile, 'utf8').trim());
      if (!Number.isFinite(value.getTime())) throw new Error('Invalid replay clock');
      return value;
    },
  };
}

export function localDate(value: Date | string): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value));
  const get = (type: string) => parts.find(p => p.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

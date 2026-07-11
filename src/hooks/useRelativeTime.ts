import { useMemo } from 'react';
import { formatDistanceToNowStrict, format, isToday, isYesterday, differenceInDays } from 'date-fns';

export function useRelativeTime(date: Date) {
  return useMemo(() => {
    const diff = differenceInDays(new Date(), date);
    let relative: string;
    if (diff < 1)      relative = formatDistanceToNowStrict(date, { addSuffix: true });
    else if (diff < 2) relative = 'Yesterday';
    else if (diff < 7) relative = format(date, 'EEEE');
    else               relative = format(date, 'MMM d');
    return {
      relative,
      full: format(date, 'PPpp'),
      absolute: format(date, 'PPp'),
      dateOnly: format(date, 'PPP'),
    };
  }, [date]);
}

export function groupByDate<T extends { publishedAt: Date }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const d = item.publishedAt;
    const key = isToday(d) ? 'TODAY' : isYesterday(d) ? 'YESTERDAY' : format(d, 'MMMM d, yyyy').toUpperCase();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return map;
}

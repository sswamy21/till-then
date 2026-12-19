export interface CountdownBreakdown {
  isPast: boolean;
  isToday: boolean;
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Whole calendar day difference (positive = future, 0 = today, negative = past) */
  calendarDays: number;
}

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = MS_PER_SECOND * 60;
const MS_PER_HOUR = MS_PER_MINUTE * 60;
const MS_PER_DAY = MS_PER_HOUR * 24;

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getEffectiveTargetDate(isoDate: string, isAllDay: boolean): Date {
  const parsed = new Date(isoDate);
  if (!isAllDay) return parsed;
  // Treat all-day events as local midnight of that calendar date
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0, 0);
}

export function getCountdownBreakdown(
  isoDate: string,
  isAllDay: boolean,
  nowMs: number = Date.now(),
): CountdownBreakdown {
  const now = new Date(nowMs);
  const target = getEffectiveTargetDate(isoDate, isAllDay);

  const calendarDays = Math.round(
    (startOfLocalDay(target).getTime() - startOfLocalDay(now).getTime()) / MS_PER_DAY,
  );

  const diffMs = target.getTime() - nowMs;

  if (isAllDay && calendarDays === 0) {
    return {
      isPast: false,
      isToday: true,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      calendarDays: 0,
    };
  }

  const isPast = isAllDay ? calendarDays < 0 : diffMs < 0;
  const absMs = Math.abs(diffMs);

  const days = Math.floor(absMs / MS_PER_DAY);
  const hours = Math.floor((absMs % MS_PER_DAY) / MS_PER_HOUR);
  const minutes = Math.floor((absMs % MS_PER_HOUR) / MS_PER_MINUTE);
  const seconds = Math.floor((absMs % MS_PER_MINUTE) / MS_PER_SECOND);

  return {
    isPast,
    isToday: calendarDays === 0,
    totalMs: absMs,
    days,
    hours,
    minutes,
    seconds,
    calendarDays,
  };
}

export function formatPrimaryValue(breakdown: CountdownBreakdown, isAllDay: boolean): {
  value: string;
  unit: string;
  badgeText: string;
} {
  if (breakdown.isToday && isAllDay) {
    return { value: 'Today', unit: 'is the day!', badgeText: 'Today' };
  }

  if (isAllDay) {
    const absDays = Math.abs(breakdown.calendarDays);
    if (breakdown.isPast) {
      return {
        value: String(absDays),
        unit: absDays === 1 ? 'day ago' : 'days ago',
        badgeText: `${absDays}d ago`,
      };
    }
    return {
      value: String(absDays),
      unit: absDays === 1 ? 'day left' : 'days left',
      badgeText: absDays === 1 ? 'Tomorrow' : `${absDays}d`,
    };
  }

  if (breakdown.days > 0) {
    const unit = breakdown.isPast
      ? breakdown.days === 1
        ? 'day ago'
        : 'days ago'
      : breakdown.days === 1
        ? 'day left'
        : 'days left';
    return {
      value: String(breakdown.days),
      unit,
      badgeText: breakdown.isPast ? `${breakdown.days}d ago` : `${breakdown.days}d`,
    };
  }

  if (breakdown.hours > 0) {
    return {
      value: String(breakdown.hours),
      unit: breakdown.isPast
        ? breakdown.hours === 1
          ? 'hour ago'
          : 'hours ago'
        : breakdown.hours === 1
          ? 'hour left'
          : 'hours left',
      badgeText: breakdown.isPast ? `${breakdown.hours}h ago` : `${breakdown.hours}h`,
    };
  }

  const mins = Math.max(breakdown.minutes, 0);
  if (mins > 0) {
    return {
      value: String(mins),
      unit: breakdown.isPast
        ? mins === 1
          ? 'min ago'
          : 'mins ago'
        : mins === 1
          ? 'min left'
          : 'mins left',
      badgeText: breakdown.isPast ? `${mins}m ago` : `${mins}m`,
    };
  }

  return {
    value: breakdown.isPast ? 'Now' : `${breakdown.seconds}s`,
    unit: breakdown.isPast ? 'just happened' : 'seconds left',
    badgeText: breakdown.isPast ? 'Now' : `${breakdown.seconds}s`,
  };
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function formatEventDate(isoDate: string, isAllDay: boolean): string {
  const date = new Date(isoDate);
  const datePart = date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  if (isAllDay) return datePart;
  const timePart = date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export function formatCompactDate(isoDate: string, isAllDay: boolean): string {
  const date = new Date(isoDate);
  const nowYear = new Date().getFullYear();
  const datePart = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== nowYear ? { year: 'numeric' } : {}),
  });
  if (isAllDay) return datePart;
  const timePart = date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export function formatCountdownShareText(
  title: string,
  emoji: string,
  isoDate: string,
  isAllDay: boolean,
): string {
  const breakdown = getCountdownBreakdown(isoDate, isAllDay);
  const primary = formatPrimaryValue(breakdown, isAllDay);
  const dateLabel = formatEventDate(isoDate, isAllDay);
  if (breakdown.isToday && isAllDay) {
    return `${emoji} ${title} is TODAY! (${dateLabel})`;
  }
  return `${emoji} ${title} — ${primary.value} ${primary.unit}\n${dateLabel}\n\nCounted together on TillThen`;
}

export function defaultFutureDate(daysFromNow: number = 14): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(18, 0, 0, 0);
  return d;
}

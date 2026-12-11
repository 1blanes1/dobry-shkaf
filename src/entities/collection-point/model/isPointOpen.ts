const TIME_ZONE = 'Asia/Yekaterinburg';

const WEEK_DAYS: Record<string, number> = {
  ПН: 0,
  ВТ: 1,
  СР: 2,
  ЧТ: 3,
  ПТ: 4,
  СБ: 5,
  ВС: 6,
};

const weekdayFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

interface ParsedSchedule {
  days: number[];
  openingTime: number;
  closingTime: number;
}

function parseWorkingHours(
  workingHours: string,
): ParsedSchedule | null {
  const match = workingHours
    .trim()
    .match(
      /^(Ежедневно|[А-ЯЁа-яё]{2}(?:\s*-\s*[А-ЯЁа-яё]{2})?):\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/i,
    );

  if (!match) {
    return null;
  }

  const [, dayExpression, startHour, startMinute, endHour, endMinute] =
    match;

  const openingHour = Number(startHour);
  const openingMinute = Number(startMinute);
  const closingHour = Number(endHour);
  const closingMinute = Number(endMinute);

  if (
    openingHour > 23 ||
    closingHour > 23 ||
    openingMinute > 59 ||
    closingMinute > 59
  ) {
    return null;
  }

  const openingTime = openingHour * 60 + openingMinute;
  const closingTime = closingHour * 60 + closingMinute;

  const normalizedDays = dayExpression.toLocaleUpperCase('ru-RU');

  let days: number[];

  if (normalizedDays === 'ЕЖЕДНЕВНО') {
    days = [0, 1, 2, 3, 4, 5, 6];
  } else {
    const dayMatch = normalizedDays.match(
      /^([А-ЯЁ]{2})(?:\s*-\s*([А-ЯЁ]{2}))?$/,
    );

    if (!dayMatch) {
      return null;
    }

    const startDay = WEEK_DAYS[dayMatch[1]];
    const endDay = dayMatch[2]
      ? WEEK_DAYS[dayMatch[2]]
      : startDay;

    if (startDay === undefined || endDay === undefined) {
      return null;
    }

    days = [startDay];

    while (days[days.length - 1] !== endDay) {
      days.push((days[days.length - 1] + 1) % 7);
    }
  }

  return {
    days,
    openingTime,
    closingTime,
  };
}

export function isPointOpen(
  workingHours: string | undefined,
  date: Date = new Date(),
): boolean {
  if (!workingHours) {
    return false;
  }

  const schedule = parseWorkingHours(workingHours);

  if (!schedule) {
    return false;
  }

  const parts = weekdayFormatter.formatToParts(date);

  const weekdayPart = parts.find(
    (part) => part.type === 'weekday',
  )?.value;

  const hourPart = parts.find(
    (part) => part.type === 'hour',
  )?.value;

  const minutePart = parts.find(
    (part) => part.type === 'minute',
  )?.value;

  if (!weekdayPart || !hourPart || !minutePart) {
    return false;
  }

  const normalizedWeekday = weekdayPart
    .replace(/\.$/, '')
    .toLocaleUpperCase('ru-RU');

  const currentDay = WEEK_DAYS[normalizedWeekday];

  if (currentDay === undefined) {
    return false;
  }

  const currentTime = Number(hourPart) * 60 + Number(minutePart);

  const isOvernight =
    schedule.closingTime <= schedule.openingTime;

  // Если график переходит через полночь,
  // после полуночи учитываем расписание предыдущего дня.
  const scheduleDay =
    isOvernight && currentTime < schedule.closingTime
      ? (currentDay + 6) % 7
      : currentDay;

  if (!schedule.days.includes(scheduleDay)) {
    return false;
  }

  if (isOvernight) {
    return (
      currentTime >= schedule.openingTime ||
      currentTime < schedule.closingTime
    );
  }

  return (
    currentTime >= schedule.openingTime &&
    currentTime < schedule.closingTime
  );
}

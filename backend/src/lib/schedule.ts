import { toDateOnly } from "./csv";

export interface TaskSchedule {
  endWeek: number;
  startDate: string;
  endDate: string;
}

/**
 * 프로젝트 시작일(UTC Date) 기준으로 WBS 일정 계산.
 * - W1 시작일 = projectStartDate
 * - 시작 주차의 월요일(시작일)로부터 (startWeek-1)*7 일 후
 * - 종료일 = 시작일 + durationWeeks*7 - 1일
 */
export function computeTaskSchedule(
  projectStartDate: Date,
  startWeek: number,
  durationWeeks: number,
): TaskSchedule {
  const base = new Date(projectStartDate);
  const start = new Date(base.getTime());
  start.setUTCDate(start.getUTCDate() + (startWeek - 1) * 7);

  const end = new Date(base.getTime());
  end.setUTCDate(end.getUTCDate() + (startWeek - 1) * 7 + durationWeeks * 7 - 1);

  return {
    endWeek: startWeek + durationWeeks - 1,
    startDate: toDateOnly(start),
    endDate: toDateOnly(end),
  };
}

/** YYYY-MM-DD 문자열을 UTC Date로 파싱(@db.Date 저장용) */
export function parseDateOnly(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (m) {
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`유효하지 않은 날짜 형식: ${value}`);
  }
  return d;
}

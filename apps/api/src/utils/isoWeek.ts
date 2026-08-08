export function getISOWeekRange(isoWeek: string) {
  const [, yearStr, weekStr] = isoWeek.match(/^(\d{4})-W(\d{2})$/)!;

  const year = Number(yearStr);
  const week = Number(weekStr);

  const jan4 = new Date(Date.UTC(year, 0, 4));

  const day = jan4.getUTCDay() || 7;

  const week1Monday = new Date(jan4);

  week1Monday.setUTCDate(jan4.getUTCDate() - day + 1);

  const startDate = new Date(week1Monday);

  startDate.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);

  const endDate = new Date(startDate);

  endDate.setUTCDate(startDate.getUTCDate() + 6);

  return {
    startDate,
    endDate,
  };
}

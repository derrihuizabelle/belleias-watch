import { localeTags, type Locale } from "./i18n";

const toDate = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

/** Locale-aware formatters. Dates are calendar days, so they are formatted in UTC. */
export function getFormatters(locale: Locale) {
  const tag = localeTags[locale];
  const medium = new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeZone: "UTC" });
  const short = new Intl.DateTimeFormat(tag, { month: "short", day: "numeric", timeZone: "UTC" });
  const month = new Intl.DateTimeFormat(tag, { month: "short", timeZone: "UTC" });
  const whole = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  const oneDecimal = new Intl.NumberFormat(tag, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 0 });
  const change = new Intl.NumberFormat(tag, {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  });
  const monthName = (m: number) => month.format(Date.UTC(2000, m - 1, 1));

  return {
    date: (isoDate: string) => medium.format(toDate(isoDate)),
    shortDate: (isoDate: string) => short.format(toDate(isoDate)),
    month: monthName,
    monthRange: (first: number, last: number) =>
      first === last ? monthName(first) : `${monthName(first)}–${monthName(last)}`,
    whole: (n: number) => whole.format(n),
    percent: (share: number) => percent.format(share),
    change: (share: number) => change.format(share),
    latitude: (lat: number) => `${oneDecimal.format(Math.abs(lat))}°S`,
  };
}

export type Formatters = ReturnType<typeof getFormatters>;

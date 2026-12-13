import { TimeSpan } from "@root/dtos/TimeSpan.ts";
import { timeSpanToTimeString } from "@utils/stringFormatters/timeSpanToTimeString.ts";

/** The units that iTunes stores "in the last" in, in seconds, largest first like TimeSpanExtensions.LargestWholeUnit */
export const timeSpanUnits = [
  { name: "month", seconds: 2_628_000 },
  { name: "week", seconds: 604_800 },
  { name: "day", seconds: 86_400 },
] as const;

export type TimeSpanUnit = (typeof timeSpanUnits)[number];

export function getTimeSpanUnits(timeSpan: TimeSpan): TimeSpanUnit | undefined {
  const seconds = timeSpan / 1000;
  // find largest whole unit
  return timeSpanUnits.find((x) => seconds > 0 && seconds % x.seconds === 0);
}

/**
 * A time span as a number of days, weeks or months, as iTunes shows "in the last": 14 days is "2 weeks". A time span
 * that isn't a whole number of any of them is shown as a time, as for the length of a track.
 */
export function timeSpanToUnitsString(timeSpan: TimeSpan): string {
  const unit = getTimeSpanUnits(timeSpan);

  if (!unit) {
    return timeSpanToTimeString(timeSpan);
  }

  const seconds = timeSpan / 1000;
  const count = seconds / unit.seconds;

  return `${count} ${unit.name}${count === 1 ? "" : "s"}`;
}

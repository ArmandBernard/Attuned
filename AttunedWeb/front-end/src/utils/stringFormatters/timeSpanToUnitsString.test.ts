import { describe, expect, it } from "vitest";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";
import { timeSpanToUnitsString } from "@utils/stringFormatters/timeSpanToUnitsString.ts";

const DAY = 86_400_000;
const ts = (ms: number) => ms as TimeSpan;

describe("timeSpanToUnitsString", () => {
  it.each([
    [1 * DAY, "1 day"],
    [3 * DAY, "3 days"],
    [14 * DAY, "2 weeks"],
    [7 * DAY, "1 week"],
    [2_628_000_000 * 3, "3 months"],
  ])("shows %d ms as %s", (ms, expected) => {
    expect(timeSpanToUnitsString(ts(ms))).toBe(expected);
  });

  it("shows a time span that isn't whole days as a time", () => {
    expect(timeSpanToUnitsString(ts(90_000))).toBe("1:30");
  });
});

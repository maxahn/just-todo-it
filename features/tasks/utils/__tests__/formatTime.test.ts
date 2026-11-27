import { format, parseISO } from "date-fns";
import { secondsToFormattedTime, formatSession } from "../formatTime";

const TIME_FMT = "h:mm a";

describe("secondsToFormattedTime", () => {
  test("0 seconds", () => {
    expect(secondsToFormattedTime(0)).toBe("00:00");
  });

  test("seconds only", () => {
    expect(secondsToFormattedTime(5)).toBe("00:05");
    expect(secondsToFormattedTime(59)).toBe("00:59");
  });

  test("minutes and seconds", () => {
    expect(secondsToFormattedTime(60)).toBe("01:00");
    expect(secondsToFormattedTime(90)).toBe("01:30");
    expect(secondsToFormattedTime(754)).toBe("12:34");
  });

  test("hours included only when > 0", () => {
    expect(secondsToFormattedTime(3600)).toBe("01:00:00");
    expect(secondsToFormattedTime(3661)).toBe("01:01:01");
    expect(secondsToFormattedTime(36000)).toBe("10:00:00");
  });

  test("does not show hours prefix for sub-hour values", () => {
    expect(secondsToFormattedTime(3599)).toBe("59:59");
  });
});

describe("formatSession", () => {
  const startIso = "2025-03-15T10:00:00.000Z";
  const endIso = "2025-03-15T11:30:00.000Z";

  test("same-day session with end", () => {
    const startDate = format(parseISO(startIso), "MMM d");
    const startTime = format(parseISO(startIso), TIME_FMT);
    const endTime = format(parseISO(endIso), TIME_FMT);

    const result = formatSession([startIso, endIso]);
    expect(result).toBe(`${startDate} ${startTime} - ${endTime}`);
  });

  test("cross-day session includes end date", () => {
    const crossStart = "2025-03-15T23:00:00.000Z";
    const crossEnd = "2025-03-16T10:00:00.000Z";
    const result = formatSession([crossStart, crossEnd]);

    const sd = format(parseISO(crossStart), "MMM d");
    const st = format(parseISO(crossStart), TIME_FMT);
    const ed = format(parseISO(crossEnd), "MMM d");
    const et = format(parseISO(crossEnd), TIME_FMT);

    if (sd !== ed) {
      expect(result).toBe(`${sd} ${st} - ${ed}${et}`);
    } else {
      expect(result).toBe(`${sd} ${st} - ${et}`);
    }
  });

  test("session with null end shows In Progress", () => {
    const result = formatSession([startIso, null]);
    const startDate = format(parseISO(startIso), "MMM d");
    const startTime = format(parseISO(startIso), TIME_FMT);
    expect(result).toBe(`${startDate} ${startTime} - In Progress`);
  });
});

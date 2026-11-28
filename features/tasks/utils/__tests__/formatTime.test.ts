import { secondsToFormattedTime, formatSession } from "../formatTime";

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
  // Offset-less ISO strings parse as local time, so the expected literals hold
  // in any timezone.
  const startIso = "2025-03-15T10:00:00";
  const endIso = "2025-03-15T11:30:00";

  test("same-day session shows the date once, then start and end times", () => {
    expect(formatSession([startIso, endIso])).toBe(
      "Mar 15 10:00 AM - 11:30 AM",
    );
  });

  test("cross-day session shows the end date separated from the end time by a space", () => {
    const crossStart = "2025-03-15T23:00:00";
    const crossEnd = "2025-03-16T10:00:00";
    expect(formatSession([crossStart, crossEnd])).toBe(
      "Mar 15 11:00 PM - Mar 16 10:00 AM",
    );
  });

  test("session with null end shows In Progress", () => {
    expect(formatSession([startIso, null])).toBe(
      "Mar 15 10:00 AM - In Progress",
    );
  });
});

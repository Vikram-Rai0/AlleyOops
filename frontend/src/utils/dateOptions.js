// src/utils/dateOptions.js
//
// Single source of truth for the 3-day tab labels used on both the
// Homepage availability grid and the BookPage slot picker.
//
// FIX: replaced new Date() + date-fns/addDays with NST-aware helpers.
// new Date() on a device in UTC or a non-NST timezone returns the wrong
// calendar date between 00:00 and 05:44 NST. nstDate(n) uses fixed
// UTC+05:45 offset math — correct on any device, any timezone.
import { nstDate, nstDateStr } from "./nst.js";

const SHORT_DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/**
 * Returns the three bookable day options starting from today (NST).
 *
 * Each entry:
 *   key     – "today" | "tomorrow" | "day_after"
 *   label   – "TODAY" | "MON" | "TUE"  (short day abbrev in caps)
 *   date    – JS Date object (UTC fields = NST wall clock)
 *   dateStr – "YYYY-MM-DD" in NST — use this for API calls
 */
export function getDayOptions() {
  return [
    {
      key:     "today",
      label:   "TODAY",
      date:    nstDate(0),
      dateStr: nstDateStr(0),
    },
    {
      key:     "tomorrow",
      label:   SHORT_DAYS[nstDate(1).getUTCDay()],
      date:    nstDate(1),
      dateStr: nstDateStr(1),
    },
    {
      key:     "day_after",
      label:   SHORT_DAYS[nstDate(2).getUTCDay()],
      date:    nstDate(2),
      dateStr: nstDateStr(2),
    },
  ];
}
// src/utils/dateOptions.js
// Single source of truth for the 3-day tab labels used on
// both the Homepage availability grid and the BookPage slot picker.
import { format, addDays } from "date-fns";

/**
 * Returns the three bookable day options starting from today.
 * Labels match the Homepage design: "TODAY", then short day
 * abbreviations (e.g. "FRI", "SAT") for the following two days.
 */
export function getDayOptions() {
  const today = new Date();
  return [
    {
      key:   "today",
      label: "TODAY",
      date:  today,
    },
    {
      key:   "tomorrow",
      label: format(addDays(today, 1), "EEE").toUpperCase(),
      date:  addDays(today, 1),
    },
    {
      key:      "day_after",
      label:    format(addDays(today, 2), "EEE").toUpperCase(),
      date:     addDays(today, 2),
    },
  ];
}
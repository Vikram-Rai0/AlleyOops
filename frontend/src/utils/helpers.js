// src/utils/helpers.js
//
// Changes from original:
//
//   fmtTime  was: String(t || "").slice(0, 5)   → raw "HH:MM" 24-hr
//            now: "H:MM AM/PM"  12-hr conversion
//
//   fmtDate  was: new Date(d).toLocaleDateString("en-CA")
//                 → no timezone → MySQL DATETIME strings parsed as local
//                   time, causing off-by-one on dates near midnight
//            now: bare "YYYY-MM-DD" strings returned as-is (calendar dates
//                 are TZ-neutral); full datetime strings normalised to UTC
//                 then formatted with timeZone: "Asia/Kathmandu"

export const fmtCurrency = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;
export const errMsg = (err) => err?.response?.data?.message || err?.message || "Something went wrong.";

export const fmtTime = (t) => {
  if (!t) return "—";
  const [h, m] = String(t).split(":").map(Number);
  if (isNaN(h) || isNaN(m)) return String(t).slice(0, 5);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

export const fmtDate = (d) => {
  if (!d) return "—";
  // Calendar date strings are TZ-neutral — return as-is, no parse needed
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  // Full datetime strings: normalise MySQL format → UTC before parse
  const s = typeof d === "string" && !d.includes("T") ? d.replace(" ", "T") + "Z" : d;
  return new Date(s).toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });
};

export const capitalize = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
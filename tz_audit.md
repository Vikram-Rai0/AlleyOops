# Timezone Audit — NST (UTC+05:45)

| File | Line | Severity | Problem | Fix |
|------|------|----------|---------|-----|
| backend/src/services/slotService.js | 24–31 | BUG | `currentTimeStr()` uses `getHours()`/`getMinutes()` (server local = UTC on Railway); compared to Nepal wall-clock `start_time`, so past available slots stay visible until ~5h45m late | Replace with `nstTimeStr()` from `nst.js` |
| backend/src/services/slotService.js | 68 | FRAGILE | `norm()` uses `toISOString().slice(0,10)` on Date objects — UTC calendar day can differ from stored Nepal DATE string | NEEDS_MANUAL if driver ever returns Date; strings path is OK |
| backend/src/services/slotService.js | 36–96 | OK | `todayStr()`/`tomorrowStr()`/`dayAfterStr()` via `slotTemplateService` use `nstDateStr`; response keys are slot arrays not date strings | — |
| backend/src/services/slotTemplateService.js | — | OK | All calendar dates via `nstDateStr(0/1/2)`; no local-time or UTC SQL grouping | — |
| backend/src/services/bookingService.js | — | OK | `autoCompleteBookings` uses `CONVERT_TZ(NOW(), '+00:00', '+05:45')`; slot lock uses absolute UTC `NOW()` | — |
| backend/src/services/dashboardService.js | 8–10 | FRAGILE | `DATE_FORMAT(b.created_at, …)` groups by UTC calendar date, not NST | Use `DATE_FORMAT(CONVERT_TZ(b.created_at, '+00:00', '+05:45'), …)` |
| backend/src/services/dashboardService.js | 18–40 | FRAGILE | `buildBuckets()` uses `new Date()` + `toISOString().slice(0,10)` / local month math — UTC buckets misalign with chart labels near NST midnight | NEEDS_MANUAL — requires NST-aware bucket loop (>5 lines) |
| backend/src/services/dashboardService.js | 88 | FRAGILE | Trend window `DATE_SUB(NOW(), …)` is UTC-based; edge bookings near NST day boundary land in wrong bucket | NEEDS_MANUAL — needs CONVERT_TZ in WHERE clause |
| backend/src/services/waitlistService.js | — | OK | No calendar-date or wall-clock comparisons | — |
| backend/src/services/waitlistNotification.js | 83 | FRAGILE | `new Date(entry.notifiedAt)` parses MySQL UTC DATETIME without `Z` — local-time parse on Nepal dev machines | Append `'Z'` before parse |
| backend/src/services/notificationService.js | 32 | OK | `toISOString()` for optimistic response timestamp only; not compared to Nepal dates | — |
| backend/src/services/auditService.js | — | OK | No date/time logic | — |
| backend/src/services/pushService.js | — | OK | No date/time logic | — |
| backend/src/utils/nst.js | — | OK | Fixed-offset UTC math; `getUTC*` fields represent NST wall clock | — |
| frontend/src/pages/admin/TimeSlots.jsx | 44–51 | BUG | `getDateStrings()` uses `format(now, …)` / `addDays` on local `Date` — wrong calendar day 00:00–05:44 NST on UTC browsers | Use `nstDateStr(0/1/2)` |
| frontend/src/pages/admin/TimeSlots.jsx | 53–72 | BUG | `getDayTabs()` `value` uses local `format(now/addDays)` — toggle dates diverge from backend NST dates | Use `nstDateStr(0/1/2)` for `value` |
| frontend/src/pages/admin/TimeSlots.jsx | 504–513 | BUG | Optimistic toggle maps via `cached.data.today/tomorrow` — API returns `{ templates }` only; should use client `nstDateStr()` | Map with `nstDateStr(0/1)` vs `vars.date` |
| frontend/src/pages/admin/TimeSlots.jsx | 545–553 | BUG | Toast day label reads nonexistent server date strings from cache | Use `nstDateStr(0/1)` |
| frontend/src/pages/admin/TimeSlots.jsx | 7 | OK | `nstDateStr` used by date helpers and optimistic toggle | — |
| frontend/src/pages/admin/Bookings.jsx | 48–58 | BUG | `getDateForFilter()` uses local `getFullYear/getMonth/getDate` — wrong filter date 00:00–05:44 NST | Use `nstDateStr(offset)` |
| frontend/src/pages/admin/Bookings.jsx | 232–234 | FRAGILE | `isBookingPast()` parses `YYYY-MM-DDTHH:MM` as browser local time — wrong on non-NST browsers | Compare NST wall-clock strings |
| frontend/src/pages/admin/Bookings.jsx | 62–78 | SMELL | `formatDate` uses `new Date(dateStr+'T00:00')` (local parse) — display only | — |
| frontend/src/pages/admin/Dashboard.jsx | — | OK | Displays API `requested_date` strings; no today/tomorrow computation | — |
| frontend/src/pages/HomePage.jsx | 306–309 | FRAGILE | Midnight refresh timer uses local `setHours(24,0,0,0)` — fires at wrong instant for NST | NEEDS_MANUAL — NST midnight ms calc (>5 lines) |
| frontend/src/pages/HomePage.jsx | 303–317 | OK | `getDayOptions()` from `dateOptions.js` is NST-aware for tab labels | — |
| frontend/src/pages/BookPage.jsx | 25–27 | BUG | `useDateTabs()` formats `d0.date` with date-fns `format()` (local TZ) instead of `dateStr` from `getDayOptions()` | Use `d0.dateStr`, `d1.dateStr`, `d2.dateStr` |
| frontend/src/pages/BookPage.jsx | 36 | BUG | `DAY_TABS` `value` uses `format(opt.date, …)` (local TZ) — slot key mismatch vs API NST dates | Use `opt.dateStr` |
| frontend/src/pages/BookPage.jsx | 665–672 | SMELL | Day tab display uses `format(d.date, …)` (local TZ) — wrong on UTC browsers | — |
| frontend/src/utils/nst.js | — | OK | Mirrors backend fixed-offset pattern | — |

## Fix Log

| File | Line | Severity | Action | Diff summary |
|------|------|----------|--------|--------------|
| backend/src/services/slotService.js | 24–31 | BUG | APPLIED | Import `nstTimeStr`; replace `currentTimeStr` body |
| backend/src/services/slotService.js | 68 | FRAGILE | SKIPPED | Driver returns strings; single-line fix insufficient |
| backend/src/services/dashboardService.js | 8–10 | FRAGILE | APPLIED | Wrap `created_at` in `CONVERT_TZ(…, '+05:45')` in `labelExpr` |
| backend/src/services/dashboardService.js | 18–40 | FRAGILE | NEEDS_MANUAL | Full `buildBuckets` rewrite requires >5 lines |
| backend/src/services/dashboardService.js | 88 | FRAGILE | NEEDS_MANUAL | WHERE clause needs coordinated CONVERT_TZ change |
| backend/src/services/waitlistNotification.js | 83 | FRAGILE | APPLIED | Append `'Z'` to `notifiedAt` before `new Date()` |
| frontend/src/pages/admin/TimeSlots.jsx | 44–51 | BUG | APPLIED | `getDateStrings()` → `nstDateStr(0/1/2)` |
| frontend/src/pages/admin/TimeSlots.jsx | 57–68 | BUG | APPLIED | `getDayTabs()` `value` → `nstDateStr(0/1/2)` |
| frontend/src/pages/admin/TimeSlots.jsx | 504–513 | BUG | APPLIED | Optimistic field map via `nstDateStr(0/1)` |
| frontend/src/pages/admin/TimeSlots.jsx | 545–553 | BUG | APPLIED | Toast label via `nstDateStr(0/1)` |
| frontend/src/pages/admin/Bookings.jsx | 48–58 | BUG | APPLIED | `getDateForFilter()` → `nstDateStr(offset)` |
| frontend/src/pages/admin/Bookings.jsx | 232–234 | FRAGILE | APPLIED | NST string compare for past booking |
| frontend/src/pages/HomePage.jsx | 306–309 | FRAGILE | NEEDS_MANUAL | NST midnight timer requires new helper/import |
| frontend/src/pages/BookPage.jsx | 25–27 | BUG | APPLIED | Use `dateStr` from `getDayOptions()` |
| frontend/src/pages/BookPage.jsx | 36 | BUG | APPLIED | `DAY_TABS` value → `opt.dateStr` |

### backend/src/services/slotService.js:24–31
```diff
+import { nstTimeStr } from "../utils/nst.js";
 ...
-const currentTimeStr = () => {
-  const now = new Date();
-  return (
-    String(now.getHours()).padStart(2, "0") +
-    ":" +
-    String(now.getMinutes()).padStart(2, "0")
-  );
-};
+const currentTimeStr = () => nstTimeStr();
```

### backend/src/services/dashboardService.js:8–10
```diff
-  week:  { interval: "6 DAY",    labelExpr: "DATE_FORMAT(b.created_at, '%Y-%m-%d')" },
-  month: { interval: "29 DAY",   labelExpr: "DATE_FORMAT(b.created_at, '%Y-%m-%d')" },
-  year:  { interval: "11 MONTH", labelExpr: "DATE_FORMAT(b.created_at, '%Y-%m')"    },
+  week:  { interval: "6 DAY",    labelExpr: "DATE_FORMAT(CONVERT_TZ(b.created_at, '+00:00', '+05:45'), '%Y-%m-%d')" },
+  month: { interval: "29 DAY",   labelExpr: "DATE_FORMAT(CONVERT_TZ(b.created_at, '+00:00', '+05:45'), '%Y-%m-%d')" },
+  year:  { interval: "11 MONTH", labelExpr: "DATE_FORMAT(CONVERT_TZ(b.created_at, '+00:00', '+05:45'), '%Y-%m')"    },
```

### backend/src/services/waitlistNotification.js:83
```diff
-  const elapsed = Date.now() - new Date(entry.notifiedAt).getTime();
+  const elapsed = Date.now() - new Date(String(entry.notifiedAt) + "Z").getTime();
```

### frontend/src/pages/admin/TimeSlots.jsx:44–51
```diff
 function getDateStrings() {
-  const now = new Date();
   return {
-    today: format(now, "yyyy-MM-dd"),
-    tomorrow: format(addDays(now, 1), "yyyy-MM-dd"),
-    dayAfter: format(addDays(now, 2), "yyyy-MM-dd"),
+    today: nstDateStr(0),
+    tomorrow: nstDateStr(1),
+    dayAfter: nstDateStr(2),
   };
 }
```

### frontend/src/pages/admin/TimeSlots.jsx:57–68
```diff
 function getDayTabs() {
   const now = new Date();
   return [
     {
       label: "Today",
-      value: format(now, "yyyy-MM-dd"),
+      value: nstDateStr(0),
       sub: format(now, "EEE, MMM d"),
     },
     {
       label: "Tomorrow",
-      value: format(addDays(now, 1), "yyyy-MM-dd"),
+      value: nstDateStr(1),
       sub: format(addDays(now, 1), "EEE, MMM d"),
     },
     {
       label: "Day After",
-      value: format(addDays(now, 2), "yyyy-MM-dd"),
+      value: nstDateStr(2),
       sub: format(addDays(now, 2), "EEE, MMM d"),
     },
   ];
 }
```

### frontend/src/pages/admin/TimeSlots.jsx:504–513
```diff
-        const serverToday    = old.data.data.today;
-        const serverTomorrow = old.data.data.tomorrow;
+        const serverToday    = nstDateStr(0);
+        const serverTomorrow = nstDateStr(1);
```

### frontend/src/pages/admin/TimeSlots.jsx:545–546
```diff
-      const serverToday    = cached?.data?.data?.today;
-      const serverTomorrow = cached?.data?.data?.tomorrow;
+      const serverToday    = nstDateStr(0);
+      const serverTomorrow = nstDateStr(1);
```

### frontend/src/pages/admin/Bookings.jsx:48–58
```diff
+import { nstDateStr, nstDate } from "../../utils/nst.js";
 ...
 function getDateForFilter(filterValue) {
   const offsets = { today: 0, tomorrow: 1, dayAfterTomorrow: 2 };
   const offset = offsets[filterValue];
   if (offset === undefined) return undefined;
-  const d = new Date();
-  d.setDate(d.getDate() + offset);
-  return [
-    d.getFullYear(),
-    String(d.getMonth() + 1).padStart(2, "0"),
-    String(d.getDate()).padStart(2, "0"),
-  ].join("-");
+  return nstDateStr(offset);
 }
```

### frontend/src/pages/admin/Bookings.jsx:232–234
```diff
 function isBookingPast(booking) {
-  const dt = new Date(`${booking.requested_date}T${booking.requested_time}`);
-  return dt < new Date();
+  const d = nstDate(0);
+  const nowStr = `${nstDateStr(0)}T${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
+  return `${booking.requested_date}T${String(booking.requested_time).slice(0, 5)}` < nowStr;
 }
```

### frontend/src/pages/BookPage.jsx:25–27
```diff
-    const todayStr = format(d0.date, "yyyy-MM-dd");
-    const tomorrowStr = format(d1.date, "yyyy-MM-dd");
-    const day2Str = format(d2.date, "yyyy-MM-dd");
+    const todayStr = d0.dateStr;
+    const tomorrowStr = d1.dateStr;
+    const day2Str = d2.dateStr;
```

### frontend/src/pages/BookPage.jsx:36
```diff
-        value: format(opt.date, "yyyy-MM-dd"),
+        value: opt.dateStr,
```

## Discrepancies

- **TimeSlots.jsx `getDayTabs` sub labels (lines 58, 63, 68):** `sub` still uses `format(now/addDays)` (local TZ). Audit fix log only changed `value` to `nstDateStr`; sub display remains FRAGILE on non-NST browsers (SMELL — not fixed per scope).
- **TimeSlots.jsx `onSuccess` (line 543):** `const cached = qc.getQueryData(...)` is now unused after switching to `nstDateStr(0/1)`. Left in place per minimal-diff rule; safe to remove in a follow-up.
- **Bookings.jsx comment (lines 45–47):** JSDoc still says "browser's local timezone" but `getDateForFilter` now uses `nstDateStr`. Comment not updated per no-refactor rule.
- **All other fix-log diffs:** Re-read confirmed; match applied source.

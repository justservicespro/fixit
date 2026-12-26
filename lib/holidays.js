var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var holidays_fixit_exports = {};
__export(holidays_fixit_exports, {
  HOLIDAYS: () => HOLIDAYS,
  holidayOn: () => holidayOn,
  lagosToday: () => lagosToday
});
module.exports = __toCommonJS(holidays_fixit_exports);
const SIGN_OFF = `Warm regards,
Bennett Essien
CEO, JustServicesPro Management and Consulting Ltd`;
function greeting(intro, wish) {
  return `Hello,

${intro}

${wish}

${SIGN_OFF}`;
}
const HOLIDAYS = {
  newyear: {
    id: "newyear",
    label: "New Year",
    title: "Happy New Year from FixIT Abuja",
    body: greeting(
      "Thank you for being part of FixIT Abuja. Your trust means a great deal to us.",
      "Happy New Year! We wish you a healthy, prosperous and successful year ahead, and we look forward to serving you better."
    )
  },
  goodfriday: {
    id: "goodfriday",
    label: "Good Friday",
    title: "Wishing you a blessed Good Friday",
    body: greeting(
      "Thank you for being part of FixIT Abuja.",
      "We wish you and your loved ones a peaceful and blessed Good Friday."
    )
  },
  easter: {
    id: "easter",
    label: "Easter",
    title: "Happy Easter from FixIT Abuja",
    body: greeting(
      "Thank you for being part of FixIT Abuja.",
      "Happy Easter! We wish you a joyful celebration with family and friends, and a season of renewal and fresh opportunities."
    )
  },
  workersday: {
    id: "workersday",
    label: "Workers' Day",
    title: "Happy Workers' Day from FixIT Abuja",
    body: greeting(
      "Today we celebrate everyone who works to build, teach and train.",
      "Happy Workers' Day! Thank you for the work you do, and for choosing FixIT Abuja to support it."
    )
  },
  democracyday: {
    id: "democracyday",
    label: "Democracy Day",
    title: "Happy Democracy Day from FixIT Abuja",
    body: greeting(
      "Thank you for being part of FixIT Abuja.",
      "We wish you a restful and happy Democracy Day holiday."
    )
  },
  independence: {
    id: "independence",
    label: "Independence Day",
    title: "Happy Independence Day, Nigeria",
    body: greeting(
      "Thank you for being part of FixIT Abuja.",
      "Happy Independence Day! We wish you a happy holiday and a bright future for Nigeria."
    )
  },
  christmas: {
    id: "christmas",
    label: "Christmas",
    title: "Merry Christmas from FixIT Abuja",
    body: greeting(
      "Thank you for being part of FixIT Abuja this year. Your trust means a great deal to us.",
      "We wish you a joyful Christmas and a prosperous, healthy and successful new year."
    )
  },
  eidfitr: {
    id: "eidfitr",
    label: "Eid al-Fitr",
    title: "Eid Mubarak from FixIT Abuja",
    body: greeting(
      "Thank you for being part of FixIT Abuja.",
      "Eid Mubarak! We wish you and your family a blessed Eid filled with joy, peace and good company."
    )
  },
  eidadha: {
    id: "eidadha",
    label: "Eid al-Adha",
    title: "Eid Mubarak from FixIT Abuja",
    body: greeting(
      "Thank you for being part of FixIT Abuja.",
      "Eid Mubarak! We wish you and your family a blessed Eid al-Adha filled with joy, peace and generosity."
    )
  }
};
const FIXED = [
  { month: 1, day: 1, id: "newyear" },
  { month: 5, day: 1, id: "workersday" },
  { month: 6, day: 12, id: "democracyday" },
  { month: 10, day: 1, id: "independence" },
  { month: 12, day: 25, id: "christmas" }
];
function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = (h + l - 7 * m + 114) % 31 + 1;
  return { month, day };
}
function ymd(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
function islamicDateInYear(year, hijriMonth, hijriDay) {
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    month: "numeric",
    day: "numeric",
    timeZone: "UTC"
  });
  for (let n = 0; n < 366; n++) {
    const d = new Date(Date.UTC(year, 0, 1 + n, 12));
    if (d.getUTCFullYear() !== year) break;
    const parts = fmt.formatToParts(d);
    const m = Number(parts.find((p) => p.type === "month")?.value);
    const day = Number(parts.find((p) => p.type === "day")?.value);
    if (m === hijriMonth && day === hijriDay) {
      return ymd(year, d.getUTCMonth() + 1, d.getUTCDate());
    }
  }
  return null;
}
function lagosToday(now = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);
  return parts;
}
const CATCH_UP = { "2026-12-26": "christmas" };
function holidayOn(dateYmd) {
  if (CATCH_UP[dateYmd]) return HOLIDAYS[CATCH_UP[dateYmd]];
  const [y, m, d] = dateYmd.split("-").map(Number);
  for (const f of FIXED) {
    if (f.month === m && f.day === d) return HOLIDAYS[f.id];
  }
  const easter = easterSunday(y);
  const easterUtc = Date.UTC(y, easter.month - 1, easter.day);
  const goodFriday = new Date(easterUtc - 2 * 864e5);
  if (dateYmd === ymd(y, easter.month, easter.day)) return HOLIDAYS.easter;
  if (dateYmd === ymd(y, goodFriday.getUTCMonth() + 1, goodFriday.getUTCDate())) return HOLIDAYS.goodfriday;
  if (dateYmd === islamicDateInYear(y, 10, 1)) return HOLIDAYS.eidfitr;
  if (dateYmd === islamicDateInYear(y, 12, 10)) return HOLIDAYS.eidadha;
  return null;
}

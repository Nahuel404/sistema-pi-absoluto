/* ==========================================================================
 * SPA CORE — Sistema Pi Absoluto
 * Funciones puras, sin DOM ni estado. Todo se recalcula desde un timestamp.
 * ========================================================================== */
const SPA = (() => {
  const PI = Math.PI;
  const MS_PER_SECOND = 1000;
  const MS_PER_MINUTE = 60 * MS_PER_SECOND;
  const MS_PER_HOUR = 60 * MS_PER_MINUTE;
  const MS_PER_DAY = 24 * MS_PER_HOUR;          // 86 400 000
  const SPA_DAY_CONV_MS = PI * MS_PER_DAY;      // 1 día SPA en ms convencionales
  const DAYS_PER_400Y = 146097;                 // ciclo gregoriano completo
  const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY',
    'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

  /* Época: año 0 (gregoriano proléptico), 1 de enero, 00:00:00 UTC. */
  const EPOCH_MS = (() => {
    const d = new Date(0);
    d.setUTCFullYear(0, 0, 1);
    d.setUTCHours(0, 0, 0, 0);
    return d.getTime();                         // -62 167 219 200 000
  })();

  /* ---------- Conversión de timestamps ---------- */
  const convToSpa = (conv) => conv / PI;        // tiempo_SPA = tiempo_conv / π
  const spaToConv = (spa) => spa * PI;

  /** ms convencionales transcurridos desde la época (con desplazamiento opcional). */
  const elapsedSinceEpochMs = (tsMs, offsetMs = 0) => tsMs + offsetMs - EPOCH_MS;

  /* ---------- Día SPA ---------- */
  /** Índice (0-based) del día SPA en curso. */
  const spaDayIndex = (elapsedConvMs) => Math.floor(elapsedConvMs / SPA_DAY_CONV_MS);
  /** Días SPA transcurridos, con fracción. */
  const spaDaysElapsed = (elapsedConvMs) => elapsedConvMs / SPA_DAY_CONV_MS;

  /* ---------- Reglas gregorianas ---------- */
  const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const daysInYear = (y) => (isLeapYear(y) ? 366 : 365);
  const daysInMonth = (y, m) => (m === 1 && isLeapYear(y) ? 29 : MONTH_DAYS[m]);

  /* ---------- Año SPA ---------- */
  /** Año SPA y día del año (0-based) a partir del índice de día. */
  function spaYearFromDayIndex(dayIndex) {
    const cycles = Math.floor(dayIndex / DAYS_PER_400Y);
    let rest = dayIndex - cycles * DAYS_PER_400Y;
    let year = cycles * 400;
    while (rest >= daysInYear(year)) { rest -= daysInYear(year); year++; }
    return { year, dayOfYear: rest };
  }

  /* ---------- Mes y día ---------- */
  function spaMonthDay(year, dayOfYear) {
    let month = 0, rest = dayOfYear;
    while (rest >= daysInMonth(year, month)) { rest -= daysInMonth(year, month); month++; }
    return { month, day: rest + 1 };
  }

  /* ---------- Hora, minutos, segundos SPA ---------- */
  function spaTimeOfDay(elapsedConvMs, dayIndex) {
    const convIntoDay = elapsedConvMs - dayIndex * SPA_DAY_CONV_MS;
    let spaMs = convToSpa(convIntoDay);                         // 0 .. 86 400 000 ms SPA
    spaMs = Math.min(Math.max(spaMs, 0), MS_PER_DAY);
    let total = Math.floor(spaMs + 1e-6);                       // tolerancia de coma flotante
    if (total >= MS_PER_DAY) total = MS_PER_DAY - 1;
    return {
      hours: Math.floor(total / MS_PER_HOUR),
      minutes: Math.floor(total / MS_PER_MINUTE) % 60,
      seconds: Math.floor(total / MS_PER_SECOND) % 60,
      millis: total % 1000,
      fractionOfDay: spaMs / MS_PER_DAY,
    };
  }

  /* ---------- Estado completo ---------- */
  function computeSpa(tsMs, offsetMs = 0) {
    const elapsed = elapsedSinceEpochMs(tsMs, offsetMs);
    const dayIndex = spaDayIndex(elapsed);
    const { year, dayOfYear } = spaYearFromDayIndex(dayIndex);
    const { month, day } = spaMonthDay(year, dayOfYear);
    return {
      year, month, monthName: MONTHS[month], day,
      dayOfYear: dayOfYear + 1, yearLength: daysInYear(year), leap: isLeapYear(year),
      dayIndex, daysElapsed: spaDaysElapsed(elapsed),
      ...spaTimeOfDay(elapsed, dayIndex),
    };
  }

  /* ---------- UTC <-> hora local (Intl) ---------- */
  const fmtCache = {};
  function getTimeZoneOffsetMs(tsMs, timeZone) {
    const fmt = fmtCache[timeZone] || (fmtCache[timeZone] = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
    }));
    const p = {};
    for (const { type, value } of fmt.formatToParts(new Date(tsMs))) p[type] = value;
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return asUtc - Math.floor(tsMs / 1000) * 1000;
  }
  /** Timestamp "de pared" local: mismo instante, desplazado por el offset de la zona. */
  const utcToLocalMs = (tsMs, timeZone) => tsMs + getTimeZoneOffsetMs(tsMs, timeZone);

  /* ---------- Formato ---------- */
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const formatOffset = (ms) => {
    const sign = ms < 0 ? '-' : '+', a = Math.abs(ms);
    return `${sign}${pad(Math.floor(a / MS_PER_HOUR))}:${pad(Math.floor(a / MS_PER_MINUTE) % 60)}`;
  };
  /** Duración convencional expresada en hh:mm:ss.mmm SPA. */
  const formatSpaDuration = (convMs) => {
    const sign = convMs < 0 ? '-' : '+';
    const t = Math.round(Math.abs(convToSpa(convMs)));
    return `${sign}${pad(Math.floor(t / MS_PER_HOUR))}:${pad(Math.floor(t / MS_PER_MINUTE) % 60)}:` +
      `${pad(Math.floor(t / 1000) % 60)}.${pad(t % 1000, 3)}`;
  };

  return {
    PI, MS_PER_DAY, MS_PER_HOUR, SPA_DAY_CONV_MS, EPOCH_MS, MONTHS,
    convToSpa, spaToConv, elapsedSinceEpochMs, spaDayIndex, spaDaysElapsed,
    isLeapYear, daysInYear, daysInMonth, spaYearFromDayIndex, spaMonthDay,
    spaTimeOfDay, computeSpa, getTimeZoneOffsetMs, utcToLocalMs,
    pad, formatOffset, formatSpaDuration,
  };
})();

/* ---------- Autodiagnóstico (también se ejecuta en la interfaz) ---------- */
function runSpaSelfTests(S = SPA) {
  const t = [];
  const ok = (name, cond) => t.push({ name, pass: !!cond });
  const at = (days, extraSpaMs = 0) => S.EPOCH_MS + days * S.SPA_DAY_CONV_MS + S.spaToConv(extraSpaMs);
  const eq = (s, y, m, d) => s.year === y && s.month === m && s.day === d;

  let s = S.computeSpa(S.EPOCH_MS);
  ok('EPOCH -> 0000-JAN-01 00:00:00.000', eq(s, 0, 0, 1) && s.hours + s.minutes + s.seconds + s.millis === 0);
  ok('YEAR 0000 IS LEAP (FEB 29)', eq(S.computeSpa(at(59, 1)), 0, 1, 29));
  ok('DAY 366 -> 0001-JAN-01', eq(S.computeSpa(at(366, 1)), 1, 0, 1));
  s = S.computeSpa(at(366) - 1);
  ok('YEAR BOUNDARY 0000-DEC-31 23:59:59.999', eq(s, 0, 11, 31) && s.hours === 23 && s.seconds === 59 && s.millis === 999);
  s = S.computeSpa(at(10, 5 * 3600000 + 7 * 60000 + 9500));
  ok('TIME 05:07:09.500', s.hours === 5 && s.minutes === 7 && s.seconds === 9 && s.millis === 500);
  ok('NON-LEAP 0100 / LEAP 0400', !S.isLeapYear(100) && S.isLeapYear(400) && !S.isLeapYear(1900));
  // Validación cruzada del calendario contra el motor gregoriano de Date
  let cross = true;
  for (let i = 0; i < 400; i++) {
    const n = Math.floor((i * 2654435761) % 900000);
    const ref = new Date(S.EPOCH_MS + n * S.MS_PER_DAY);
    const { year, dayOfYear } = S.spaYearFromDayIndex(n);
    const { month, day } = S.spaMonthDay(year, dayOfYear);
    if (ref.getUTCFullYear() !== year || ref.getUTCMonth() !== month || ref.getUTCDate() !== day) { cross = false; break; }
  }
  ok('CALENDAR CROSS-CHECK x400 vs GREGORIAN', cross);
  ok('TZ AR OFFSET = -03:00', S.getTimeZoneOffsetMs(Date.UTC(2026, 11, 17, 18), 'America/Argentina/Buenos_Aires') === -10800000);
  return t;
}

if (typeof module !== 'undefined') module.exports = { SPA, runSpaSelfTests };

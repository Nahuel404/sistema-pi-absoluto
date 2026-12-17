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


  /* ---------- Inversa: fecha SPA -> timestamp ---------- */
  function daysBeforeYear(y) {
    const c = Math.floor(y / 400);
    let d = c * DAYS_PER_400Y;
    for (let yy = c * 400; yy < y; yy++) d += daysInYear(yy);
    return d;
  }
  /** Índice de día SPA (0-based) para año, mes (0-11) y día (1-31). */
  function dayIndexFromSpaDate(y, m, d) {
    let n = daysBeforeYear(y);
    for (let i = 0; i < m; i++) n += daysInMonth(y, i);
    return n + d - 1;
  }
  const isValidSpaDate = (y, m, d) =>
    Number.isInteger(y) && y >= 0 && m >= 0 && m < 12 && d >= 1 && d <= daysInMonth(y, m);
  /** Timestamp UTC del instante SPA dado, en una zona con desplazamiento offsetMs. */
  function spaToTimestamp(y, m, d, h = 0, mi = 0, s = 0, ms = 0, offsetMs = 0) {
    const spaMsInDay = ((h * 60 + mi) * 60 + s) * 1000 + ms;
    return EPOCH_MS + dayIndexFromSpaDate(y, m, d) * SPA_DAY_CONV_MS + spaToConv(spaMsInDay) - offsetMs;
  }
  /** Igual que spaToTimestamp, resolviendo el desplazamiento de la zona horaria. */
  function spaToTimestampTz(y, m, d, h, mi, s, ms, timeZone) {
    if (!timeZone) return spaToTimestamp(y, m, d, h, mi, s, ms, 0);
    let ts = spaToTimestamp(y, m, d, h, mi, s, ms, 0);
    for (let i = 0; i < 2; i++) ts = spaToTimestamp(y, m, d, h, mi, s, ms, getTimeZoneOffsetMs(ts, timeZone));
    return ts;
  }

  /* ---------- Hora de pared convencional <-> timestamp ---------- */
  function utcMs(y, mo, d, h = 0, mi = 0, s = 0, ms = 0) {
    const t = new Date(0);
    t.setUTCFullYear(y, mo, d);
    t.setUTCHours(h, mi, s, ms);
    return t.getTime();
  }
  /** Fecha y hora de pared en una zona (o UTC si no hay zona) -> timestamp UTC. */
  function wallToTimestamp(y, mo, d, h, mi, s, ms, timeZone) {
    const base = utcMs(y, mo, d, h, mi, s, ms);
    if (!timeZone) return base;
    let ts = base - getTimeZoneOffsetMs(base, timeZone);
    ts = base - getTimeZoneOffsetMs(ts, timeZone);
    return ts;
  }
  /** Partes de pared de un timestamp en una zona (o UTC). */
  function wallParts(tsMs, timeZone) {
    const off = timeZone ? getTimeZoneOffsetMs(tsMs, timeZone) : 0;
    const t = new Date(tsMs + off);
    return { y: t.getUTCFullYear(), mo: t.getUTCMonth(), d: t.getUTCDate(), h: t.getUTCHours(),
      mi: t.getUTCMinutes(), s: t.getUTCSeconds(), ms: t.getUTCMilliseconds(), off };
  }

  /* ---------- Duraciones ---------- */
  const UNIT_MS = { d: MS_PER_DAY, h: MS_PER_HOUR, hs: MS_PER_HOUR, hr: MS_PER_HOUR, m: MS_PER_MINUTE,
    min: MS_PER_MINUTE, mins: MS_PER_MINUTE, s: MS_PER_SECOND, seg: MS_PER_SECOND, sec: MS_PER_SECOND, ms: 1 };
  /** "8h", "2h 30m", "1h30", "45min", "1.5d" -> ms. null si no es una duración. */
  function parseDuration(text) {
    const src = text.trim().toLowerCase().replace(/,/g, '.');
    if (!src) return null;
    const re = /(\d+(?:\.\d+)?)\s*(ms|mins?|min|hs|hr|seg|sec|d|h|m|s)?\s*/y;
    let total = 0, prevUnit = null, m;
    re.lastIndex = 0;
    while (re.lastIndex < src.length && (m = re.exec(src))) {
      let unit = m[2];
      if (!unit) {                                  // número suelto tras "h" = minutos ("1h30")
        if (prevUnit === 'h' || prevUnit === 'hs' || prevUnit === 'hr') unit = 'min';
        else if (prevUnit === 'm' || prevUnit === 'min') unit = 's';
        else return null;
      }
      total += parseFloat(m[1]) * UNIT_MS[unit];
      prevUnit = unit;
    }
    return re.lastIndex === src.length && prevUnit ? total : null;
  }
  /** ms -> "[Nd ]HH:MM:SS.mmm" */
  function formatDuration(msIn, withMs = true) {
    const neg = msIn < 0;
    let t = Math.round(Math.abs(msIn));
    const d = Math.floor(t / MS_PER_DAY); t -= d * MS_PER_DAY;
    const out = `${d ? d + 'd ' : ''}${pad(Math.floor(t / MS_PER_HOUR))}:${pad(Math.floor(t / MS_PER_MINUTE) % 60)}:` +
      `${pad(Math.floor(t / 1000) % 60)}${withMs ? '.' + pad(t % 1000, 3) : ''}`;
    return (neg ? '-' : '') + out;
  }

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
    MS_PER_MINUTE, MS_PER_SECOND,
    daysBeforeYear, dayIndexFromSpaDate, isValidSpaDate, spaToTimestamp, spaToTimestampTz,
    utcMs, wallToTimestamp, wallParts, parseDuration, formatDuration,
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
  // Inversa: fecha SPA -> timestamp -> fecha SPA (ida y vuelta)
  let round = true;
  for (let i = 0; i < 300; i++) {
    const ts = S.EPOCH_MS + i * 2.1e11 + i * 7777 + 12345;
    const a = S.computeSpa(ts, 0);
    const back = S.spaToTimestamp(a.year, a.month, a.day, a.hours, a.minutes, a.seconds, a.millis, 0);
    if (!(back <= ts + 1e-3 && ts - back < Math.PI + 1e-3)) { round = false; break; }
  }
  ok('INVERSE SPA->TIMESTAMP ROUND-TRIP x300', round);
  ok('AR WALL 24/12 21:00 = 25/12 00:00Z',
    S.wallToTimestamp(2026, 11, 24, 21, 0, 0, 0, 'America/Argentina/Buenos_Aires') === Date.UTC(2026, 11, 25, 0));
  ok('DURATION 8h / 1h30 / 2h 30m PARSE',
    S.parseDuration('8h') === 28800000 && S.parseDuration('1h30') === 5400000 && S.parseDuration('2h 30m') === 9000000 && S.parseDuration('8') === null);
  return t;
}

/* ==========================================================================
 * Intérprete del conversor. Función pura: (texto, ahora, zona) -> resultado.
 * Resultado: { kind, rows: [[etiqueta, valor]], copy, error }
 * ========================================================================== */
function interpretSpaCommand(raw, nowMs, homeTz = 'America/Argentina/Buenos_Aires', S = SPA) {
  const { pad } = S;
  const input = raw.trim().replace(/\s+/g, ' ');
  const lower = input.toLowerCase();
  if (!input) return { kind: 'empty', rows: [] };

  const zoneOf = (flag) => (flag && /^(utc|z|gmt)$/i.test(flag) ? null : homeTz);
  const zoneTag = (tz, ts) => (tz ? `AR (${S.formatOffset(S.getTimeZoneOffsetMs(ts, tz))})` : 'UTC');
  const spaStamp = (sp) => `${pad(sp.year, 6)} ${sp.monthName} ${pad(sp.day)} ${pad(sp.hours)}:${pad(sp.minutes)}:${pad(sp.seconds)}.${pad(sp.millis, 3)}`;
  const wallStamp = (ts, tz, withMs = false) => {
    const p = S.wallParts(ts, tz);
    return `${p.y}-${pad(p.mo + 1)}-${pad(p.d)} ${pad(p.h)}:${pad(p.mi)}:${pad(p.s)}${withMs ? '.' + pad(p.ms, 3) : ''}`;
  };
  const relative = (ts) => {
    const dt = ts - nowMs;
    if (Math.abs(dt) < 500) return 'NOW';
    return (dt > 0 ? 'IN ' : 'AGO ') + S.formatDuration(Math.abs(dt), false);
  };
  const spaBoth = (ts) => {
    const ar = S.computeSpa(ts, S.getTimeZoneOffsetMs(ts, homeTz));
    const utc = S.computeSpa(ts, 0);
    return { ar, utc, rows: [['SPA AR', spaStamp(ar)], ['SPA UTC', spaStamp(utc)], ['vs NOW', relative(ts)]] };
  };
  const fromWall = (y, mo, d, h, mi, s, flag) => {
    const tz = zoneOf(flag);
    const ts = S.wallToTimestamp(y, mo, d, h, mi, s, 0, tz);
    const back = S.wallParts(ts, tz);
    if (!Number.isFinite(ts) || back.y !== y || back.mo !== mo || back.d !== d || h > 23 || mi > 59 || s > 59)
      return { kind: 'error', error: 'INVALID DATE OR TIME' };
    if (ts < S.EPOCH_MS) return { kind: 'error', error: 'BEFORE EPOCH (YEAR 0000)' };
    const b = spaBoth(ts);
    return { kind: 'date', rows: [['INPUT', `${wallStamp(ts, tz)} ${zoneTag(tz, ts)}`], ...b.rows],
      copy: `${spaStamp(tz ? b.ar : b.utc)} SPA-${tz ? 'AR' : 'UTC'}` };
  };

  // help
  if (/^(help|\?|ayuda|h)$/.test(lower)) return { kind: 'help', rows: [
    ['2026-12-24 21:00', 'DATE → SPA (AR)'],
    ['24/12/2026 21:00 utc', 'DATE → SPA (UTC INPUT)'],
    ['21:00', 'TODAY → SPA'],
    ['now', 'CURRENT INSTANT'],
    ['spa 646-01-01 07:30', 'SPA → DATE'],
    ['8h · 2h 30m · 45min', 'DURATION → SPA'],
    ['spa 3h', 'SPA DURATION → CONV'],
  ] };

  // now
  if (/^(now|ahora)$/.test(lower)) {
    const b = spaBoth(nowMs);
    return { kind: 'date', rows: [['INPUT', `${wallStamp(nowMs, homeTz)} ${zoneTag(homeTz, nowMs)}`], ...b.rows.slice(0, 2)],
      copy: `${spaStamp(b.ar)} SPA-AR` };
  }

  // spa ... -> fecha SPA a convencional, o duración SPA a convencional
  let m = lower.match(/^spa (\d{1,6})[-\/](\d{1,2})[-\/](\d{1,2})(?:[ t](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?(?: (utc|z|gmt|ar))?$/);
  if (m) {
    const [y, mo, d, h = 0, mi = 0, s = 0] = [m[1], m[2] - 1, m[3], m[4] || 0, m[5] || 0, m[6] || 0].map(Number);
    const ms = m[7] ? Number(m[7].padEnd(3, '0')) : 0;
    if (!S.isValidSpaDate(y, mo, d) || h > 23 || mi > 59 || s > 59) return { kind: 'error', error: 'INVALID SPA DATE OR TIME' };
    const tz = zoneOf(m[8]);
    const ts = S.spaToTimestampTz(y, mo, d, h, mi, s, ms, tz);
    if (!Number.isFinite(ts) || Math.abs(ts) > 8.64e15) return { kind: 'error', error: 'OUT OF RANGE' };
    return { kind: 'spa', rows: [
      ['INPUT', `SPA ${pad(y, 6)} ${S.MONTHS[mo]} ${pad(d)} ${pad(h)}:${pad(mi)}:${pad(s)}.${pad(ms, 3)} ${tz ? 'AR' : 'UTC'}`],
      ['DATE AR', `${wallStamp(ts, homeTz)} (${S.formatOffset(S.getTimeZoneOffsetMs(ts, homeTz))})`],
      ['DATE UTC', wallStamp(ts, null)],
      ['vs NOW', relative(ts)],
    ], copy: `${wallStamp(ts, homeTz)} AR` };
  }
  m = lower.match(/^spa (.+)$/);
  if (m) {
    const spaMs = S.parseDuration(m[1]);
    if (spaMs === null) return { kind: 'error', error: 'USE: spa YYYY-MM-DD [HH:MM] · spa 3h' };
    const conv = S.spaToConv(spaMs);
    return { kind: 'duration', rows: [
      ['INPUT', `${S.formatDuration(spaMs)} SPA`], ['CONV', S.formatDuration(conv)], ['RATIO', '× π']],
    copy: S.formatDuration(conv) };
  }

  // fecha ISO: 2026-12-24[ 21:00[:00]] [utc]
  m = lower.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ t](\d{1,2}):(\d{2})(?::(\d{2}))?)?(?: (utc|z|gmt|ar))?$/);
  if (m) return fromWall(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0), m[7]);
  // fecha argentina: 24/12/2026[ 21:00[:00]] [utc]
  m = lower.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?(?: (utc|z|gmt|ar))?$/);
  if (m) return fromWall(+m[3], m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0), m[7]);
  // sólo hora: hoy, en la zona indicada
  m = lower.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?: (utc|z|gmt|ar))?$/);
  if (m) {
    const today = S.wallParts(nowMs, zoneOf(m[4]));
    return fromWall(today.y, today.mo, today.d, +m[1], +m[2], +(m[3] || 0), m[4]);
  }
  // duración convencional
  const dur = S.parseDuration(lower);
  if (dur !== null) {
    const spa = S.convToSpa(dur);
    return { kind: 'duration', rows: [
      ['INPUT', `${S.formatDuration(dur)} CONV`], ['SPA', `${S.formatDuration(spa)} SPA`], ['RATIO', '÷ π']],
    copy: `${S.formatDuration(spa)} SPA` };
  }
  return { kind: 'error', error: 'UNRECOGNIZED INPUT · TYPE help' };
}

/* ---------- Próximos hitos SPA en una zona ---------- */
function upcomingSpa(nowMs, tz, S = SPA) {
  const cur = S.computeSpa(nowMs, tz ? S.getTimeZoneOffsetMs(nowMs, tz) : 0);
  const nextDayIdx = cur.dayIndex + 1;
  const { year: dy, dayOfYear: ddoy } = S.spaYearFromDayIndex(nextDayIdx);
  const nd = S.spaMonthDay(dy, ddoy);
  const nm = cur.month === 11 ? { y: cur.year + 1, m: 0 } : { y: cur.year, m: cur.month + 1 };
  return [
    { label: 'NEXT DAY', what: `${S.MONTHS[nd.month]} ${S.pad(nd.day)}`, ts: S.spaToTimestampTz(dy, nd.month, nd.day, 0, 0, 0, 0, tz) },
    { label: 'NEXT MONTH', what: `${S.MONTHS[nm.m]} 01`, ts: S.spaToTimestampTz(nm.y, nm.m, 1, 0, 0, 0, 0, tz) },
    { label: 'NEXT YEAR', what: `YEAR ${S.pad(cur.year + 1, 6)}`, ts: S.spaToTimestampTz(cur.year + 1, 0, 1, 0, 0, 0, 0, tz) },
  ];
}

if (typeof module !== 'undefined') module.exports = { SPA, runSpaSelfTests, interpretSpaCommand, upcomingSpa };

/* Generado desde src/app.jsx (Babel, preset react). No editar a mano. */
/* ==========================================================================
 * SPA TERMINAL — interfaz React. Todo el cálculo vive en SPA (core.js).
 * ========================================================================== */
const {
  useState,
  useEffect,
  useRef,
  useMemo
} = React;
const TZ_AR = 'America/Argentina/Buenos_Aires';
const W = 52; // ancho total de cada bloque en caracteres
const INNER = W - 2; // sin los bordes
const PAD = 2; // margen interno izquierdo
const TICK_MS = 50;
const {
  pad
} = SPA;

/* ---------- utilidades de texto ASCII ---------- */
const fit = (s, n) => s.length > n ? s.slice(0, n) : s.padEnd(n);
const leader = (label, value, width = INNER - PAD * 2) => `${label} ${'.'.repeat(Math.max(3, width - label.length - value.length - 2))} ${value}`;
const bar = (fraction, width) => {
  const n = Math.round(Math.min(1, Math.max(0, fraction)) * width);
  return '#'.repeat(n) + '.'.repeat(width - n);
};
const groupThousands = (x, decimals) => {
  const [i, d] = x.toFixed(decimals).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : '');
};
const spaTime = s => `${pad(s.hours)}:${pad(s.minutes)}:${pad(s.seconds)}.${pad(s.millis, 3)}`;

/* ---------- logotipo ASCII propio ---------- */
const LOGO = (() => {
  const cols = [[' ____________', '|__   __  __|', '   | |  | |', '   | |  | |', '   |_|  |_|'], [' ____', '/ ___|', '\\___ \\', ' ___) |', '|____/'], [' ____', '|  _ \\', '| |_) |', '|  __/', '|_|'], ['    _', '   / \\', '  / _ \\', ' / ___ \\', '/_/   \\_\\']];
  const widths = [16, 9, 9, 10];
  return cols[0].map((_, r) => cols.map((c, i) => c[r].padEnd(widths[i])).join('').trimEnd());
})();

/* ---------- Bloque delimitado por caracteres ASCII ---------- */
function Box({
  title,
  rows
}) {
  const hr = '+' + '-'.repeat(INNER) + '+';
  const titlePad = Math.floor((INNER - title.length) / 2);
  return /*#__PURE__*/React.createElement("pre", {
    className: "box"
  }, /*#__PURE__*/React.createElement("div", null, hr), /*#__PURE__*/React.createElement("div", null, "|", /*#__PURE__*/React.createElement("b", null, fit(' '.repeat(titlePad) + title, INNER)), "|"), /*#__PURE__*/React.createElement("div", null, hr), rows.map((row, i) => {
    const [text, cls] = Array.isArray(row) ? row : [row, ''];
    return /*#__PURE__*/React.createElement("div", {
      key: i
    }, "|", /*#__PURE__*/React.createElement("span", {
      className: cls
    }, fit(' '.repeat(PAD) + text, INNER)), "|");
  }), /*#__PURE__*/React.createElement("div", null, hr));
}

/* ---------- Bloques SPA (local / UTC) ---------- */
function spaRows(s, headLabel, headValue, zone, offsetMs) {
  const barW = INNER - PAD * 2 - 15;
  return ['', [leader(headLabel, headValue), 'hi'], leader('ZONE', zone), '', `YEAR: ${pad(s.year, 6)}`, `DATE: ${s.monthName} ${pad(s.day)}`, [`TIME: ${spaTime(s)}`, 'hi big'], '', `DOY : ${pad(s.dayOfYear, 3)}/${s.yearLength}      LEAP YEAR: ${s.leap ? 'YES' : 'NO'}`, `DAY  [${bar(s.fractionOfDay, barW)}] ${(s.fractionOfDay * 100).toFixed(2).padStart(6)}%`, leader('SHIFT vs SPA-UTC', `${SPA.formatSpaDuration(offsetMs)}`), ''];
}
function App() {
  const [now, setNow] = useState(() => Date.now());
  const ticks = useRef({
    count: 0,
    last: Date.now(),
    interval: TICK_MS
  });
  useEffect(() => {
    // Siempre se recalcula desde Date.now(): nunca se suman segundos al estado previo.
    const id = setInterval(() => {
      const t = Date.now();
      const k = ticks.current;
      k.interval = t - k.last;
      k.last = t;
      k.count++;
      setNow(t);
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);
  const tests = useMemo(() => runSpaSelfTests(SPA), []);
  const passed = tests.filter(t => t.pass).length;

  /* --- cálculo del instante actual --- */
  const offsetAr = SPA.getTimeZoneOffsetMs(now, TZ_AR);
  const spaAr = SPA.computeSpa(now, offsetAr);
  const spaUtc = SPA.computeSpa(now, 0);
  const conv = new Date(now);
  const convDate = `${conv.getUTCFullYear()}-${pad(conv.getUTCMonth() + 1)}-${pad(conv.getUTCDate())}`;
  const convTime = `${pad(conv.getUTCHours())}:${pad(conv.getUTCMinutes())}:${pad(conv.getUTCSeconds())}`;
  const arLocal = new Date(SPA.utcToLocalMs(now, TZ_AR));
  const arWall = `${pad(arLocal.getUTCHours())}:${pad(arLocal.getUTCMinutes())}:${pad(arLocal.getUTCSeconds())}`;
  const spinner = '|/-\\'[Math.floor(now / 200) % 4];
  const k = ticks.current;
  const synced = k.interval < TICK_MS * 4;
  const boxA = spaRows(spaAr, 'SPA LOCAL', `ARGENTINA (${SPA.formatOffset(offsetAr)})`, TZ_AR.toUpperCase(), offsetAr);
  const boxB = spaRows(spaUtc, 'SPA UNIVERSAL', 'UTC', 'ETC/UTC', 0);
  const boxC = ['', [leader('CONVENTIONAL TIME', 'UTC'), 'hi'], '', `DATE: ${convDate}`, [`TIME: ${convTime}`, 'hi big'], 'ZONE: UTC+00:00', '', leader('ARGENTINA WALL CLOCK', `${arWall} (${SPA.formatOffset(offsetAr)})`), leader('UNIX MS', String(now)), leader('EPOCH MS', String(SPA.EPOCH_MS)), ''];
  const boxK = ['', leader('PI', Math.PI.toFixed(15)), leader('1 SPA DAY', `${(24 * Math.PI).toFixed(12)} H`), leader('1 SPA HOUR', `${(60 * Math.PI).toFixed(12)} MIN`), leader('1 SPA MINUTE', `${(60 * Math.PI).toFixed(12)} S`), leader('1 SPA SECOND', `${Math.PI.toFixed(15)} S`), '', leader('ELAPSED SINCE EPOCH', 'SPA DAYS'), [`  ${groupThousands(spaUtc.daysElapsed, 9)}`, 'hi'], '', [leader(`SYNC [${spinner}]`, synced ? 'LOCKED' : 'DRIFT'), synced ? 'hi' : 'warn'], leader('SOURCE', 'LOCAL CLOCK / Date.now()'), leader('TICK', `${pad(k.count, 7)} @ ${pad(Math.min(k.interval, 999), 3)} MS`), leader('LAST UPDATE', conv.toISOString()), ''];
  const boxT = ['', ...tests.map(t => [`[${t.pass ? ' OK ' : 'FAIL'}] ${t.name}`, t.pass ? '' : 'warn']), '', [leader('RESULT', `${passed}/${tests.length} PASS`), passed === tests.length ? 'hi' : 'warn'], ''];
  return /*#__PURE__*/React.createElement("main", null, /*#__PURE__*/React.createElement("section", {
    className: "boot"
  }, ['> POWER ON SELF TEST ............. OK', '> LOADING CONSTANT PI (IEEE-754 DOUBLE) ..... OK', '> LINKING ABSOLUTE CHRONOMETER .......... OK', `> CALENDAR DIAGNOSTICS ......... ${passed}/${tests.length}`].map((l, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      animationDelay: `${i * 0.18}s`
    }
  }, l))), /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("pre", {
    className: "logo"
  }, LOGO.join('\n')), /*#__PURE__*/React.createElement("pre", {
    className: "meta"
  }, /*#__PURE__*/React.createElement("div", null, "SYSTEM:   ", /*#__PURE__*/React.createElement("b", null, "PI ABSOLUTE TIMEKEEPING")), /*#__PURE__*/React.createElement("div", null, "CONSTANT: \u03C0 = 3.141592653589793..."), /*#__PURE__*/React.createElement("div", null, "EPOCH:    YEAR 0000 / JAN 01 / 00:00:00 UTC"), /*#__PURE__*/React.createElement("div", null, "STATUS:   ", /*#__PURE__*/React.createElement("b", null, "OPERATIONAL"), " ", /*#__PURE__*/React.createElement("span", {
    className: "pulse"
  }, "\u25CF")), /*#__PURE__*/React.createElement("div", {
    className: "rule"
  }, '='.repeat(W)))), /*#__PURE__*/React.createElement("div", {
    className: "grid"
  }, /*#__PURE__*/React.createElement(Box, {
    title: "PI ABSOLUTE SYSTEM // NODE AR-01",
    rows: boxA
  }), /*#__PURE__*/React.createElement(Box, {
    title: "PI ABSOLUTE SYSTEM // NODE UTC-00",
    rows: boxB
  }), /*#__PURE__*/React.createElement(Box, {
    title: "REFERENCE // CONVENTIONAL TIME",
    rows: boxC
  }), /*#__PURE__*/React.createElement(Box, {
    title: "SYSTEM CONSTANTS",
    rows: boxK
  }), /*#__PURE__*/React.createElement(Box, {
    title: "CALENDAR SELF-TEST",
    rows: boxT
  })), /*#__PURE__*/React.createElement("pre", {
    className: "prompt"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rule"
  }, '-'.repeat(W)), /*#__PURE__*/React.createElement("div", null, "spa@pi-absolute:~$ monitor --live", /*#__PURE__*/React.createElement("span", {
    className: "cursor"
  }, "\u2588"))));
}
ReactDOM.createRoot(document.getElementById('root')).render( /*#__PURE__*/React.createElement(App, null));

/* Generado desde src/app.jsx (Babel, preset react). No editar a mano. */
/* ==========================================================================
 * SPA // CHRONOMETRIC ARRAY — interfaz React.
 * Todo el cálculo vive en SPA (spa-core.js). Aquí sólo se compone texto.
 * ========================================================================== */
const {
  useState,
  useEffect,
  useRef,
  useMemo
} = React;
const TZ_AR = 'America/Argentina/Buenos_Aires';
const W = 52; // ancho total de cada panel, en caracteres
const IN = W - 2; // ancho interior (sin bordes)
const PAD = 2; // margen interior
const TEXT_W = IN - PAD * 2; // ancho útil para contenido
const TICK_MS = 50;
const {
  pad
} = SPA;

/* ---------- texto: una fila es un string o una lista de [texto, clase] ---------- */
const norm = row => typeof row === 'string' ? [[row, '']] : row;
const len = segs => segs.reduce((n, [t]) => n + t.length, 0);
const dots = (label, value, cls = '') => [[label, 'dim'], [' ' + '·'.repeat(Math.max(2, TEXT_W - label.length - value.length - 2)) + ' ', 'rule'], [value, cls]];
const meter = (f, width) => {
  const n = Math.round(Math.min(1, Math.max(0, f)) * width);
  return '━'.repeat(n) + '┄'.repeat(width - n);
};
const thousands = (x, d) => {
  const [i, f] = x.toFixed(d).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
};
const spaClock = s => `${pad(s.hours)}:${pad(s.minutes)}:${pad(s.seconds)}.${pad(s.millis, 3)}`;

/* ---------- dígitos grandes en caracteres de caja (5 filas x 4 columnas) ---------- */
const DIGITS = {
  0: ['┌──┐', '│  │', '│  │', '│  │', '└──┘'],
  1: ['  ╷ ', '  │ ', '  │ ', '  │ ', '  ╵ '],
  2: ['╶──┐', '   │', '┌──┘', '│   ', '└──╴'],
  3: ['╶──┐', '   │', ' ──┤', '   │', '╶──┘'],
  4: ['╷  ╷', '│  │', '└──┤', '   │', '   ╵'],
  5: ['┌──╴', '│   ', '└──┐', '   │', '╶──┘'],
  6: ['┌──╴', '│   ', '├──┐', '│  │', '└──┘'],
  7: ['╶──┐', '   │', '   │', '   │', '   ╵'],
  8: ['┌──┐', '│  │', '├──┤', '│  │', '└──┘'],
  9: ['┌──┐', '│  │', '└──┤', '   │', '╶──┘'],
  ':': [' ', '•', ' ', '•', ' ']
};
function bigTime(text, tail) {
  const rows = ['', '', '', '', ''];
  [...text].forEach((ch, i) => DIGITS[ch].forEach((g, r) => {
    rows[r] += (i ? ' ' : '') + g;
  }));
  rows[0] += '  ' + tail[0];
  rows[4] += '  ' + tail[1];
  return rows;
}

/* ---------- logotipo ---------- */
const LOGO = [[['╺━━┳━━━━━━┳━━╸    ', 'hi'], ['SISTEMA PI ABSOLUTO', 'hi']], [['   ┃      ┃       ', 'hi'], ['─'.repeat(30), 'rule']], [['   ┃      ┃       ', 'hi'], ['CHRONOMETRIC ARRAY · REV 3.14', 'dim']], [['   ┃      ┃       ', 'hi'], ['ABSOLUTE TIME OBSERVATORY', 'dim']], [['  ━┛      ┗━━     ', 'hi'], ['NODE SET AR-01 / UTC-00', 'dim']]];

/* ---------- componentes ---------- */
function Line({
  segs
}) {
  return /*#__PURE__*/React.createElement("div", null, segs.map(([t, c], i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    className: c || undefined
  }, t)));
}
function Panel({
  code,
  title,
  right,
  foot,
  rows,
  order
}) {
  const head = `┌─ ${code} ${title} `;
  const fill = W - head.length - right.length - 4;
  const top = [['┌─ ', 'rule'], [code, 'dim'], [' ', ''], [title, 'hi'], [' ' + '─'.repeat(fill) + ' ', 'rule'], [right, 'dim'], [' ─┐', 'rule']];
  const bottom = [['└' + '─'.repeat(W - foot.length - 5) + ' ', 'rule'], [foot, 'dim'], [' ─┘', 'rule']];
  return /*#__PURE__*/React.createElement("pre", {
    className: "panel",
    style: {
      order: order ?? Number(code)
    }
  }, /*#__PURE__*/React.createElement(Line, {
    segs: top
  }), rows.map((row, i) => {
    if (row && row.el) {
      // fila con controles: { el, w (ancho en caracteres) }
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        className: row.cls
      }, /*#__PURE__*/React.createElement("span", {
        className: "rule"
      }, "\u2502"), ' '.repeat(PAD), row.el, ' '.repeat(Math.max(0, IN - PAD - row.w)), /*#__PURE__*/React.createElement("span", {
        className: "rule"
      }, "\u2502"));
    }
    const segs = norm(row);
    const rest = Math.max(0, IN - PAD - len(segs));
    return /*#__PURE__*/React.createElement(Line, {
      key: i,
      segs: [['│', 'rule'], [' '.repeat(PAD), ''], ...segs, [' '.repeat(rest), ''], ['│', 'rule']]
    });
  }), /*#__PURE__*/React.createElement(Line, {
    segs: bottom
  }));
}

/* ---------- anillo cronométrico: 24 horas SPA por vuelta ---------- */
function ringRows(ar, utc) {
  const R = 17,
    C = TEXT_W,
    cy = 8,
    cx = Math.floor(C / 2);
  const ry = 6,
    rx = ry * (1.32 / 0.6); // corrige el aspecto de la celda
  const g = Array.from({
    length: R
  }, () => Array.from({
    length: C
  }, () => [' ', '']));
  const put = (a, r, ch, cls) => {
    const x = Math.round(cx + Math.sin(a) * rx * r),
      y = Math.round(cy - Math.cos(a) * ry * r);
    if (y >= 0 && y < R && x >= 0 && x < C) g[y][x] = [ch, cls];
  };
  for (let i = 0; i < 360; i++) put(i / 360 * 2 * Math.PI, 1, '·', 'rule');
  for (let h = 0; h < 24; h++) put(h / 24 * 2 * Math.PI, 1, h % 6 ? '+' : '╋', h % 6 ? 'dim' : 'hi');
  [0, 6, 12, 18].forEach(h => {
    const a = h / 24 * 2 * Math.PI;
    const x = Math.round(cx + Math.sin(a) * rx * 1.3) - (h === 18 ? 1 : 0),
      y = Math.round(cy - Math.cos(a) * ry * 1.3);
    pad(h).split('').forEach((d, k) => {
      g[y][x + k] = [d, 'dim'];
    });
  });
  const hand = (f, ch, tip) => {
    const a = f * 2 * Math.PI;
    for (let r = 0.16; r < 0.78; r += 0.04) put(a, r, ch, 'hi');
    put(a, 0.86, tip, 'hi');
  };
  hand(utc.fractionOfDay, '·', 'U');
  hand(ar.fractionOfDay, '•', 'A');
  put((ar.seconds + ar.millis / 1000) / 60 * 2 * Math.PI, 1, '◆', 'hi');
  g[cy][cx] = ['╋', 'hi'];
  return g.map(row => row.reduce((segs, [ch, cls]) => {
    const last = segs[segs.length - 1];
    if (last && last[1] === cls) last[0] += ch;else segs.push([ch, cls]);
    return segs;
  }, []));
}

/* ---------- 07 CONVERTER: línea de comandos con resultado en vivo ---------- */
const STORE_KEY = 'spa.converter.v1';
const RESULT_ROWS = 8;
const HISTORY_ROWS = 4;
const clip = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
const loadStore = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch {
    return {};
  }
};
function useConverter() {
  const saved = useMemo(loadStore, []);
  const [input, setInput] = useState(saved.input ?? '');
  const [history, setHistory] = useState(Array.isArray(saved.history) ? saved.history.slice(0, 20) : []);
  const [status, setStatus] = useState('READY');
  const cursor = useRef(-1);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        input,
        history
      }));
    } catch {/* sin almacenamiento */}
  }, [input, history]);
  return {
    input,
    setInput,
    history,
    setHistory,
    status,
    setStatus,
    cursor
  };
}
function converterRows(c, now, inputRef) {
  const result = interpretSpaCommand(c.input, now, TZ_AR);
  const wall = SPA.wallParts(now, TZ_AR);
  const nextYear = SPA.computeSpa(now, SPA.getTimeZoneOffsetMs(now, TZ_AR)).year + 1;
  const presets = [['DATE→SPA', `${wall.y}-${pad(wall.mo + 1)}-${pad(wall.d)} ${pad(wall.h)}:${pad(wall.mi)}`], ['SPA→DATE', `spa ${nextYear}-01-01`], ['DURATION', '8h'], ['HELP', 'help']];
  const fill = text => {
    c.setInput(text);
    c.cursor.current = -1;
    inputRef.current?.focus();
  };
  const commit = () => {
    if (!result || result.kind === 'empty' || result.kind === 'error' || result.kind === 'help') return;
    const entry = {
      cmd: c.input.trim(),
      out: result.copy || ''
    };
    c.setHistory(h => [entry, ...h.filter(e => e.cmd !== entry.cmd)].slice(0, 20));
    c.cursor.current = -1;
  };
  const onKeyDown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Escape') {
      c.setInput('');
      c.cursor.current = -1;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (!c.history.length) return;
      e.preventDefault();
      const next = Math.max(-1, Math.min(c.history.length - 1, c.cursor.current + (e.key === 'ArrowUp' ? 1 : -1)));
      c.cursor.current = next;
      c.setInput(next < 0 ? '' : c.history[next].cmd);
    }
  };
  const copy = () => {
    if (!result?.copy) return;
    commit();
    const done = msg => {
      c.setStatus(msg);
      setTimeout(() => c.setStatus('READY'), 1400);
    };
    try {
      navigator.clipboard.writeText(result.copy).then(() => done('COPIED'), () => done('COPY BLOCKED'));
    } catch {
      done('COPY BLOCKED');
    }
  };

  /* --- filas --- */
  const btnRow = {
    w: presets.reduce((n, [l]) => n + l.length + 2, 0) + (presets.length - 1) * 2,
    el: presets.map(([label, text], i) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: label
    }, i ? '  ' : '', /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "btn",
      onClick: () => fill(text)
    }, "[", label, "]")))
  };
  const inputRow = {
    w: TEXT_W,
    cls: 'cmdrow',
    el: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
      className: "pm"
    }, "\u203A "), /*#__PURE__*/React.createElement("span", {
      className: "cmdbox",
      style: {
        width: `${TEXT_W - 2}ch`
      }
    }, /*#__PURE__*/React.createElement("input", {
      ref: inputRef,
      id: "spa-cmd",
      className: "cmd",
      value: c.input,
      onKeyDown: onKeyDown,
      onChange: e => {
        c.setInput(e.target.value);
        c.cursor.current = -1;
      },
      placeholder: "date \xB7 spa date \xB7 duration \xB7 help",
      "aria-label": "Converter command",
      autoComplete: "off",
      autoCorrect: "off",
      autoCapitalize: "off",
      spellCheck: false,
      enterKeyHint: "done"
    })))
  };
  let out = [];
  if (result.kind === 'empty') out = [[['TYPE A COMMAND OR PICK A MODE ABOVE', 'dim']], [['PRESS / TO FOCUS · ENTER SAVES · ↑↓ HISTORY', 'dim']]];else if (result.kind === 'error') out = [[['ERR ', 'hi'], [result.error, '']]];else if (result.kind === 'help') out = result.rows.map(([a, b]) => [[a.padEnd(22), 'hi'], [b, 'dim']]);else out = result.rows.map(([a, b], i) => [[a.padEnd(10), 'dim'], [clip(b, TEXT_W - 10), i === 1 ? 'hi' : '']]);
  while (out.length < RESULT_ROWS) out.push('');
  const copyLabel = '[COPY]';
  const copyRow = {
    w: TEXT_W,
    el: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
      className: "dim"
    }, "HISTORY"), ' '.repeat(TEXT_W - 7 - copyLabel.length), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "btn",
      disabled: !result.copy,
      onClick: copy
    }, copyLabel))
  };
  const hist = c.history.slice(0, HISTORY_ROWS).map(h => {
    const text = clip(`› ${h.cmd}${h.out ? '  → ' + h.out : ''}`, TEXT_W);
    return {
      w: text.length,
      el: /*#__PURE__*/React.createElement("button", {
        type: "button",
        className: "btn hist",
        onClick: () => fill(h.cmd)
      }, text)
    };
  });
  if (!hist.length) hist.push([['NO ENTRIES YET', 'dim']]);
  while (hist.length < HISTORY_ROWS) hist.push('');
  const foot = result.kind === 'error' ? 'INPUT ERROR' : c.status;
  return {
    rows: ['', btnRow, '', inputRow, [['┄'.repeat(TEXT_W), 'rule']], ...out, '', copyRow, ...hist, ''],
    foot
  };
}

/* ---------- 08 UPCOMING: próximos hitos SPA (AR) con cuenta regresiva ---------- */
function upcomingRows(now) {
  const rows = [''];
  upcomingSpa(now, TZ_AR).forEach((u, i) => {
    const left = [[u.label.padEnd(11), 'dim'], [u.what, 'hi']];
    const right = [['T- ', 'dim'], [SPA.formatDuration(u.ts - now, false), 'hi']];
    const gap = TEXT_W - len(left) - len(right);
    const p = SPA.wallParts(u.ts, TZ_AR);
    if (i) rows.push('');
    rows.push([...left, [' '.repeat(Math.max(1, gap)), ''], ...right]);
    rows.push([[' '.repeat(11) + 'AT ', 'dim'], [`${p.y}-${pad(p.mo + 1)}-${pad(p.d)} ${pad(p.h)}:${pad(p.mi)}:${pad(p.s)}`, ''], [' AR', 'dim']]);
  });
  rows.push('', [['COUNTDOWN IN CONVENTIONAL TIME', 'dim']], '');
  return rows;
}

/* ---------- panel SPA (local o UTC) ---------- */
function spaRows(s, zone, shiftMs) {
  const meterW = TEXT_W - 15;
  return ['', ...bigTime(`${pad(s.hours)}:${pad(s.minutes)}:${pad(s.seconds)}`, ['SPA', '.' + pad(s.millis, 3)]).map(r => [[r, 'big']]), '', [['YEAR ', 'dim'], [pad(s.year, 6), 'hi'], ['   DATE ', 'dim'], [`${s.monthName} ${pad(s.day)}`, 'hi'], ['   DOY ', 'dim'], [pad(s.dayOfYear, 3), 'hi'], [`/${s.yearLength}`, 'dim']], [['CYCLE ', 'dim'], [meter(s.fractionOfDay, meterW), ''], [' ' + (s.fractionOfDay * 100).toFixed(2).padStart(6) + '%', 'hi']], '', dots('ZONE', zone), dots('SHIFT vs SPA-UTC', SPA.formatSpaDuration(shiftMs) + ' SPA'), dots('LEAP YEAR', s.leap ? 'YES' : 'NO'), ''];
}

/* ---------- motor de fallas: aberración cromática irregular ----------
 * Intervalos con distribución exponencial (sin ritmo predecible), ráfagas
 * ocasionales, fallas locales (un panel) o globales y, rara vez, una falla mayor.
 * Sólo toca variables CSS; se apaga con prefers-reduced-motion o pestaña oculta. */
function startGlitchEngine(root) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const VARS = ['--cax', '--cay', '--jx'];
  let timer;
  const set = (el, x, y, j) => {
    el.style.setProperty('--cax', `${x.toFixed(3)}em`);
    el.style.setProperty('--cay', `${y.toFixed(3)}em`);
    el.style.setProperty('--jx', `${j}px`);
  };
  const clear = el => VARS.forEach(v => el.style.removeProperty(v));
  function schedule() {
    const delay = Math.random() < 0.25 ? rnd(80, 700) // réplica: falla en ráfaga
    : 700 - Math.log(1 - Math.random()) * 6000; // espera exponencial, media ~6,7 s
    timer = setTimeout(burst, delay);
  }
  function burst() {
    if (reduce.matches || document.hidden) return schedule();
    const panels = root.querySelectorAll('.panel');
    const major = Math.random() < 0.07;
    const target = !major && Math.random() < 0.45 && panels.length ? panels[Math.floor(Math.random() * panels.length)] : root;
    const frames = Math.round(major ? rnd(5, 11) : rnd(1, 5));
    const amp = major ? rnd(0.3, 0.45) : rnd(0.08, 0.24);
    let i = 0;
    (function step() {
      if (i++ >= frames) {
        clear(target);
        return schedule();
      }
      set(target, rnd(-amp, amp), Math.random() < 0.3 ? rnd(-amp / 3, amp / 3) : 0, Math.random() < (major ? 0.6 : 0.12) ? Math.round(rnd(-3, 3)) : 0);
      timer = setTimeout(step, rnd(22, 95));
    })();
  }
  schedule();
  return () => {
    clearTimeout(timer);
    clear(root);
    root.querySelectorAll('.panel').forEach(clear);
  };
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
      const t = Date.now(),
        k = ticks.current;
      k.interval = t - k.last;
      k.last = t;
      k.count++;
      setNow(t);
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);
  const mainRef = useRef(null);
  useEffect(() => startGlitchEngine(mainRef.current), []);
  const converter = useConverter();
  const inputRef = useRef(null);
  useEffect(() => {
    const onKey = e => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const tests = useMemo(() => runSpaSelfTests(SPA), []);
  const passed = tests.filter(t => t.pass).length;
  const allPass = passed === tests.length;

  /* --- instante actual --- */
  const offAr = SPA.getTimeZoneOffsetMs(now, TZ_AR);
  const ar = SPA.computeSpa(now, offAr);
  const utc = SPA.computeSpa(now, 0);
  const d = new Date(now);
  const convDate = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const convTime = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  const wall = new Date(SPA.utcToLocalMs(now, TZ_AR));
  const wallTime = `${pad(wall.getUTCHours())}:${pad(wall.getUTCMinutes())}:${pad(wall.getUTCSeconds())}`;
  const k = ticks.current;
  const synced = k.interval < TICK_MS * 4;
  const spin = '|/-\\'[Math.floor(now / 200) % 4];
  const ringPanel = ['', ...ringRows(ar, utc), '', [['A ', 'hi'], ['• ', 'hi'], ['SPA-AR  ', 'dim'], [spaClock(ar), 'hi'], ['   U ', 'hi'], ['· ', 'hi'], ['SPA-UTC', 'dim']], [['◆ ', 'hi'], ['SECOND SWEEP (AR) · 1 REV = 60 SPA S', 'dim']], ''];
  const convPanel = ['', [['DATE ', 'dim'], [convDate, 'hi'], ['    TIME ', 'dim'], [convTime, 'hi'], [' UTC', 'dim']], '', dots('ZONE', 'UTC+00:00'), dots('ARGENTINA WALL CLOCK', `${wallTime} (${SPA.formatOffset(offAr)})`), dots('UNIX MS', String(now)), dots('EPOCH MS', String(SPA.EPOCH_MS)), ''];
  const constPanel = ['', dots('PI', Math.PI.toFixed(15), 'hi'), dots('1 SPA DAY', `${(24 * Math.PI).toFixed(12)} H`), dots('1 SPA HOUR', `${(60 * Math.PI).toFixed(12)} MIN`), dots('1 SPA MINUTE', `${(60 * Math.PI).toFixed(12)} S`), dots('1 SPA SECOND', `${Math.PI.toFixed(15)} S`), '', [['ELAPSED SINCE EPOCH', 'dim']], [[thousands(utc.daysElapsed, 9), 'big'], [' SPA DAYS', 'dim']], '', dots(`SYNC [${spin}]`, synced ? 'LOCKED' : 'DRIFT', 'hi'), dots('SOURCE', 'LOCAL CLOCK / Date.now()'), dots('TICK', `${pad(k.count, 7)} @ ${pad(Math.min(k.interval, 999), 3)} MS`), dots('LAST UPDATE', d.toISOString()), ''];
  const diagPanel = ['', ...tests.map(t => [[t.pass ? '[ OK ] ' : '[FAIL] ', t.pass ? 'dim' : 'hi'], [t.name, '']]), '', dots('RESULT', `${passed}/${tests.length} PASS`, 'hi'), ''];
  const conv = converterRows(converter, now, inputRef);
  return /*#__PURE__*/React.createElement("main", {
    ref: mainRef
  }, /*#__PURE__*/React.createElement("pre", {
    className: "boot"
  }, ['SPA-BIOS 3.14 · COLD START', 'LOAD CONSTANT π (IEEE-754 BINARY64) ......... OK', 'LINK ABSOLUTE CHRONOMETER ................... OK', `CALENDAR DIAGNOSTICS ........................ ${passed}/${tests.length}`].map((l, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      animationDelay: `${i * 0.16}s`
    }
  }, l))), /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("pre", {
    className: "logo"
  }, LOGO.map((segs, i) => /*#__PURE__*/React.createElement(Line, {
    key: i,
    segs: segs
  }))), /*#__PURE__*/React.createElement("pre", {
    className: "meta"
  }, /*#__PURE__*/React.createElement(Line, {
    segs: [['SYSTEM:   ', 'dim'], ['PI ABSOLUTE TIMEKEEPING', 'hi']]
  }), /*#__PURE__*/React.createElement(Line, {
    segs: [['CONSTANT: ', 'dim'], ['π = 3.141592653589793...', '']]
  }), /*#__PURE__*/React.createElement(Line, {
    segs: [['EPOCH:    ', 'dim'], ['YEAR 0000 / JAN 01 / 00:00:00 UTC', '']]
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "dim"
  }, "STATUS:   "), /*#__PURE__*/React.createElement("span", {
    className: "hi"
  }, "OPERATIONAL"), " ", /*#__PURE__*/React.createElement("span", {
    className: "pulse"
  }, "\u25CF")))), /*#__PURE__*/React.createElement("div", {
    className: "grid"
  }, /*#__PURE__*/React.createElement("div", {
    className: "col"
  }, /*#__PURE__*/React.createElement(Panel, {
    code: "01",
    order: 1,
    title: "SPA LOCAL",
    right: `ARGENTINA ${SPA.formatOffset(offAr)}`,
    foot: "NODE AR-01",
    rows: spaRows(ar, TZ_AR.toUpperCase(), offAr)
  }), /*#__PURE__*/React.createElement(Panel, {
    code: "07",
    order: 3,
    title: "CONVERTER",
    right: "INPUT TZ AR -03:00",
    foot: conv.foot,
    rows: conv.rows
  }), /*#__PURE__*/React.createElement(Panel, {
    code: "03",
    order: 5,
    title: "CHRONO-RING",
    right: "24 SPA H / REV",
    foot: "POLAR VIEW",
    rows: ringPanel
  }), /*#__PURE__*/React.createElement(Panel, {
    code: "04",
    order: 6,
    title: "REFERENCE",
    right: "GREGORIAN / UTC",
    foot: "CONVENTIONAL",
    rows: convPanel
  })), /*#__PURE__*/React.createElement("div", {
    className: "col"
  }, /*#__PURE__*/React.createElement(Panel, {
    code: "02",
    order: 2,
    title: "SPA UNIVERSAL",
    right: "UTC +00:00",
    foot: "NODE UTC-00",
    rows: spaRows(utc, 'ETC/UTC', 0)
  }), /*#__PURE__*/React.createElement(Panel, {
    code: "08",
    order: 4,
    title: "UPCOMING",
    right: "SPA-AR EPOCHS",
    foot: "T-MINUS",
    rows: upcomingRows(now)
  }), /*#__PURE__*/React.createElement(Panel, {
    code: "05",
    order: 7,
    title: "SYSTEM CONSTANTS",
    right: "BINARY64",
    foot: synced ? 'SYNC OK' : 'SYNC LOST',
    rows: constPanel
  }), /*#__PURE__*/React.createElement(Panel, {
    code: "06",
    order: 8,
    title: "DIAGNOSTICS",
    right: `${passed}/${tests.length}`,
    foot: allPass ? 'ALL NOMINAL' : 'FAULT',
    rows: diagPanel
  }))), /*#__PURE__*/React.createElement("pre", {
    className: "prompt"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rule"
  }, '─'.repeat(W)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "dim"
  }, "spa@observatory:~$ "), "monitor --live", /*#__PURE__*/React.createElement("span", {
    className: "cursor"
  }, "\u2588"))));
}
ReactDOM.createRoot(document.getElementById('root')).render( /*#__PURE__*/React.createElement(App, null));

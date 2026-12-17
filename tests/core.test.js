// Ejecutar con: node tests/core.test.js
const { SPA, runSpaSelfTests } = require('../spa-core.js');
const results = runSpaSelfTests(SPA);
for (const r of results) console.log(`[${r.pass ? ' OK ' : 'FAIL'}] ${r.name}`);
const failed = results.filter((r) => !r.pass).length;
console.log(failed ? `${failed} FAILED` : `${results.length}/${results.length} PASS`);
process.exit(failed ? 1 : 0);

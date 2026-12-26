#!/usr/bin/env node
/**
 * CI / local parity guard for BahiHisab i18n JSON resources.
 * Fails if any key present in `hi-Latn.json` (default source of truth)
 * is missing or has mismatched {{interpolation}} vars in `en.json` or `hi.json`.
 */
const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(__dirname, '..', 'src', 'core', 'i18n', 'locales');
const BASE_LOCALE = 'hi-Latn';
const TARGET_LOCALES = fs
  .readdirSync(LOCALES_DIR)
  .filter((f) => f.endsWith('.json') && f !== `${BASE_LOCALE}.json`)
  .map((f) => f.replace(/\.json$/, ''));

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      flatten(v, key, out);
    } else {
      out[key] = String(v);
    }
  }
  return out;
}

function getVars(str) {
  return [...str.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort().join(',');
}

const base = flatten(JSON.parse(fs.readFileSync(path.join(LOCALES_DIR, `${BASE_LOCALE}.json`), 'utf8')));
const baseKeys = Object.keys(base);
let errors = 0;

for (const loc of TARGET_LOCALES) {
  const target = flatten(JSON.parse(fs.readFileSync(path.join(LOCALES_DIR, `${loc}.json`), 'utf8')));
  for (const key of baseKeys) {
    if (!(key in target)) {
      console.error(`[i18n] Missing key "${key}" in ${loc}.json`);
      errors++;
      continue;
    }
    if (getVars(base[key]) !== getVars(target[key])) {
      console.error(`[i18n] Interpolation mismatch on "${key}" in ${loc}.json (${getVars(base[key])} vs ${getVars(target[key])})`);
      errors++;
    }
  }
  for (const key of Object.keys(target)) {
    if (!(key in base)) {
      console.warn(`[i18n] Extra key "${key}" in ${loc}.json (not in ${BASE_LOCALE}.json)`);
    }
  }
}

if (errors > 0) {
  console.error(`\n[i18n] FAILED with ${errors} error(s).`);
  process.exit(1);
}
console.log(`[i18n] OK — ${baseKeys.length} keys matched across [${BASE_LOCALE}, ${TARGET_LOCALES.join(', ')}].`);

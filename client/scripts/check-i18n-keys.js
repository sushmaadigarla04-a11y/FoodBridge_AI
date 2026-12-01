import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const localesDir = path.resolve(__dirname, '../src/locales');
const srcDir = path.resolve(__dirname, '../src');
const languages = ['en', 'te', 'ta', 'hi'];

function loadJson(lang) {
  const filePath = path.join(localesDir, `${lang}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function flattenKeys(obj, prefix = '') {
  let result = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value, fullKey));
    } else {
      result[fullKey] = value;
    }
  }
  return result;
}

function extractPlaceholders(str) {
  if (typeof str !== 'string') return [];
  const matches = str.match(/\{\{([a-zA-Z0-9_]+)\}\}/g) || [];
  return matches.map(m => m.replace(/[\{\}]/g, '')).sort();
}

console.log('Running i18n key comparison across en, te, ta, hi...');

const data = {};
const flat = {};

for (const lang of languages) {
  data[lang] = loadJson(lang);
  flat[lang] = flattenKeys(data[lang]);
}

const enFlat = flat['en'];
const enKeys = Object.keys(enFlat).sort();
let hasErrors = false;

for (const lang of languages) {
  if (lang === 'en') continue;
  const langFlat = flat[lang];
  const langKeys = Object.keys(langFlat).sort();

  const missing = enKeys.filter(k => !(k in langFlat));
  const extra = langKeys.filter(k => !(k in enFlat));

  if (missing.length > 0) {
    console.error(`[FAIL] ${lang}.json is missing ${missing.length} keys:`, missing.slice(0, 10));
    hasErrors = true;
  }

  if (extra.length > 0) {
    console.error(`[FAIL] ${lang}.json has ${extra.length} extra keys:`, extra.slice(0, 10));
    hasErrors = true;
  }

  // Check empty values and interpolation placeholders
  for (const key of enKeys) {
    if (key in langFlat) {
      const val = langFlat[key];
      if (typeof val === 'string' && val.trim() === '') {
        console.error(`[FAIL] ${lang}.json has empty value for key: ${key}`);
        hasErrors = true;
      }
      const enPlaceholders = extractPlaceholders(enFlat[key]);
      const langPlaceholders = extractPlaceholders(val);
      if (JSON.stringify(enPlaceholders) !== JSON.stringify(langPlaceholders)) {
        console.error(`[FAIL] ${lang}.json placeholder mismatch for key: ${key}. Expected [${enPlaceholders}], got [${langPlaceholders}]`);
        hasErrors = true;
      }
    }
  }
}

// Check that code does not use missing keys
function scanDir(dir) {
  let files = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name);
    if (f.isDirectory()) {
      if (f.name !== 'node_modules' && f.name !== 'dist' && f.name !== 'locales') {
        files = files.concat(scanDir(full));
      }
    } else if (f.isFile() && (f.name.endsWith('.tsx') || f.name.endsWith('.ts'))) {
      files.push(full);
    }
  }
  return files;
}

const codeFiles = scanDir(srcDir);
const tRegex = /\bt\(\s*['"]([a-zA-Z0-9_.]+)['"]/g;
const missingInCode = new Set();

for (const file of codeFiles) {
  const content = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = tRegex.exec(content)) !== null) {
    const key = match[1];
    if (!enFlat[key]) {
      missingInCode.add(`${key} in ${path.relative(srcDir, file)}`);
    }
  }
}

if (missingInCode.size > 0) {
  console.error(`[FAIL] Found ${missingInCode.size} translation keys used in code that are missing from en.json:`);
  for (const m of Array.from(missingInCode).slice(0, 20)) {
    console.error(`  - ${m}`);
  }
  hasErrors = true;
}

if (hasErrors) {
  console.error('[FAIL] i18n check failed!');
  process.exit(1);
} else {
  console.log(`[PASS] All 4 locale files matched perfectly! Total keys: ${enKeys.length}`);
  console.log('[PASS] All keys referenced in code exist in translation files.');
}

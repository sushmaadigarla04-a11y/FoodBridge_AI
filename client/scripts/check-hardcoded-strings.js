import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.resolve(__dirname, '../src');

function checkFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const issues = [];

  // Exclude test files, legal pages (which contain statutory clauses), styles, locales
  if (
    filePath.includes('.test.') ||
    filePath.includes('locales') ||
    filePath.includes('styles') ||
    filePath.includes('PrivacyPage.tsx') ||
    filePath.includes('TermsPage.tsx')
  ) {
    return issues;
  }

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
      return;
    }
    
    // Check for raw text between tags: >Some English Text<
    const jsxTextRegex = />([A-Za-z]{3,}[^<>{}]*)</g;
    let match;
    while ((match = jsxTextRegex.exec(line)) !== null) {
      const text = match[1].trim();
      const allowed = [
        'FoodBridge',
        'OTP',
        'kg',
        'km',
        'MB',
        'JPG',
        'PNG',
        'WebP',
        'ETA',
        'NGO',
        'FSSAI',
        'Camera',
        'Demo Logins',
        'Donor:',
        'NGO:',
        'Driver:',
        'Admin:',
        'OpenStreetMap',
      ];
      if (!allowed.some(a => text.includes(a)) && !text.startsWith('{') && text.length > 2) {
        issues.push({ line: index + 1, text });
      }
    }
  });

  return issues;
}

function scanDir(dir) {
  let allIssues = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist') {
        allIssues = allIssues.concat(scanDir(fullPath));
      }
    } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
      const issues = checkFile(fullPath);
      if (issues.length > 0) {
        allIssues.push({ file: fullPath, issues });
      }
    }
  }
  return allIssues;
}

console.log('Scanning src directory for untranslated JSX text...');
const results = scanDir(srcDir);

if (results.length > 0) {
  console.warn(`[WARNING] Found potential untranslated strings in ${results.length} files:`);
  for (const r of results) {
    console.warn(`File: ${r.file}`);
    r.issues.forEach(i => console.warn(`  Line ${i.line}: "${i.text}"`));
  }
} else {
  console.log('[PASS] No hardcoded untranslated JSX text found.');
}

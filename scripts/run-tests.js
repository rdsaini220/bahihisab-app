#!/usr/bin/env node

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const outDir = path.join(projectRoot, '.tmp-test');
const compiledTestsDir = path.join(outDir, 'tests');

function collectTestFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTestFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.test.js')) {
      files.push(full);
    }
  }
  return files.sort();
}

const tscBin = path.join(
  projectRoot,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'tsc.cmd' : 'tsc'
);

try {
  fs.rmSync(outDir, { recursive: true, force: true });
  execFileSync(tscBin, ['-p', 'tsconfig.test.json'], {
    cwd: projectRoot,
    stdio: 'inherit',
  });

  const testFiles = collectTestFiles(compiledTestsDir);
  if (testFiles.length === 0) {
    console.error('No compiled *.test.js files found in', compiledTestsDir);
    process.exit(1);
  }

  execFileSync(
    process.execPath,
    ['--test', '--test-reporter=spec', '-r', './tests/setup.cjs', ...testFiles],
    {
      cwd: projectRoot,
      stdio: 'inherit',
    }
  );
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}

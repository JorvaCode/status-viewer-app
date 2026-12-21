import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ngCli = path.join(rootDir, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');

const modes = {
  all: {
    coverageDir: 'coverage/total',
    extraArgs: [],
  },
  unit: {
    coverageDir: 'coverage/unit',
    extraArgs: ['--exclude=**/*.integration.spec.ts'],
  },
  integration: {
    coverageDir: 'coverage/integration',
    extraArgs: ['--include=**/*.integration.spec.ts'],
  },
};

const modeArg = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? 'all';
const mode = modes[modeArg];

if (!mode) {
  console.error(`Unknown test mode "${modeArg}". Use one of: ${Object.keys(modes).join(', ')}.`);
  process.exit(1);
}

const withCoverage = process.argv.includes('--coverage');
const args = [
  ngCli,
  'test',
  '--no-watch',
  '--browsers=Chrome_Headless_NoSandbox',
  ...mode.extraArgs,
];

if (withCoverage) {
  args.push('--code-coverage');
}

const result = spawnSync(process.execPath, args, {
  cwd: rootDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    COVERAGE_DIR: mode.coverageDir,
  },
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);

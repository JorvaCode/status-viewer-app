import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modes = ['total', 'unit', 'integration'];
const mode = process.argv[2] ?? 'total';

if (!modes.includes(mode)) {
  console.error(`Unknown coverage mode "${mode}". Use one of: ${modes.join(', ')}.`);
  process.exit(1);
}

const reportPath = path.join(rootDir, 'coverage', mode, 'index.html');

if (!existsSync(reportPath)) {
  const scriptName = mode === 'total' ? 'test:coverage' : `test:coverage:${mode}`;
  console.error(`No coverage report found at ${reportPath}. Run "npm run ${scriptName}" first.`);
  process.exit(1);
}

const command =
  process.platform === 'win32' ? 'cmd' : process.platform === 'darwin' ? 'open' : 'xdg-open';
const args = process.platform === 'win32' ? ['/c', 'start', '', reportPath] : [reportPath];

console.log(`Opening coverage report: ${reportPath}`);
const child = spawn(command, args, { stdio: 'ignore', detached: true });
child.on('error', (error) => {
  console.error(`Could not open the coverage report: ${error.message}`);
});
child.unref();

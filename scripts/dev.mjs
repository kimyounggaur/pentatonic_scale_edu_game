// /lab is a development-only route; it never appears in the exported app.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const route = resolve('src/app/lab');
mkdirSync(route, { recursive: true });
writeFileSync(resolve(route, 'page.tsx'), 'import Lab from "../../lab/Lab";\nexport default function LabPage() { return <Lab />; }\n');
const clean = () => { rmSync(route, { recursive: true, force: true }); rmSync(resolve(".next/dev"), { recursive: true, force: true }); };
const proc = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', ...process.argv.slice(2)], { stdio: 'inherit' });
process.on('SIGINT', () => proc.kill('SIGINT'));
process.on('SIGTERM', () => proc.kill('SIGTERM'));
proc.on('exit', (code) => { clean(); process.exit(code ?? 0); });
proc.on('error', (err) => { clean(); console.error(err); process.exit(1); });

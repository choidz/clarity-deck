#!/usr/bin/env node
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

function log(...args) { console.log('[open-ide]', ...args); }
function err(...args) { console.error('[open-ide]', ...args); }

const argv = process.argv.slice(2);
if (argv.length < 1 || ['-h','--help'].includes(argv[0])) {
  console.log('Usage: node scripts/open-ide.mjs <vscode|visual-studio|android-studio> [targetPath] [--dry-run] [--wait]');
  process.exit(1);
}

const targetIde = argv[0];
const flags = new Set(argv.filter(a => a.startsWith('--')));
const wait = flags.has('--wait');
const dryRun = flags.has('--dry-run');
const rawPath = argv.find(a => !a.startsWith('--') && a !== targetIde);
const targetPath = path.resolve(process.cwd(), rawPath || '.');

function inPath(cmd) {
  const isWin = process.platform === 'win32';
  const which = isWin ? 'where' : 'which';
  const res = spawnSync(which, [cmd], { stdio: 'pipe' });
  if (res.status === 0) {
    const out = Buffer.concat([res.stdout]).toString().split(/\r?\n/).filter(Boolean);
    return out[0];
  }
  return null;
}

function exists(p) {
  try { fs.accessSync(p, fs.constants.X_OK); return true; } catch { return false; }
}

function run(cmd, args) {
  if (dryRun) {
    log('DRY RUN =>', cmd, args.join(' '));
    return 0;
  }
  if (wait) {
    const r = spawn(cmd, args, { stdio: 'inherit' });
    r.on('exit', (code) => process.exit(code ?? 0));
    return null;
  }
  const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
  child.unref();
  return 0;
}

function runFirst(candidates) {
  for (const c of candidates) {
    const { cmd, args } = c;
    if (!cmd) continue;
    const resolved = path.isAbsolute(cmd) ? (exists(cmd) ? cmd : null) : inPath(cmd) || (exists(cmd) ? cmd : null);
    if (resolved) {
      return run(resolved, args);
    }
  }
  return 1;
}

function vsCodeCandidates() {
  const p = targetPath;
  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';
  if (isWin) {
    const local = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Programs', 'Microsoft VS Code', 'bin', 'code.cmd') : null;
    const pf = process.env['ProgramFiles'] ? path.join(process.env['ProgramFiles'], 'Microsoft VS Code', 'bin', 'code.cmd') : null;
    const exe = process.env['ProgramFiles'] ? path.join(process.env['ProgramFiles'], 'Microsoft VS Code', 'Code.exe') : null;
    return [
      { cmd: 'code', args: [p] },
      { cmd: local, args: [p] },
      { cmd: pf, args: [p] },
      { cmd: exe, args: [p] },
    ];
  }
  if (isMac) {
    const args = ['-a', 'Visual Studio Code'];
    if (wait) args.push('--wait');
    return [ { cmd: 'open', args: [...args, p] } ];
  }
  return [ { cmd: 'code', args: [p] } ];
}

function vsWhereDevenv() {
  const vswhere = 'C\\Program Files (x86)\\Microsoft Visual Studio\\Installer\\vswhere.exe';
  const full = path.win32.join('C:\\', 'Program Files (x86)', 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
  if (!exists(full)) return null;
  try {
    const installPath = execFileSync(full, ['-latest', '-products', '*', '-requires', 'Microsoft.Component.MSBuild', '-property', 'installationPath'], { encoding: 'utf8' }).trim();
    if (!installPath) return null;
    const dev = path.win32.join(installPath, 'Common7', 'IDE', 'devenv.exe');
    return exists(dev) ? dev : null;
  } catch {
    return null;
  }
}

function visualStudioCandidates() {
  const p = targetPath;
  if (process.platform !== 'win32') {
    return [];
  }
  const vswhereDev = vsWhereDevenv();
  const guesses = [
    path.win32.join('C:\\', 'Program Files', 'Microsoft Visual Studio', '2022', 'Community', 'Common7', 'IDE', 'devenv.exe'),
    path.win32.join('C:\\', 'Program Files', 'Microsoft Visual Studio', '2022', 'Professional', 'Common7', 'IDE', 'devenv.exe'),
    path.win32.join('C:\\', 'Program Files', 'Microsoft Visual Studio', '2022', 'Enterprise', 'Common7', 'IDE', 'devenv.exe'),
    path.win32.join('C:\\', 'Program Files (x86)', 'Microsoft Visual Studio', '2019', 'Community', 'Common7', 'IDE', 'devenv.exe'),
  ];
  const list = [ { cmd: 'devenv.exe', args: [p] } ];
  if (vswhereDev) list.push({ cmd: vswhereDev, args: [p] });
  for (const g of guesses) list.push({ cmd: g, args: [p] });
  return list;
}

function androidStudioCandidates() {
  const p = targetPath;
  const plat = process.platform;
  if (plat === 'win32') {
    const pf = path.win32.join('C:\\', 'Program Files', 'Android', 'Android Studio', 'bin', 'studio64.exe');
    const toolboxRoot = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'JetBrains', 'Toolbox', 'apps', 'android-studio') : null;
    const toolboxBins = [];
    if (toolboxRoot && fs.existsSync(toolboxRoot)) {
      for (const ch of ['ch-0', 'ch-1']) {
        const chPath = path.join(toolboxRoot, ch);
        if (!fs.existsSync(chPath)) continue;
        const builds = fs.readdirSync(chPath, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => path.join(chPath, d.name));
        for (const b of builds) {
          const bin = path.join(b, 'bin', 'studio64.exe');
          toolboxBins.push(bin);
        }
      }
    }
    return [
      { cmd: 'studio64.exe', args: [p] },
      { cmd: pf, args: [p] },
      ...toolboxBins.map(b => ({ cmd: b, args: [p] })),
    ];
  }
  if (plat === 'darwin') {
    const args = ['-a', 'Android Studio'];
    if (wait) args.push('--wait');
    return [ { cmd: 'open', args: [...args, p] } ];
  }
  // Linux
  return [
    { cmd: 'android-studio', args: [p] },
    { cmd: 'studio.sh', args: [p] },
    { cmd: '/usr/bin/android-studio', args: [p] },
    { cmd: '/snap/bin/android-studio', args: [p] },
  ];
}

async function main() {
  try {
    if (!fs.existsSync(targetPath)) {
      err('Target path does not exist:', targetPath);
      process.exit(1);
    }

    let code = 1;
    switch (targetIde) {
      case 'vscode':
      case 'code':
        code = runFirst(vsCodeCandidates());
        break;
      case 'visual-studio':
      case 'vs':
        if (process.platform !== 'win32') {
          err('Visual Studio is only supported on Windows.');
          code = 1;
          break;
        }
        code = runFirst(visualStudioCandidates());
        break;
      case 'android-studio':
      case 'studio':
        code = runFirst(androidStudioCandidates());
        break;
      default:
        err('Unknown IDE:', targetIde);
        process.exit(1);
    }
    if (code !== 0) {
      err('Failed to locate a launcher for', targetIde, 'on', process.platform);
      if (process.platform === 'win32') {
        err('Hint: add the IDE to PATH or install with launcher options.');
      }
      process.exit(code);
    }
    if (!wait && !dryRun) {
      log('Launched', targetIde, 'for', targetPath);
      process.exit(0);
    }
  } catch (e) {
    err(String(e?.message || e));
    process.exit(1);
  }
}

main();


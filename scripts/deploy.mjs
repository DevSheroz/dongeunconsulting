#!/usr/bin/env node
/**
 * Triggers a Vercel production build via a deploy hook.
 *
 * Vercel's Hobby plan only creates a deployment when the commit author maps to
 * a GitHub account linked to the Vercel account. Commits authored by anyone
 * else are skipped silently, so pushing alone does not deploy. A deploy hook
 * builds the branch regardless of who wrote the commit.
 *
 * The hook URL is a secret — anyone holding it can trigger production builds —
 * so it lives in .env (gitignored) as VERCEL_DEPLOY_HOOK_URL. It is
 * deliberately not VITE_-prefixed: that prefix would bundle it into the client
 * and publish it.
 *
 * Usage:
 *   npm run deploy
 *
 * The hook builds whatever is on the branch at that moment, so push first.
 */

import { readFileSync, existsSync } from 'fs';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const readEnv = () => {
  const path = join(root, '.env');
  if (!existsSync(path)) return {};
  return Object.fromEntries(
    readFileSync(path, 'utf8')
      .split('\n')
      .filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('='))
      .map((l) => {
        const i = l.indexOf('=');
        return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      })
  );
};

const env = { ...readEnv(), ...process.env };
const hook = env.VERCEL_DEPLOY_HOOK_URL;

if (!hook) {
  console.error('VERCEL_DEPLOY_HOOK_URL topilmadi (.env tekshiring).');
  process.exit(1);
}

const git = (cmd) => {
  try {
    return execSync(`git ${cmd}`, { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};

// The hook is bound to one branch in Vercel; deploying while sitting on another
// branch builds something other than what is checked out, which is confusing
// enough to be worth a warning.
const branch = git('rev-parse --abbrev-ref HEAD');
const target = env.VERCEL_DEPLOY_BRANCH || 'main';

if (branch && branch !== target) {
  console.warn(`\n⚠️  Siz "${branch}" branchdasiz, hook esa "${target}" ni quradi.`);
}

// A hook builds the remote branch, so anything unpushed will not be included.
const ahead = git(`rev-list --count origin/${target}..${target}`);
if (ahead && ahead !== '0') {
  console.warn(`⚠️  "${target}" da ${ahead} ta push qilinmagan commit bor — ular deploy bo‘lmaydi.`);
}

const res = await fetch(hook, { method: 'POST' });
const body = await res.text();

if (!res.ok) {
  console.error(`\nDeploy boshlanmadi (HTTP ${res.status}):\n${body}`);
  process.exit(1);
}

let id = '';
try {
  id = JSON.parse(body)?.job?.id || '';
} catch {}

console.log(`\n✓ Deploy boshlandi${id ? ` (job ${id})` : ''} — branch: ${target}`);
console.log('  Holatini Vercel → Deployments bo‘limida kuzating.');

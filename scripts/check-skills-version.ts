import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Files under skills/ that are documentation about the skills, not part of them.
const IGNORED = new Set(['skills/README.md', 'skills/CHANGELOG.md']);
const PLUGIN_MANIFEST = '.claude-plugin/plugin.json';

export interface SkillsVersionInput {
  changedFiles: string[];
  baseVersion: string | null;
  headVersion: string;
  changelog: string;
}

export function shippedSkillFiles(changedFiles: string[]): string[] {
  return changedFiles.filter((file) => file.startsWith('skills/') && !IGNORED.has(file));
}

function parseSemver(version: string): [number, number, number] | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

export function isHigher(next: string, previous: string): boolean {
  const a = parseSemver(next);
  const b = parseSemver(previous);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i]! !== b[i]!) return a[i]! > b[i]!;
  }
  return false;
}

export function hasChangelogEntry(changelog: string, version: string): boolean {
  const escaped = version.replaceAll('.', '\\.');
  return new RegExp(`^## \\[?${escaped}\\]?(\\s|$)`, 'm').test(changelog);
}

/** Returns the list of problems; an empty list means the check passes. */
export function checkSkillsVersion(input: SkillsVersionInput): string[] {
  const shipped = shippedSkillFiles(input.changedFiles);
  if (shipped.length === 0) return [];

  const problems: string[] = [];
  if (!parseSemver(input.headVersion)) {
    problems.push(`${PLUGIN_MANIFEST} has version "${input.headVersion}", which is not x.y.z.`);
  } else if (input.baseVersion !== null && !isHigher(input.headVersion, input.baseVersion)) {
    problems.push(
      `Skills changed but the plugin version is ${input.headVersion}, not higher than ${input.baseVersion} on the base. ` +
        `Claude Code plugin users only receive updates when "version" in ${PLUGIN_MANIFEST} goes up.`
    );
  }
  if (!hasChangelogEntry(input.changelog, input.headVersion)) {
    problems.push(`skills/CHANGELOG.md has no "## ${input.headVersion}" heading.`);
  }
  if (problems.length > 0) {
    problems.push(
      `Files under skills/ that ship to users changed:\n${shipped.map((f) => `  - ${f}`).join('\n')}`
    );
  }
  return problems;
}

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function main(): void {
  const base = process.env.BASE_REF;
  if (!base) throw new Error('BASE_REF is required: the git ref to compare against.');

  const mergeBase = git('merge-base', base, 'HEAD').trim();
  const changedFiles = git('diff', '--name-only', `${mergeBase}`, 'HEAD')
    .split('\n')
    .filter(Boolean);

  let baseVersion: string | null = null;
  try {
    baseVersion =
      (JSON.parse(git('show', `${mergeBase}:${PLUGIN_MANIFEST}`)) as { version?: string })
        .version ?? null;
  } catch {
    baseVersion = null;
  }

  const headVersion =
    (JSON.parse(readFileSync(PLUGIN_MANIFEST, 'utf8')) as { version?: string }).version ?? '';
  let changelog = '';
  try {
    changelog = readFileSync('skills/CHANGELOG.md', 'utf8');
  } catch {
    changelog = '';
  }

  const problems = checkSkillsVersion({ changedFiles, baseVersion, headVersion, changelog });
  if (problems.length > 0) {
    console.error(`Skills version check failed:\n\n${problems.join('\n\n')}`);
    process.exit(1);
  }
  const message =
    shippedSkillFiles(changedFiles).length === 0
      ? 'Skills version check passed: no shipped skill files changed.'
      : `Skills version check passed: ${baseVersion ?? 'new'} -> ${headVersion}, changelog entry found.`;
  process.stdout.write(`${message}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

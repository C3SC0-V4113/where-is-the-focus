import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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
      `Skills changed but the plugin version is ${input.headVersion}, not higher than ${input.baseVersion} on main. ` +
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

/**
 * The environment without git's own variables. Inside a hook git exports GIT_DIR and GIT_INDEX_FILE,
 * which win over `cwd` and would point every command at the repository that runs the hook.
 */
export function envWithoutGit(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(env).filter(([name]) => !name.startsWith('GIT_'))
  ) as NodeJS.ProcessEnv;
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: envWithoutGit(),
    maxBuffer: 64 * 1024 * 1024,
  });
}

function versionOf(source: string): string | null {
  try {
    return (JSON.parse(source) as { version?: string }).version ?? null;
  } catch {
    return null;
  }
}

/**
 * Reads the inputs from git. `mainRef` is the released line (origin/main): what matters is the
 * version users already have, not the version of whatever branch this one was stacked on. Files are
 * compared from the merge base with `mainRef`, the version with its tip.
 */
export function collectInput(mainRef: string, cwd = process.cwd()): SkillsVersionInput {
  const mergeBase = git(cwd, 'merge-base', mainRef, 'HEAD').trim();
  // No rename detection, so a file moved out of skills/ still shows under its old name; -z keeps
  // names with accents or spaces unquoted.
  const changedFiles = git(cwd, 'diff', '--name-only', '--no-renames', '-z', mergeBase, 'HEAD')
    .split('\0')
    .filter(Boolean);

  let baseVersion: string | null = null;
  try {
    baseVersion = versionOf(git(cwd, 'show', `${mainRef}:${PLUGIN_MANIFEST}`));
  } catch {
    baseVersion = null;
  }
  const read = (file: string) => {
    try {
      return readFileSync(join(cwd, file), 'utf8');
    } catch {
      return '';
    }
  };
  return {
    changedFiles,
    baseVersion,
    headVersion: versionOf(read(PLUGIN_MANIFEST)) ?? '',
    changelog: read('skills/CHANGELOG.md'),
  };
}

function main(): void {
  const mainRef = process.env.BASE_REF;
  if (!mainRef) throw new Error('BASE_REF is required: the released branch, usually origin/main.');

  const input = collectInput(mainRef);
  const problems = checkSkillsVersion(input);
  if (problems.length > 0) {
    console.error(`Skills version check failed:\n\n${problems.join('\n\n')}`);
    process.exit(1);
  }
  const message =
    shippedSkillFiles(input.changedFiles).length === 0
      ? 'Skills version check passed: no shipped skill files changed.'
      : `Skills version check passed: ${input.baseVersion ?? 'new'} -> ${input.headVersion}, changelog entry found.`;
  process.stdout.write(`${message}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

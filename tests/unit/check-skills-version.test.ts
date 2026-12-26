import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  checkSkillsVersion,
  collectInput,
  envWithoutGit,
  isHigher,
} from '../../scripts/check-skills-version';

const skill = ['skills/focus/SKILL.md'];
const changelog = '# Changelog\n\n## 0.2.0 (unreleased)\n\n- x\n\n## 0.1.0 - 2026-12-16\n';

describe('checkSkillsVersion', () => {
  it('fails when skills changed without a version bump', () => {
    const problems = checkSkillsVersion({
      changedFiles: skill,
      baseVersion: '0.1.0',
      headVersion: '0.1.0',
      changelog,
    });
    expect(problems.join('\n')).toMatch(/not higher than 0\.1\.0/);
  });

  it('passes with a bump and a changelog entry', () => {
    expect(
      checkSkillsVersion({
        changedFiles: [...skill, 'skills/focus-indicator/references/css.md'],
        baseVersion: '0.1.0',
        headVersion: '0.2.0',
        changelog,
      })
    ).toEqual([]);
  });

  it('fails when the version is lower than the base', () => {
    expect(
      checkSkillsVersion({
        changedFiles: skill,
        baseVersion: '0.2.0',
        headVersion: '0.1.0',
        changelog,
      }).length
    ).toBeGreaterThan(0);
  });

  it('fails when the changelog has no heading for the version', () => {
    const problems = checkSkillsVersion({
      changedFiles: skill,
      baseVersion: '0.1.0',
      headVersion: '0.3.0',
      changelog,
    });
    expect(problems.join('\n')).toMatch(/no "## 0\.3\.0" heading/);
  });

  it('passes when no skills changed', () => {
    expect(
      checkSkillsVersion({
        changedFiles: ['src/index.ts'],
        baseVersion: '0.1.0',
        headVersion: '0.1.0',
        changelog: '',
      })
    ).toEqual([]);
  });

  it('passes when only README.md or CHANGELOG.md changed', () => {
    expect(
      checkSkillsVersion({
        changedFiles: ['skills/README.md', 'skills/CHANGELOG.md'],
        baseVersion: '0.1.0',
        headVersion: '0.1.0',
        changelog,
      })
    ).toEqual([]);
  });

  it('compares versions numerically', () => {
    expect(isHigher('0.10.0', '0.9.0')).toBe(true);
    expect(isHigher('1.0.0', '1.0.0')).toBe(false);
    expect(isHigher('abc', '1.0.0')).toBe(false);
  });
});

describe('collectInput, through a real git repository', () => {
  let dir: string;
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
      cwd: dir,
      encoding: 'utf8',
      // Never inherit GIT_DIR: these tests also run inside the pre-push hook, where it points at
      // this repository and the commits below would land in it.
      env: envWithoutGit(),
    });
  const put = (file: string, content: string) => {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), content);
  };
  const manifest = (version: string) => `${JSON.stringify({ name: 'focus', version })}\n`;
  const commit = (message: string) => {
    git('add', '-A');
    git('commit', '-q', '-m', message);
  };
  const check = () => checkSkillsVersion(collectInput('main', dir));

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'skills-version-'));
    git('init', '-q', '-b', 'main');
    // Stop before the first commit if git is looking at any other repository.
    const root = realpathSync(git('rev-parse', '--show-toplevel').trim());
    if (root !== realpathSync(dir)) throw new Error(`git is using ${root}, not the test repo`);
    put('.claude-plugin/plugin.json', manifest('0.1.0'));
    put('skills/focus/SKILL.md', 'one\n');
    put('skills/bye/SKILL.md', 'bye\n');
    put('skills/CHANGELOG.md', '# Changelog\n\n## 0.1.0\n');
    commit('base');
    git('switch', '-q', '-c', 'feature');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  });

  it('ignores the GIT_DIR that a hook exports', () => {
    vi.stubEnv('GIT_DIR', join(dir, 'not-a-repository'));
    vi.stubEnv('GIT_INDEX_FILE', join(dir, 'not-an-index'));
    put('skills/focus/SKILL.md', 'two\n');
    commit('change');
    expect(collectInput('main', dir).changedFiles).toEqual(['skills/focus/SKILL.md']);
  });

  it('catches a skill file renamed out of skills/', () => {
    mkdirSync(join(dir, 'docs'));
    git('mv', 'skills/bye/SKILL.md', 'docs/bye.md');
    commit('move');
    expect(check().join('\n')).toContain('skills/bye/SKILL.md');
  });

  it('catches a file with a non-ASCII name', () => {
    put('skills/focus/guía.md', 'x\n');
    commit('add');
    expect(collectInput('main', dir).changedFiles).toEqual(['skills/focus/guía.md']);
    expect(check().length).toBeGreaterThan(0);
  });

  it('catches a deleted skill file', () => {
    git('rm', '-q', 'skills/bye/SKILL.md');
    commit('delete');
    expect(check().length).toBeGreaterThan(0);
  });

  it('passes a bump with a changelog entry', () => {
    put('skills/focus/SKILL.md', 'two\n');
    put('.claude-plugin/plugin.json', manifest('0.2.0'));
    put('skills/CHANGELOG.md', '# Changelog\n\n## 0.2.0\n\n## 0.1.0\n');
    commit('bump');
    expect(check()).toEqual([]);
  });

  it('passes a branch stacked on an unreleased bump, with no new bump of its own', () => {
    put('skills/focus/SKILL.md', 'two\n');
    put('.claude-plugin/plugin.json', manifest('0.2.0'));
    put('skills/CHANGELOG.md', '# Changelog\n\n## 0.2.0\n\n## 0.1.0\n');
    commit('parent bump');
    git('switch', '-q', '-c', 'child');
    put('skills/focus/SKILL.md', 'three\n');
    commit('child change');
    expect(check()).toEqual([]);
  });

  it('fails a stale branch that reuses a version main has already released', () => {
    put('skills/focus/SKILL.md', 'two\n');
    put('.claude-plugin/plugin.json', manifest('0.2.0'));
    put('skills/CHANGELOG.md', '# Changelog\n\n## 0.2.0\n\n## 0.1.0\n');
    commit('feature bump');
    git('switch', '-q', 'main');
    put('skills/bye/SKILL.md', 'released\n');
    put('.claude-plugin/plugin.json', manifest('0.2.0'));
    put('skills/CHANGELOG.md', '# Changelog\n\n## 0.2.0\n\n## 0.1.0\n');
    commit('release 0.2.0');
    git('switch', '-q', 'feature');
    expect(check().join('\n')).toMatch(/not higher than 0\.2\.0 on main/);
  });
});

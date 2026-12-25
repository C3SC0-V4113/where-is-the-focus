import { describe, expect, it } from 'vitest';

import { checkSkillsVersion, isHigher } from '../../scripts/check-skills-version';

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

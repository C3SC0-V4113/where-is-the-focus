import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

// src/components/ui stays exactly as the shadcn CLI delivers it. Focus, transition and forced-colors
// fixes live in src/styles/focus.css (keyed by data-slot) or in our own components, so a CLI update
// never erases them. Each file is pinned by the SHA-256 of the version the CLI added, so any edit
// fails here, whatever it touches.
//
// After a legitimate CLI update (`pnpm dlx shadcn@latest add <component> --overwrite`), review the
// diff, check that focus.css still matches the new classes, then replace that file's hash with the
// output of `sha256sum src/components/ui/<file>`. For a component added for the first time, add a
// line for it. Never update a hash to make a hand edit pass: move the edit to focus.css or to a
// wrapper in src/components/common or src/components/focus.
const expectedHashes: Record<string, string> = {
  'accordion.tsx': 'a2ef20a2d80b2d53c8ab3e4ce92a565ec192131d4d69d34df632130278c0a646',
  'alert-dialog.tsx': '87f5715f2ab4661db97a94ba383e005342edbd7d4ea1c0e1c0f56305a4ccdec9',
  'badge.tsx': '9bec0b2e97624e91410aae0a190adbc6786cc186f0ad451a0377fcb7746711e1',
  'button.tsx': '460ebaaa48b7d70fd4c4cf7d394a0786651921c868a5fdb65c3f91db0911cb11',
  'checkbox.tsx': 'f72595394b77bec296d3435c491a979da6c0fad010ac6ab2323696f0760411e4',
  'code-block.tsx': '9f17df860e715989833e3fd679bcc67af5ffa6e1f7358e9e5a1d8a54786db69b',
  'collapsible.tsx': '98df8b0ca983785fa8d481e5b8e88cc6d20a2431b39fa181b992abcdde60603a',
  'input.tsx': '03ebba3afa44bdbce48e1a35f0592a727df018ac342793b476f471e1d5cc508a',
  'kbd.tsx': '6bdcf821a195e41644ef8ac5b813fc8d2de117be9b119737a8f1caf245c6ef9e',
  'label.tsx': 'f869683ffc28a2febe42e4f5aac80e351e8831214d44e42643e4f8126d270d2a',
  'progress.tsx': 'c220b16c6c59f684203d6826dc00eabaeb809cfc1983c3aab479353b733acf97',
  'radio-group.tsx': 'b4c310a9ab141ef95da6aa0a45f94934886c9bffbb0c083828c8c375922dad60',
  'slider.tsx': '014a01e11b87075ab368e93e60986c58012840546c2a4037a86cfc82e7d4a4fa',
  'switch.tsx': '08738494410d9db357b05c9f386ea62c25181c0e47cf61d6b5ad35515c745f94',
  'tabs.tsx': '1679a2a6b146f58e4fee8840f6564cc21127751ef4118be6ac7eb44c641c7e1e',
  'toggle-group.tsx': 'e77a48976cd8ab796d5325deacb5edb793da3f4c1fd386063ca91dcb8947b07a',
  'toggle.tsx': '4101861a0e926cc18abe73d562c7e655cc50698574664c6fdc95f80edac55a49',
};

const uiDirectory = join(process.cwd(), 'src/components/ui');
const files = readdirSync(uiDirectory)
  .filter((name) => name.endsWith('.tsx'))
  .map((name) => ({
    name,
    hash: createHash('sha256')
      .update(readFileSync(join(uiDirectory, name)))
      .digest('hex'),
  }));

describe('src/components/ui', () => {
  it('holds the shadcn primitives', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('$name has a recorded hash', ({ name }) => {
    expect(
      Object.keys(expectedHashes),
      `src/components/ui/${name} has no recorded hash. If the shadcn CLI added it, record the output of sha256sum in tests/unit/ui-primitives.test.ts; if you wrote it, it belongs in src/components/common.`
    ).toContain(name);
  });

  it.each(files)('$name is unchanged from the shadcn CLI version', ({ name, hash }) => {
    const expected = expectedHashes[name];
    // Without a recorded hash the test above already fails with its own message.
    if (!expected) return;
    expect(
      hash,
      `src/components/ui/${name} differs from the shadcn CLI version. Do not edit it: put focus and state fixes in src/styles/focus.css and product behavior in a wrapper. After a legitimate CLI update, review it and record the new sha256sum in tests/unit/ui-primitives.test.ts.`
    ).toBe(expected);
  });

  it.each(Object.keys(expectedHashes))('%s still exists', (name) => {
    expect(
      files.map((file) => file.name),
      `${name} has a recorded hash but is missing from src/components/ui. Remove its line from tests/unit/ui-primitives.test.ts if the removal is intended.`
    ).toContain(name);
  });
});

import { expect, test } from '@playwright/test';

test.use({ baseURL: 'https://127.0.0.1:8787', ignoreHTTPSErrors: true });

for (const path of ['/', '/en/', '/missing', '/en/missing']) {
  test(`${path} declares its charset as the first element of the head, within 1024 bytes`, async ({
    request,
  }) => {
    const response = await request.get(path);
    const bytes = await response.body();
    const head = bytes.subarray(0, 1024).toString('latin1');
    expect(head).toMatch(/<head>\s*<meta charset="utf-8">/);
  });
}

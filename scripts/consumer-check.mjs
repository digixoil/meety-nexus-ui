// In the browser: the packed package in an unrelated application with its own Tailwind and reset.
import { chromium } from '@playwright/test';
import { serve } from './serve.mjs';

const folder = process.argv[2];
const { server, port } = await serve(folder);
const browser = await chromium.launch();
let failed = 0;
const check = (name, ok, detail) => {
  failed += ok ? 0 : 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name} (${detail})`);
};
try {
  const page = await browser.newPage();
  const violations = [];
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  await page.goto(`http://127.0.0.1:${port}/`);
  const button = page.getByRole('button', { name: /^Pressed/ });
  await button.click();
  check(
    'renders and reacts',
    (await button.textContent()) === 'Pressed 1',
    await button.textContent(),
  );
  const ours = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.borderRadius, style.minHeight, style.fontWeight].join(' ');
  });
  check(
    'the component keeps its look beside the host reset',
    ours === 'rgb(94, 234, 212) 10px 40px 750',
    ours,
  );
  const host = await page.getByTestId('host-button').evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.color, style.paddingLeft].join(' ');
  });
  check(
    'the host button keeps its own utilities',
    host.startsWith('oklch(0.546 0.245 262.881)') && host.endsWith('8px'),
    host,
  );
  const text = await page
    .getByTestId('host-text')
    .evaluate((element) => getComputedStyle(element).fontFamily);
  check('the host text keeps its font', /serif/.test(text) && !/Manrope/.test(text), text);
  check('no CSP violation', violations.length === 0, violations.join(' | ') || 'none');
} finally {
  await browser.close();
  server.close();
}
process.exitCode = failed ? 1 : 0;

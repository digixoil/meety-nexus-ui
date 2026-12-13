// Checks the built playground in Chromium under a strict Content Security Policy: no violation, the
// host's own elements keep their look, themes, and the two dialogs (native and Radix) compared.
// Usage: npm run build:playground && node scripts/browser-check.mjs
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { serve } from './serve.mjs';

const results = [];
/** Recorded for the comparison only; not a condition of the check. */
const observe = (name, value) => console.log(`note  ${name}: ${value}`);
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? ` (${detail})` : ''}`);
};

const { server, port } = await serve(resolve('playground/dist'));
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  const page = await context.newPage();
  const violations = [];
  await page.exposeFunction('reportViolation', (text) => violations.push(text));
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (event) =>
      window.reportViolation(
        `${event.violatedDirective} ${event.blockedURI} ${event.sourceFile ?? ''}`,
      ),
    ),
  );
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.getByRole('button', { name: 'Ann Example', exact: true }).waitFor();
  check('no CSP violation when the page is shown', violations.length === 0, violations.join(' | '));

  // Settings controls.
  const knob = () =>
    page
      .getByRole('switch', { name: 'Sound for incoming calls' })
      .evaluate((element) => getComputedStyle(element, '::after').transform);
  const knobOn = await knob();
  await page.getByText('Sound for incoming calls').click();
  await page.waitForTimeout(300); // The knob moves in 0.15 s.
  const knobOff = await knob();
  check(
    'the switch follows its label, and its knob moves',
    knobOn !== 'none' &&
      knobOff === 'none' &&
      !(await page.getByRole('switch', { name: 'Sound for incoming calls' }).isChecked()),
    `${knobOn} / ${knobOff}`,
  );
  const signOut = page.getByRole('button', { name: 'Sign out', exact: true });
  await signOut.click();
  const triggerShown = await page
    .locator('button[hidden]', { hasText: 'Sign out' })
    .evaluate((element) => getComputedStyle(element).display);
  check('a hidden button is not shown', triggerShown === 'none', triggerShown);
  const keepFocus = await page.evaluate(() => document.activeElement?.textContent);
  await page.keyboard.press('Escape');
  const backFocus = await page.evaluate(() => document.activeElement?.textContent);
  check(
    'an inline question starts on Cancel and gives the focus back',
    keepFocus === 'Cancel' && backFocus === 'Sign out',
    `${keepFocus} / ${backFocus}`,
  );
  const chip = await page
    .getByRole('button', { name: 'Missed 2' })
    .evaluate((element) => getComputedStyle(element).borderTopStyle);
  check('a filter chip keeps its border without a reset of the host', chip === 'solid', chip);

  // The host's rules stay the host's; the components keep their own look.
  const hostButton = await page.getByTestId('host-button').evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, border: style.borderStyle, font: style.fontFamily };
  });
  check(
    'a host button keeps the host look',
    hostButton.background === 'rgb(255, 0, 255)' &&
      hostButton.border === 'dashed' &&
      hostButton.font.includes('Georgia'),
    JSON.stringify(hostButton),
  );
  const hostParagraph = await page.getByTestId('host-paragraph').evaluate((element) => {
    const style = getComputedStyle(element);
    return { margin: style.marginTop, font: style.fontSize };
  });
  check(
    'a host paragraph keeps its margin (1em)',
    hostParagraph.margin === hostParagraph.font,
    JSON.stringify(hostParagraph),
  );
  const ours = await page
    .getByRole('button', { name: 'Video call', exact: true })
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        background: style.backgroundColor,
        border: style.borderStyle,
        font: style.fontFamily,
      };
    });
  check(
    'a component button is not changed by the host (layered host rules)',
    ours.background !== 'rgb(255, 0, 255)' &&
      ours.border === 'solid' &&
      !ours.font.includes('Georgia'),
    JSON.stringify(ours),
  );
  const variant = await page
    .getByRole('button', { name: 'Video call', exact: true })
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.backgroundColor, style.fontWeight, style.fontSize, style.paddingLeft].join(' ');
    });
  await page.getByLabel('Theme').selectOption('light');
  const lightVariant = await page
    .getByRole('button', { name: 'Video call', exact: true })
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.backgroundColor, style.fontWeight, style.fontSize, style.paddingLeft].join(' ');
    });
  check(
    'a primary button has accent, weight, size and padding',
    lightVariant === 'rgb(15, 118, 110) 750 12px 12px',
    `${lightVariant}; before: ${variant}`,
  );
  const bodyFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  check('the page itself keeps the host font', bodyFont.includes('Georgia'), bodyFont);

  // Themes: one definition of each colour, chosen by color-scheme.
  const canvas = () =>
    page.locator('.mn-shell').evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.getByLabel('Theme').selectOption('light');
  const light = await canvas();
  await page.getByLabel('Theme').selectOption('dark');
  const dark = await canvas();
  check(
    'light and dark canvas',
    light === 'rgb(244, 247, 247)' && dark === 'rgb(14, 23, 28)',
    `${light} / ${dark}`,
  );
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.getByLabel('Theme').selectOption('system');
  const systemDark = await canvas();
  await page.emulateMedia({ colorScheme: 'light' });
  const systemLight = await canvas();
  check(
    'system follows the preference while open',
    systemDark === dark && systemLight === light,
    `${systemDark} / ${systemLight}`,
  );
  const rootStyle = await page.evaluate(() => document.documentElement.getAttribute('style'));
  check('the document element is not changed', rootStyle === null, String(rootStyle));
  await page.getByLabel('Theme').selectOption('dark');

  // Native dialog.
  violations.length = 0;
  const opener = page.getByRole('button', { name: 'Native dialog' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Clear the history?' });
  await dialog.waitFor();
  const focused = () =>
    page.evaluate(() =>
      document.activeElement === document.body
        ? '(browser)'
        : (document.activeElement?.textContent ?? ''),
    );
  check('native: focus starts on Cancel', (await focused()) === 'Cancel');
  const names = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    names.push(await focused());
  }
  // A modal dialog lets Tab reach the browser's own controls, never the page behind it.
  check(
    'native: Tab stays in the dialog',
    names.every((name) => ['Cancel', 'Clear', '(browser)'].includes(name)),
    names.join(','),
  );
  const inert = await page
    .getByRole('button', { name: 'Ann Example', exact: true })
    .evaluate((element) => {
      element.focus();
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + 5, box.y + 5);
      return document.activeElement !== element && !element.contains(hit);
    });
  check('native: the page behind can be neither focused nor clicked', inert);
  const dialogBackground = await dialog.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  check(
    'native: dialog has the theme of its place',
    dialogBackground === 'rgb(21, 34, 41)',
    dialogBackground,
  );
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  check('native: Escape closes and the focus returns', (await focused()) === 'Native dialog');
  check('native: no CSP violation', violations.length === 0, violations.join(' | '));

  // Radix AlertDialog, for comparison.
  violations.length = 0;
  await page.getByRole('button', { name: 'Radix dialog' }).click();
  const radix = page.getByRole('alertdialog', { name: 'Clear the history? (Radix)' });
  await radix.waitFor();
  const radixBackground = await radix.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  observe('radix: background in a dark scope (portalled to body)', radixBackground);
  const styleTags = await page.evaluate(() => document.querySelectorAll('style').length);
  const scrollLocked = await page.evaluate(() => getComputedStyle(document.body).overflow);
  observe(
    'radix: CSP violations',
    `${violations.length}: ${violations.map((text) => text.slice(0, 90)).join(' | ')}`,
  );
  observe('radix: style elements in the page', styleTags);
  observe('radix: body overflow while open (scroll lock)', scrollLocked);
  await page.keyboard.press('Escape');
  await radix.waitFor({ state: 'detached' });
  await page.waitForTimeout(300);
  observe('radix: focus after Escape', await focused());
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter(({ ok }) => !ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exitCode = failed.length ? 1 : 0;

// Checks the built playground in Chromium under a strict Content Security Policy: no violation, the
// host's own elements keep their look, themes, the native dialog, and an accessibility scan (axe)
// in both themes.
// Usage: npm run build:playground && node scripts/browser-check.mjs
import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { serve } from './serve.mjs';

const results = [];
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
  const messageSizes = await page.evaluate(() => {
    // The playground shows no messages: the rules are measured on elements of their own.
    const holder = document.createElement('div');
    const body = document.createElement('div');
    const author = document.createElement('span');
    body.className = 'mn-message-body';
    author.className = 'mn-message-author';
    holder.append(body, author);
    document.body.append(holder);
    const sizes = () => [body, author].map((element) => getComputedStyle(element).fontSize);
    const before = sizes();
    document.body.style.setProperty('--mn-message-scale', '2');
    const after = sizes();
    document.body.style.removeProperty('--mn-message-scale');
    holder.remove();
    return { before, after };
  });
  check(
    'the message scale enlarges what people write, and nothing else',
    !!messageSizes &&
      parseFloat(messageSizes.after[0]) === 2 * parseFloat(messageSizes.before[0]) &&
      messageSizes.after[1] === messageSizes.before[1],
    JSON.stringify(messageSizes),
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

  // Only a click beside the box cancels, not one on its padding or between its parts.
  await opener.click();
  await dialog.waitFor();
  const box = await dialog.boundingBox();
  const buttons = await dialog.getByRole('button', { name: 'Cancel' }).boundingBox();
  for (const [where, x, y] of [
    ['padding', box.x + 10, box.y + 10],
    ['gap above the buttons', box.x + box.width / 2, buttons.y - 8],
  ]) {
    const target = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.tagName,
      [x, y],
    );
    await page.mouse.click(x, y);
    check(
      `native: a click on the ${where} keeps the dialog`,
      target === 'DIALOG' && (await dialog.isVisible()),
      target,
    );
    if (!(await dialog.isVisible())) await opener.click();
  }
  await page.mouse.click(box.x - 20, box.y - 20);
  await dialog.waitFor({ state: 'detached', timeout: 2000 }).catch(() => undefined);
  check('native: a click beside the dialog cancels', !(await dialog.isVisible()));
  if (await dialog.isVisible()) await page.keyboard.press('Escape');

  // The file viewer: over the page, the arrows go to the next file, Escape gives the focus back.
  const preview = page.getByRole('link', { name: 'Open picture.svg' });
  await preview.click();
  const viewer = page.getByRole('dialog', { name: 'Files: picture.svg' });
  await viewer.waitFor();
  const start = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  check('viewer: focus starts on Close', start === 'Close', start);
  const covers = await viewer.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return box.width >= innerWidth - 1 && box.height >= innerHeight - 1;
  });
  check('viewer: covers the window', covers);
  await page.keyboard.press('ArrowRight');
  const next = await page
    .getByRole('dialog', { name: 'Files: second.svg' })
    .waitFor({ timeout: 2000 })
    .then(
      () => true,
      () => false,
    );
  check('viewer: an arrow goes to the next file', next);

  // Large pictures fit whole between the bar and the bottom, in every window; small ones keep their size.
  // Each size on a page of its own: the playground lays itself out anew for small windows.
  for (const [width, height] of [
    [1100, 700],
    [360, 640],
    [640, 360],
  ]) {
    const sized = await browser.newPage({ viewport: { width, height } });
    await sized.goto(`http://127.0.0.1:${port}/`);
    // On a phone the list comes first; choosing someone shows the conversation with the pictures.
    const open = sized.getByRole('link', { name: 'Open picture.svg' });
    if (!(await open.isVisible())) {
      await sized.getByRole('button', { name: 'Ann Example', exact: true }).click();
    }
    await open.click();
    for (const name of ['second.svg', 'tall.svg', 'wide.svg', 'small.svg']) {
      await sized.getByRole('button', { name: 'Next' }).click();
      const dialog = sized.getByRole('dialog', { name: `Files: ${name}` });
      await dialog.waitFor({ timeout: 2000 });
      const picture = dialog.getByRole('img', { name });
      await picture.evaluate((element) => element.decode());
      const {
        inside,
        width: shown,
        natural,
      } = await picture.evaluate((element) => {
        const stage = element.parentElement.getBoundingClientRect();
        const box = element.getBoundingClientRect();
        return {
          inside:
            box.top >= stage.top - 0.5 &&
            box.bottom <= stage.bottom + 0.5 &&
            box.left >= stage.left - 0.5 &&
            box.right <= stage.right + 0.5 &&
            element.parentElement.scrollHeight <= element.parentElement.clientHeight,
          width: box.width,
          natural: element.naturalWidth,
        };
      });
      if (name === 'small.svg') {
        check(
          `viewer ${width}×${height}: small.svg is not enlarged`,
          shown === natural,
          `${shown}`,
        );
      } else if (name !== 'second.svg') {
        check(`viewer ${width}×${height}: ${name} fits whole`, inside);
      }
    }
    await sized.close();
  }
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  const back = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  check('viewer: Escape closes and the focus returns', back === 'Open picture.svg', back);

  // The frame of the search field shows the focus like every other control.
  const search = page.getByRole('searchbox').first();
  await search.focus();
  const ring = await search.evaluate((element) => {
    const { outlineStyle, outlineWidth } = getComputedStyle(element.closest('label'));
    return `${outlineStyle} ${outlineWidth}`;
  });
  check('the search field has the focus ring', ring === 'solid 2px', ring);
  check('native: no CSP violation', violations.length === 0, violations.join(' | '));

  // Accessibility rules that a machine can check (WCAG 2.2 A and AA), in both themes. The sample
  // of the host is left out: it is not ours. This does not replace a check by people.
  for (const theme of ['light', 'dark']) {
    await page.getByRole('combobox', { name: 'Theme' }).selectOption(theme);
    const { violations: found } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .exclude('.host-sample')
      // Experimental in axe and stricter than WCAG 2.5.3: a row named "Ann Example" that also shows
      // "@ann", or "History, 2 missed" with the badge "2", start with their visible label as the
      // criterion asks, so that speaking the label works.
      .disableRules(['label-content-name-mismatch'])
      .analyze();
    check(
      `axe (${theme}): no violation of WCAG A and AA`,
      found.length === 0,
      found
        .map(
          ({ id, nodes }) =>
            `${id} ×${nodes.length}: ${nodes.map(({ target, failureSummary }) => `${target.join(' ')} — ${(failureSummary ?? '').split('\n').slice(1, 2).join('').trim()}`).join(' | ')}`,
        )
        .join('; '),
    );
  }

  // The composer: people to mention after @ and a letter, a box for code after a fence and Enter.
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('light');
  const writing = page.getByRole('combobox', { name: 'New message' });
  await writing.fill('');
  await writing.pressSequentially('Hi @b');
  const suggested = page.getByRole('listbox', { name: 'People to mention' });
  check(
    'composer: @ and a letter list the people to mention',
    (await suggested.isVisible()) && (await suggested.getByRole('option').count()) === 1,
  );
  {
    const { violations: found } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .include('.mn-composer')
      .analyze();
    check(
      'axe composer with suggestions: no violation of WCAG A and AA',
      found.length === 0,
      found.map(({ id, nodes }) => `${id} ×${nodes.length}`).join('; '),
    );
  }
  await writing.press('Enter');
  check('composer: Enter takes the suggestion', (await writing.inputValue()) === 'Hi @bob ');
  await writing.press('Shift+Enter');
  await writing.pressSequentially('```sh');
  await writing.press('Enter');
  const codeBox = page.getByRole('textbox', { name: 'Code', exact: true });
  check('composer: a fence and Enter open the box for code', await codeBox.isVisible());
  await codeBox.pressSequentially('npm ci');
  if (process.env.BROWSER_CHECK_SHOTS) {
    await page
      .locator('.mn-composer')
      .screenshot({ path: `${process.env.BROWSER_CHECK_SHOTS}/composer-code.png` });
  }
  await page.getByRole('button', { name: 'Remove code' }).click();
  await writing.fill('');

  // Messages: the rail fits its labels; the list resizes, folds and unfolds; long code scrolls in its block.
  const cut = await page
    .locator('.mn-nav-item')
    .evaluateAll((items) =>
      items.filter((item) => item.scrollWidth > item.clientWidth).map((item) => item.textContent),
    );
  check('rail: every label fits', cut.length === 0, cut.join(', '));
  await page.getByRole('button', { name: 'Messages', exact: true }).click();
  const live = page.getByRole('button', { name: '#general, Huddle now' });
  const mark = await live.locator('.mn-conversation-live-mark').boundingBox();
  const pictures = await live.locator('.mn-conversation-avatars').boundingBox();
  check(
    'live: the huddle mark sits on the corner of the pictures',
    mark !== null &&
      pictures !== null &&
      mark.x + mark.width > pictures.x + pictures.width - 2 &&
      mark.y + mark.height > pictures.y + pictures.height - 2,
    JSON.stringify({ mark, pictures }),
  );
  if (process.env.BROWSER_CHECK_SHOTS) {
    await page
      .locator('.mn-chat-sidebar')
      .screenshot({ path: `${process.env.BROWSER_CHECK_SHOTS}/messages-list.png` });
  }
  const divider = page.getByRole('separator', { name: 'Resize the list' });
  const middle = async () => {
    const box = await divider.boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const dragBy = async (dx) => {
    const { x, y } = await middle();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx / 2, y);
    await page.mouse.move(x + dx, y);
    await page.mouse.up();
  };
  const listWidth = () =>
    page.locator('.mn-chat-sidebar').evaluate((element) => element.getBoundingClientRect().width);
  const hold = await page.locator('.mn-chat-divider').evaluate((element) => {
    const box = element.getBoundingClientRect();
    const side = element.parentElement.querySelector('.mn-chat-sidebar');
    const edge = side.getBoundingClientRect().right;
    return {
      width: box.width,
      overList: Math.round(edge - box.left),
      thumb: getComputedStyle(side).scrollbarWidth,
      colour: getComputedStyle(side).scrollbarColor,
    };
  });
  check(
    'list: the divider is 14 pixels to take hold of, 4 of them over the list; thin scroll bars in theme colours',
    hold.width === 14 && hold.overList === 4 && hold.thumb === 'thin' && hold.colour !== 'auto',
    JSON.stringify(hold),
  );
  const before = await listWidth();
  await dragBy(100);
  const wider = await listWidth();
  check(
    'list: dragging the divider widens it',
    Math.abs(wider - before - 100) <= 2,
    `${before} → ${wider}`,
  );
  await dragBy(-wider);
  const folded = await page.locator('.mn-chat-sidebar').evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    text: [...element.querySelectorAll('.mn-conversation-text')].some(
      (text) => getComputedStyle(text).display !== 'none',
    ),
    badge: element.querySelector('.mn-conversation-badge')?.getBoundingClientRect().width ?? 0,
    overflow: element.scrollWidth > element.clientWidth,
  }));
  check(
    'list: dragged narrow, it folds to pictures with unread counts',
    folded.width === 76 && !folded.text && folded.badge > 0 && !folded.overflow,
    JSON.stringify(folded),
  );
  await page.getByRole('button', { name: 'Unfold the list' }).click();
  check(
    'list: unfolding brings the width back',
    (await listWidth()) === wider,
    `${await listWidth()}`,
  );
  const code = await page.locator('.mn-format-codeblock').evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    lines: parseFloat(getComputedStyle(element).lineHeight),
    clipped:
      getComputedStyle(element).overflowX === 'hidden' &&
      getComputedStyle(element).overflowY === 'hidden',
  }));
  check(
    'code: a long block shows its first 12 lines in the message, scrolling neither way',
    code.clipped && Math.abs(code.height - (12 * code.lines + 20)) <= 3,
    JSON.stringify(code),
  );
  for (const theme of ['light', 'dark']) {
    await page.getByRole('combobox', { name: 'Theme' }).selectOption(theme);
    // The block and the first colour behind it, as relative luminance.
    const shade = await page
      .locator('.mn-format-codeblock')
      .first()
      .evaluate((element) => {
        const light = (colour) => {
          const [r, g, b] = colour.match(/[\d.]+/g).map(Number);
          const linear = (c) =>
            c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4;
          return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
        };
        let around = element.parentElement;
        while (
          around &&
          /rgba\(.*, 0\)|transparent/.test(getComputedStyle(around).backgroundColor)
        ) {
          around = around.parentElement;
        }
        return {
          code: light(getComputedStyle(element).backgroundColor),
          around: light(getComputedStyle(around ?? document.body).backgroundColor),
        };
      });
    check(
      `code (${theme}): a shade apart from the message, lighter than it in the dark theme`,
      Math.abs(shade.code - shade.around) > 0.005 &&
        (theme === 'light' || shade.code > shade.around),
      JSON.stringify(shade),
    );
    if (process.env.BROWSER_CHECK_SHOTS) {
      // The message with the block, so that the room around it shows too.
      await page
        .locator('.mn-format-codeblock')
        .locator('xpath=ancestor::*[contains(concat(" ", @class, " "), " mn-message ")][1]')
        .screenshot({ path: `${process.env.BROWSER_CHECK_SHOTS}/code-${theme}.png` });
    }
    const { violations: found } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .disableRules(['label-content-name-mismatch'])
      .analyze();
    check(
      `axe messages (${theme}): no violation of WCAG A and AA`,
      found.length === 0,
      found
        .map(
          ({ id, nodes }) =>
            `${id} ×${nodes.length}: ${nodes.map(({ target }) => target.join(' ')).join(' | ')}`,
        )
        .join('; '),
    );
  }

  // The code viewer: opens from the corner button, covers the window, copies, and Escape gives the focus back.
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('light');
  const codeOpener = page
    .locator('.mn-message')
    .last()
    .getByRole('button', { name: 'Open the code' });
  await page.locator('.mn-message').last().hover();
  await codeOpener.click();
  const codeView = page.getByRole('dialog', { name: 'TypeScript' });
  const shown = await codeView.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const code = element.querySelector('pre');
    return {
      width: Math.round(box.width),
      height: Math.round(box.height),
      across: code.scrollWidth > code.clientWidth,
      lines: element.querySelectorAll('.mn-codeviewer-line').length,
    };
  });
  check(
    'code viewer: covers the window, 60 numbered lines that scroll across',
    shown.width === 1100 && shown.height === 700 && shown.across && shown.lines === 60,
    JSON.stringify(shown),
  );
  await codeView.getByRole('button', { name: 'Copy' }).click();
  check('code viewer: Copy says so', await codeView.getByText('Copied.').isVisible());
  const { violations: inViewer } = await new AxeBuilder({ page })
    .include('.mn-codeviewer')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  check(
    'axe code viewer: no violation of WCAG A and AA',
    inViewer.length === 0,
    inViewer.map(({ id, nodes }) => `${id} ×${nodes.length}`).join('; '),
  );
  if (process.env.BROWSER_CHECK_SHOTS) {
    await page.screenshot({ path: `${process.env.BROWSER_CHECK_SHOTS}/code-viewer.png` });
  }
  await page.keyboard.press('Escape');
  check(
    'code viewer: Escape closes it and the focus is back on its button',
    (await codeView.count()) === 0 &&
      (await codeOpener.evaluate((element) => element === document.activeElement)),
  );
  // The code viewer follows the theme, unlike the viewer of pictures.
  for (const theme of ['light', 'dark']) {
    await page.getByRole('combobox', { name: 'Theme' }).selectOption(theme);
    await page.locator('.mn-message').last().hover();
    await codeOpener.click();
    const colours = await codeView.evaluate((element) => ({
      frame: getComputedStyle(element).backgroundColor,
      code: getComputedStyle(element.querySelector('pre')).backgroundColor,
      text: getComputedStyle(element.querySelector('pre')).color,
    }));
    const dark = (colour) =>
      colour
        .match(/[\d.]+/g)
        .slice(0, 3)
        .reduce((sum, c) => sum + Number(c), 0) <
      3 * 128;
    check(
      `code viewer (${theme}): frame and code follow the theme`,
      dark(colours.frame) === (theme === 'dark') &&
        dark(colours.code) === (theme === 'dark') &&
        dark(colours.text) === (theme === 'light'),
      JSON.stringify(colours),
    );
    if (theme === 'dark') {
      const { violations: darkViewer } = await new AxeBuilder({ page })
        .include('.mn-codeviewer')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      check(
        'axe code viewer (dark): no violation of WCAG A and AA',
        darkViewer.length === 0,
        darkViewer.map(({ id, nodes }) => `${id} ×${nodes.length}`).join('; '),
      );
    }
    await page.keyboard.press('Escape');
  }
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('light');

  // A phone: the buttons are below the text; the picker of a long message opens where it is seen.
  const phone = await browser.newContext({
    viewport: { width: 400, height: 800 },
    hasTouch: true,
    isMobile: true,
  });
  const touch = await phone.newPage();
  await touch.goto(`http://127.0.0.1:${port}/`);
  await touch.getByRole('button', { name: 'Messages', exact: true }).tap();
  check(
    'phone: the list has no fold button, where it cannot fold',
    (await touch.getByRole('button', { name: 'Fold the list' }).count()) === 0,
  );
  const long = touch.locator('.mn-message').last();
  // A tap on the code opens it, wrapped to the width, its buttons in view.
  await long.locator('.mn-format-codeblock').tap();
  const small = touch.getByRole('dialog', { name: 'TypeScript' });
  const fitted = await small.evaluate((element) => {
    const code = element.querySelector('pre');
    const buttons = [...element.querySelectorAll('header button')].map((button) =>
      button.getBoundingClientRect(),
    );
    return {
      across: code.scrollWidth > code.clientWidth,
      buttons: buttons.length,
      inView: buttons.every((box) => box.left >= 0 && box.right <= innerWidth),
      wrapped: element.querySelector('[aria-pressed]').getAttribute('aria-pressed'),
    };
  });
  check(
    'phone: the code opens wrapped, without scrolling across, its four buttons in view',
    !fitted.across && fitted.buttons === 4 && fitted.inView && fitted.wrapped === 'true',
    JSON.stringify(fitted),
  );
  if (process.env.BROWSER_CHECK_SHOTS) {
    await touch.screenshot({ path: `${process.env.BROWSER_CHECK_SHOTS}/code-viewer-phone.png` });
  }
  await small.getByRole('button', { name: 'Close' }).tap();
  // A tap on its text chooses the message.
  await long.locator('p.mn-format-block').tap();
  await long.getByRole('button', { name: 'Add reaction' }).tap();
  const seen = await touch.locator('.mn-emoji-picker').evaluate((element) => {
    const box = element.getBoundingClientRect();
    const area = element.closest('.mn-chat-scroll').getBoundingClientRect();
    return {
      top: Math.round(box.top),
      bottom: Math.round(box.bottom),
      areaTop: Math.round(area.top),
      areaBottom: Math.round(area.bottom),
    };
  });
  check(
    'phone: the picker of a long message opens in view',
    seen.top >= seen.areaTop - 1 && seen.bottom <= seen.areaBottom + 1,
    JSON.stringify(seen),
  );
  await phone.close();
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter(({ ok }) => !ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exitCode = failed.length ? 1 : 0;

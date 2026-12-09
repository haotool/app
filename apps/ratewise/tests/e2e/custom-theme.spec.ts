import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { dismissPwaInstallGuide, RATEWISE_E2E_BASE_PATH } from './fixtures/test';

const SETTINGS_PATH = `${RATEWISE_E2E_BASE_PATH}settings/`;

async function waitForAppReady(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
}

async function visitSettings(page: Page) {
  await page.goto(SETTINGS_PATH);
  await waitForAppReady(page);
}

test.beforeEach(async ({ page }) => {
  await dismissPwaInstallGuide(page);
});

test('previews the live design tokens, cancels without saving and restores the applied theme', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('ratewise-language', 'zh-TW'));
  await visitSettings(page);
  const root = page.locator('html');
  const toggle = page.getByRole('button', { name: /自訂主題色/ });
  const sheet = page.getByRole('dialog', { name: '主題工作室' });
  const storedTheme = () => page.evaluate(() => localStorage.getItem('ratewise-theme'));

  const saved = await storedTheme();
  await toggle.click();
  await sheet.getByRole('button', { name: '靛藍' }).click();
  await sheet.getByRole('button', { name: '純黑' }).click();
  await expect(sheet.getByTestId('theme-studio-preview')).toHaveCSS(
    'background-color',
    'rgb(0, 0, 0)',
  );
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  // 狀態列（theme-color）與頂端安全區色條跟著自訂底色變色。
  const themeColor = page.locator('meta[name="theme-color"]');
  await expect(themeColor).toHaveAttribute('content', '#000000');
  await expect(page.getByTestId('status-bar-backdrop')).toHaveCSS(
    'background-color',
    'rgb(0, 0, 0)',
  );
  expect(await storedTheme()).toBe(saved);
  await sheet.getByRole('button', { name: '取消' }).click();
  await expect(toggle).toBeFocused();
  await expect(sheet).toHaveCount(0);
  await expect(root).not.toHaveAttribute('data-custom-theme');
  await expect(themeColor).toHaveAttribute('content', '#f8fafc');
  expect(await storedTheme()).toBe(saved);

  await toggle.click();
  await sheet.getByRole('button', { name: '自訂主色…' }).click();
  const primary = sheet.getByRole('textbox', { name: '主色 HEX 色碼' });
  await expect(primary).toHaveValue('3182F6');
  await primary.focus();
  expect(
    await primary.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd]),
  ).toEqual([0, 6]);
  await primary.fill('12');
  await primary.press('Tab');
  await expect(primary).toHaveValue('3182F6');
  await primary.fill('rgba(255,0,0,1)');
  await primary.press('Tab');
  await expect(primary).toHaveValue('3182F6');
  await primary.fill('#F5f5f0 ');
  await primary.press('Enter');
  await expect(primary).toHaveValue('F5F5F0');
  const suggestion = sheet.getByRole('button', { name: '採用建議色' });
  await expect(suggestion).toBeVisible();
  await suggestion.click();
  await expect(primary).not.toHaveValue('F5F5F0');

  await primary.fill('F5F5F0');
  await expect(suggestion).toBeVisible();
  const black = sheet.getByRole('button', { name: '純黑' });
  await black.click();
  await expect(black).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveAttribute('data-style', 'nitro');
  const audit = await new AxeBuilder({ page })
    .include('#custom-theme-editor')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(audit.violations).toEqual([]);
  await sheet.getByRole('button', { name: '套用主題' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(root).toHaveAttribute('data-custom-theme', '');
  await expect(root).toHaveAttribute('data-style', 'nitro');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');

  await page.reload();
  await waitForAppReady(page);
  await expect(root).toHaveAttribute('data-custom-theme', '');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await toggle.click();
  await expect(primary).toHaveValue('F5F5F0');
  await sheet.getByRole('button', { name: '還原預設主題' }).click();
  await expect(root).toHaveAttribute('data-custom-theme', '');
  await sheet.getByRole('button', { name: '確認還原' }).click();
  await expect(root).not.toHaveAttribute('data-custom-theme');
  await expect(root).toHaveAttribute('data-style', 'zen');
  expect(JSON.parse((await storedTheme()) ?? '{}')).toEqual({ style: 'zen' });
});

test('fits the default studio at 390 × 844 and 320 × 568', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Use a mobile context for the viewport checks');
  await page.addInitScript(() => localStorage.setItem('ratewise-language', 'zh-TW'));
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    await visitSettings(page);
    await page.getByRole('button', { name: /自訂主題色/ }).click();
    const sheet = page.getByRole('dialog', { name: '主題工作室' });
    const controls = await sheet.evaluate((dialog) => {
      const swatches = [
        ...dialog.querySelectorAll('[data-testid="theme-primary-swatches"] button'),
      ].map((element) => element.getBoundingClientRect());
      return {
        singleRow: new Set(swatches.map((box) => box.top)).size === 1,
        minSwatchWidth: Math.min(...swatches.map((box) => box.width)),
        overflow: dialog.scrollHeight - dialog.clientHeight,
      };
    });
    expect(controls.singleRow).toBe(true);
    expect(controls.minSwatchWidth).toBeGreaterThanOrEqual(24);
    expect(controls.overflow).toBeLessThanOrEqual(1);
    await expect(sheet.getByRole('button', { name: '套用主題' })).toBeInViewport({ ratio: 1 });
    await sheet.getByRole('button', { name: '暖白' }).click();
    const brightness = sheet.getByRole('slider', { name: '背景亮度' });
    await brightness.fill('42');
    await expect(brightness).toHaveValue('42');
    await expect(sheet.getByRole('textbox', { name: '背景 HEX 色碼' })).not.toHaveValue('FDF9F3');
    await expect(sheet.getByTestId('theme-studio-preview')).not.toHaveCSS(
      'background-color',
      'rgb(253, 249, 243)',
    );
  }
});

test('supports desktop keyboard use, exact color and cancel on dismiss', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Use hardware keyboard behavior on desktop');
  await page.addInitScript(() => localStorage.setItem('ratewise-language', 'zh-TW'));
  await visitSettings(page);
  const root = page.locator('html');
  const toggle = page.getByRole('button', { name: /自訂主題色/ });
  const sheet = page.getByRole('dialog', { name: '主題工作室' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(sheet.getByRole('button', { name: '關閉' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sheet.getByRole('button', { name: '靛藍' })).toBeFocused();
  await sheet.getByRole('button', { name: '自訂主色…' }).click();
  const hue = sheet.getByRole('slider', { name: '色相' });
  const hex = sheet.getByRole('textbox', { name: '主色 HEX 色碼' });
  await hue.focus();
  await page.keyboard.press('ArrowRight');
  await expect(hex).not.toHaveValue('3182F6');
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await expect(root).not.toHaveAttribute('data-custom-theme');

  await toggle.click();
  await sheet.getByRole('button', { name: '純黑' }).click();
  await page.mouse.click(10, 10);
  await expect(sheet).toHaveCount(0);
  await expect(root).not.toHaveAttribute('data-custom-theme');
});

test('shows studio controls in each supported language', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Locale labels are shared across viewports');
  for (const [locale, title, trigger, apply, advanced, hue, spectrum, valueText] of [
    [
      'zh-TW',
      '主題工作室',
      '自訂主題色',
      '套用主題',
      '自訂主色…',
      '色相',
      '飽和度與亮度',
      '飽和度 80%，亮度 96%',
    ],
    [
      'en',
      'Theme Studio',
      'Custom Theme',
      'Apply theme',
      'Custom accent…',
      'Hue',
      'Saturation and brightness',
      'Saturation 80%, brightness 96%',
    ],
    [
      'ja',
      'テーマスタジオ',
      'カスタム',
      'テーマを適用',
      'アクセントをカスタマイズ…',
      '色相',
      '彩度と明るさ',
      '彩度 80%、明るさ 96%',
    ],
    [
      'ko',
      '테마 스튜디오',
      '커스텀 테마',
      '테마 적용',
      '강조색 직접 선택…',
      '색상',
      '채도와 밝기',
      '채도 80%, 밝기 96%',
    ],
  ] as const) {
    await visitSettings(page);
    await page.evaluate((language) => localStorage.setItem('ratewise-language', language), locale);
    await page.reload();
    await waitForAppReady(page);
    await page.getByRole('button', { name: new RegExp(trigger) }).click();
    const studio = page.getByRole('dialog', { name: title });
    await expect(studio.getByRole('button', { name: apply })).toBeVisible();
    await studio.getByRole('button', { name: advanced }).click();
    await expect(studio.getByRole('slider', { name: hue })).toBeVisible();
    const spectrumSlider = studio.getByRole('slider', { name: spectrum });
    await expect(spectrumSlider).toHaveAttribute('aria-valuenow', '80');
    await expect(spectrumSlider).toHaveAttribute('aria-valuetext', valueText);
    await spectrumSlider.press('ArrowDown');
    const dimmedText = valueText.replace('96%', '91%');
    await expect(spectrumSlider).toHaveAttribute('aria-valuetext', dimmedText);
    await spectrumSlider.press('ArrowRight');
    await expect(spectrumSlider).toHaveAttribute('aria-valuenow', '85');
    await expect(spectrumSlider).toHaveAttribute(
      'aria-valuetext',
      dimmedText.replace('80%', '85%'),
    );
    await page.keyboard.press('Escape');
    await expect(studio).toHaveCount(0);
  }
});

test('keeps the active desktop navigation readable on a custom accent tint', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Only desktop uses the side navigation');
  await page.addInitScript(() => {
    localStorage.setItem('ratewise-language', 'zh-TW');
    localStorage.setItem(
      'ratewise-theme',
      JSON.stringify({
        style: 'custom',
        customPrimary: '#3182F6',
        customBackgroundTone: '#FFFFFF',
      }),
    );
  });
  await visitSettings(page);
  const activeLink = page.locator('aside [aria-current="page"]');
  await expect(activeLink).toBeVisible();
  const colors = await activeLink.evaluate((link) => {
    const style = getComputedStyle(link);
    return {
      expectedBackground: `rgb(${style.getPropertyValue('--rw-theme-tint').trim().split(' ').join(', ')})`,
      expectedText: `rgb(${style.getPropertyValue('--rw-theme-operator').trim().split(' ').join(', ')})`,
    };
  });
  await expect(activeLink).toHaveCSS('background-color', colors.expectedBackground);
  await expect(activeLink).toHaveCSS('color', colors.expectedText);
});

test('restores the status bar color for a saved preset theme on cold start', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('ratewise-language', 'zh-TW');
    localStorage.setItem('ratewise-theme', JSON.stringify({ style: 'nitro' }));
  });
  await visitSettings(page);
  const expected = await page.evaluate(() => {
    const triplet = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-background')
      .trim()
      .split(/\s+/)
      .map(Number);
    return `#${triplet.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  });
  expect(expected).not.toBe('#f8fafc');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', expected);
});

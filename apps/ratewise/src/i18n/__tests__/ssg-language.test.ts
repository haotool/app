import { afterEach, expect, it, vi } from 'vitest';
import type * as I18nextModule from 'i18next';

vi.mock('i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof I18nextModule>();
  return { ...actual, default: actual.default.createInstance() };
});

afterEach(() => {
  vi.unstubAllEnvs();
  document.documentElement.lang = '';
  document.getElementById('root')?.remove();
  localStorage.removeItem('ratewise-language');
});

it('SSG 固定以繁體中文產生頁面，不採建置機的英文語系', async () => {
  vi.stubEnv('SSR', true);
  document.documentElement.lang = 'en';
  vi.resetModules();
  const { default: i18n } = await import('../index');
  await vi.waitFor(() => expect(i18n.isInitialized).toBe(true));
  expect(i18n.resolvedLanguage).toBe('zh-TW');
});

it('首幀使用 SSG 語系，hydration 後恢復並可持久化使用者偏好', async () => {
  vi.stubEnv('SSR', false);
  vi.stubEnv('MODE', 'production');
  document.documentElement.lang = 'zh-TW';
  const root = document.createElement('div');
  root.id = 'root';
  root.dataset['serverRendered'] = 'true';
  document.body.append(root);
  localStorage.setItem('ratewise-language', 'ja');
  vi.resetModules();

  const { default: i18n, restoreBrowserLanguageAfterHydration } = await import('../index');
  await vi.waitFor(() => expect(i18n.resolvedLanguage).toBe('zh-TW'));
  expect(localStorage.getItem('ratewise-language')).toBe('ja');

  restoreBrowserLanguageAfterHydration();
  await vi.waitFor(() => expect(i18n.resolvedLanguage).toBe('ja'));

  await i18n.changeLanguage('ko');
  expect(localStorage.getItem('ratewise-language')).toBe('ko');
});

/** 只使用臺銀牌告頁提供的「下載 Excel (CSV) 檔」。拒絕、逾時及非 CSV 均停止本輪。 */
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const output = process.argv[2];
if (!output) throw new Error('Usage: node fetch-taiwan-bank-rates-browser.mjs <output-file>');
const browser = await chromium.launch({ channel: 'chrome', headless: false });
try {
  const page = await browser.newPage({ locale: 'zh-TW', acceptDownloads: true });
  page.setDefaultTimeout(25_000);
  // 監看所有主文件（包含重新導向及重新載入），不把錯誤頁的標題變更視為成功。
  const refused = new Promise((_, reject) => {
    page.on('response', (response) => {
      if (
        response.status() >= 400 &&
        response.request().isNavigationRequest() &&
        response.frame() === page.mainFrame()
      ) {
        reject(new Error(`Taiwan Bank document HTTP ${response.status()}`));
      }
    });
  });
  const load = async () => {
    await page.goto('https://rate.bot.com.tw/xrt', { waitUntil: 'domcontentloaded' });
    const button = page.getByRole('button', { name: /CSV/i });
    const denied = page.getByRole('heading', {
      name: /access denied|too many requests|forbidden/i,
    });
    await button
      .or(denied)
      .first()
      .waitFor()
      .catch(async (error) => {
        console.error('No official CSV button. Page title:', (await page.title()).slice(0, 80));
        throw error;
      });
    if (await denied.isVisible()) throw new Error('Taiwan Bank refused access to the rate board');
    const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
    const filename = download.suggestedFilename();
    if (!/^ExchangeRate@\d{12}\.csv$/.test(filename))
      throw new Error('Missing official CSV publication time');
    await download.saveAs(output);
    const [header, ...rows] = (await readFile(output, 'utf8')).trim().split(/\r?\n/);
    if (
      !header.startsWith('幣別,匯率,現金,即期,') ||
      rows.length === 0 ||
      rows.some((line) => {
        const columns = line.split(',');
        return (
          !/^[A-Z]{3}$/.test(columns[0]) ||
          columns[1] !== '本行買入' ||
          columns[11] !== '本行賣出' ||
          columns.length < 14
        );
      })
    )
      throw new Error('Invalid bank CSV header or buy/sell columns');
    await writeFile(output + '.content-disposition', `attachment; filename="${filename}"`);
    console.log(`Official board: ${filename} (${rows.length} currencies)`);
  };
  await Promise.race([refused, load()]);
} finally {
  await browser.close();
}

/** 幣別 SEO 頁面共用元件：17 組幣對頁 SSOT 渲染，含 JSON-LD、常見金額操作與旅遊提示 */

import { Link } from 'react-router-dom';
import { ArrowLeft, HelpCircle, BookOpen, Lightbulb } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SEOHelmet } from './SEOHelmet';
import { PageNavHeader } from './PageNavHeader';
import { AnswerCapsule } from './AnswerCapsule';
import { ExchangeRateApiAttribution } from './ExchangeRateApiAttribution';
import { usePairAmountSEO } from '../hooks/usePairAmountSEO';
import {
  SEO_RATE_EXAMPLES,
  SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT,
  SEO_RATE_EXAMPLES_UPDATE_TIME,
  SEO_RATE_EXAMPLES_UPDATE_TIME_ISO,
} from '../config/generated/seo-rate-examples';
import { buildAmountInsight } from '../config/amountPageInsight';
import { AmountInsightCard } from './AmountInsightCard';
import { AmountConversionTable } from './AmountConversionTable';
import type { AlternativeProvider } from '../config/generated/seo-rate-examples';
import { APP_INFO, getCopyrightNotice } from '../config/app-info';
import {
  buildAmountExchangeRateSpecificationJsonLd,
  buildRateDifferenceSentence,
  getDefaultExampleAmount,
  type FAQEntry,
  type HowToStep,
  type CommonAmountEntry,
  type JsonLdBlock,
  type RelatedGuideLink,
} from '../config/seo-metadata';

export interface CurrencyLandingPageProps {
  currencyCode: string;
  currencyFlag: string;
  currencyName: string;
  title: string;
  description: string;
  pathname: string;
  canonical: string;
  keywords: string[];
  faqEntries: FAQEntry[];
  howToSteps: HowToStep[];
  highlights: string[];
  faqTitle?: string;
  commonAmounts?: CommonAmountEntry[];
  travelTip?: string;
  jsonLd?: JsonLdBlock[];
  direction?: 'to-twd' | 'twd-to-foreign';
  alternativeProviders?: AlternativeProvider[];
  /** 相關攻略連結（hub-and-spoke 內部鏈接，提升主題叢集 SEO）。 */
  relatedGuides?: RelatedGuideLink[];
  /** AEO/GEO 快速答案區塊：AI 引擎直接引用的問答對。 */
  answerCapsule?: FAQEntry[];
}

export function CurrencyLandingPage({
  currencyCode,
  currencyFlag,
  currencyName,
  title,
  description,
  pathname,
  canonical,
  keywords,
  faqEntries,
  howToSteps,
  highlights,
  faqTitle = '常見問題',
  commonAmounts = [],
  travelTip,
  jsonLd,
  direction = 'to-twd',
  alternativeProviders,
  relatedGuides = [],
  answerCapsule = [],
}: CurrencyLandingPageProps) {
  const { t } = useTranslation();
  const isTwdToForeign = direction === 'twd-to-foreign';
  // Wise-pattern：?amount=X 時覆蓋金額專屬 SEO。
  const { seoTitle, seoDescription, seoCanonical, amount, isIndexableAmount } = usePairAmountSEO({
    currencyCode,
    currencyName,
    pathname,
    defaultTitle: title,
    defaultDescription: description,
    defaultCanonical: canonical,
    direction,
  });

  // 靜態匯率（SSG 預渲染用）：供爬蟲在 ?amount= 頁讀取換算結果。
  const rateExample = SEO_RATE_EXAMPLES[currencyCode];
  const cashSell = rateExample?.cashSell ?? null;
  // KRW→TWD 方向台銀比較：估算現金買入率（= 2×bankMid - cashSell）倒數，即 KRW/TWD
  const taiwanBankKrwPerTwd = isTwdToForeign
    ? cashSell !== null
      ? 1 / cashSell
      : null
    : (() => {
        const bankMid = rateExample?.bankMid ?? null;
        const cs = rateExample?.cashSell ?? null;
        if (bankMid === null || cs === null) return null;
        const cashBuy = 2 * bankMid - cs;
        return cashBuy > 0 ? 1 / cashBuy : null;
      })();

  // 金額頁專屬試算（台幣支出進位、收入捨去，消除浮點尾差）；SSG 與 hydration 同源。
  const amountRates =
    rateExample && cashSell !== null
      ? { cashSell, cashBuy: rateExample.cashBuy, marketMid: rateExample.marketMid }
      : null;
  const amountInsight =
    amount !== null && amountRates
      ? buildAmountInsight(currencyCode, amount, direction, amountRates)
      : null;
  const amountResult = amountInsight?.result ?? null;
  const rateDifferenceSentence = buildRateDifferenceSentence({
    currencyCode,
    currencyName,
    direction: isTwdToForeign ? 'twd-to-foreign' : 'to-twd',
    exampleAmount: getDefaultExampleAmount(currencyCode),
    bankMid: rateExample?.bankMid ?? null,
    cashSell,
  });

  // 幣對入口沿用顯示方向。買指定外幣金額時，外幣是收款端，應反推所需台幣。
  const pair = isTwdToForeign ? `from=TWD&to=${currencyCode}` : `from=${currencyCode}&to=TWD`;
  const converterHref =
    amount === null
      ? `/?${pair}`
      : amountInsight?.direction === 'to-twd'
        ? `/?amount=${amount}&from=TWD&to=${currencyCode}&amountMode=target`
        : `/?amount=${amount}&${pair}`;

  // 金額頁以金額專用 ExchangeRateSpecification 取代幣對頁基礎匯率 schema，避免同頁重複同型節點。
  const resolvedJsonLd = (() => {
    if (amount === null || !jsonLd) return jsonLd;

    // 金額頁加入 ExchangeRateSpecification（含換算金額）。
    if (amountResult !== null && cashSell !== null) {
      const amountSchema = isTwdToForeign
        ? buildAmountExchangeRateSpecificationJsonLd(
            'TWD',
            currencyCode,
            Number((1 / cashSell).toFixed(6)),
            amount,
            amountResult,
            'twd-to-foreign',
          )
        : buildAmountExchangeRateSpecificationJsonLd(
            currencyCode,
            'TWD',
            cashSell,
            amount,
            amountResult,
            'to-twd',
          );
      const nonExchangeRateSchemas = jsonLd.filter(
        (schema) => schema['@type'] !== 'ExchangeRateSpecification',
      );
      return [...nonExchangeRateSchemas, amountSchema];
    }

    return jsonLd;
  })();

  // 非索引金額頁只以 canonical 合併回幣對頁；Google 不建議以 noindex 搭配 canonical 選擇。
  const robotsDirective =
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const seoProps = {
    title: seoTitle,
    description: seoDescription,
    pathname,
    canonical: seoCanonical,
    keywords,
    jsonLd: resolvedJsonLd,
    robots: robotsDirective,
    // 僅索引金額頁加入金額層麵包屑。
    breadcrumb: [
      { name: `${APP_INFO.shortName} 首頁`, item: '/' },
      {
        name: isTwdToForeign ? `TWD → ${currencyCode} 匯率` : `${currencyCode} → TWD 匯率`,
        item: `${pathname}/`,
      },
      ...(amount !== null && isIndexableAmount
        ? [
            {
              name: isTwdToForeign
                ? `${amount.toLocaleString('zh-TW')} TWD → ${currencyCode}`
                : `${amount.toLocaleString('zh-TW')} ${currencyCode} → TWD`,
              item: seoCanonical,
            },
          ]
        : []),
    ],
    howTo: {
      name: isTwdToForeign
        ? `如何查看 TWD 對 ${currencyCode} 匯率`
        : `如何查看 ${currencyCode} 對 TWD 匯率`,
      description: `使用 ${APP_INFO.shortName} ${howToSteps.length} 步驟快速換算${currencyName}對台幣，並查看歷史趨勢與多幣別。`,
      steps: howToSteps,
      totalTime: 'PT30S',
    },
  };

  return (
    <>
      <SEOHelmet {...seoProps} />

      {/* Main container - PWA optimized with safe area handling */}
      <div className="min-h-full">
        <div className="fx-reading fx-currency-page px-4 sm:px-6 pt-8 pb-6 max-w-4xl mx-auto">
          {/* 頁面頂部導航：返回 + 麵包屑（PageNavHeader SSOT 模組）。 */}
          <PageNavHeader
            breadcrumbItems={[
              { label: t('nav.home'), href: '/' },
              {
                label: isTwdToForeign ? `TWD → ${currencyCode}` : `${currencyCode} → TWD`,
                href: `${pathname}/`,
              },
            ]}
          />

          {/* Header Section */}
          <header className="mb-6 sm:mb-8">
            <div className="flex items-start gap-3 sm:gap-4">
              <span aria-hidden="true" className="fx-flag text-4xl sm:text-5xl">
                {currencyFlag}
              </span>
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-text leading-tight">
                  {isTwdToForeign
                    ? `台幣換${currencyName}匯率換算器`
                    : `${currencyName}對台幣匯率換算器`}
                </h1>
                <p className="text-text-muted text-sm sm:text-base mt-2 leading-relaxed">
                  {description}
                </p>
                {/* 更新時間戳：Perplexity 新鮮度信號，AI 引擎優先引用有明確更新時間的頁面。 */}
                <p className="text-text-muted text-xs mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary" />
                  {/* 來源缺發布時間時顯示的是本站檢查時間，標籤須如實區分。 */}
                  {SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT ? '臺灣銀行牌告：' : '本站檢查：'}
                  <time dateTime={SEO_RATE_EXAMPLES_UPDATE_TIME_ISO}>
                    {SEO_RATE_EXAMPLES_UPDATE_TIME.slice(0, 16)}
                  </time>
                  （台北時間）
                </p>
              </div>
            </div>
          </header>

          {/* 金額頁專屬試算：實付、與中間價差額、換回金額與來回損失。 */}
          {amountInsight && cashSell !== null && (
            <AmountInsightCard
              insight={amountInsight}
              currencyCode={currencyCode}
              currencyName={currencyName}
              cashSell={cashSell}
              cashBuy={rateExample?.cashBuy}
              converterHref={converterHref}
            />
          )}

          {!(amountInsight && cashSell !== null) && (
            <div className="fx-start-conversion mb-6">
              <h2 className="sr-only">立即換算</h2>
              <Link
                to={converterHref}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-3 bg-primary-strong text-white rounded-xl font-semibold text-sm transition-transform motion-safe:active:scale-[0.98]"
              >
                {isTwdToForeign
                  ? `開始換算 TWD → ${currencyCode}`
                  : `開始換算 ${currencyCode} → TWD`}
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </Link>
            </div>
          )}

          {/* AEO/GEO 快速答案：AI 引擎直接引用的問答對，顯示在頁面頂部提升引用率。 */}
          <AnswerCapsule items={answerCapsule} />

          {/* 精準換匯：為什麼看賣出價 */}
          <section className="mb-6 sm:mb-8">
            <div className="card p-4 sm:p-5">
              <h2 className="font-bold text-text text-sm sm:text-base mb-2">
                為什麼 {APP_INFO.shortName} 比其他工具更精準？
              </h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed mb-3">
                多數匯率工具顯示「中間價」（mid-rate），是買入與賣出的平均值，不是你實際換匯的價格。
                {APP_INFO.shortName} 直接顯示臺灣銀行牌告的「
                <strong className="text-text font-semibold">現金賣出</strong>」價格—— 你去銀行換{' '}
                {currencyName} 現鈔時實際要付的台幣金額。
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                <div className="rounded-xl bg-background p-3">
                  <div className="font-semibold text-text-muted mb-0.5">中間價（Google／XE）</div>
                  <div className="text-text-muted">買入與賣出的平均值</div>
                  <div className="text-text-muted mt-0.5">≠ 實際換匯金額</div>
                </div>
                <div className="rounded-xl bg-primary/5 p-3">
                  <div className="font-semibold text-primary-on-surface mb-0.5">
                    賣出價（{APP_INFO.shortName}）
                  </div>
                  <div className="text-text-muted">臺灣銀行牌告實際報價</div>
                  <div className="text-text-muted mt-0.5">= 銀行實際收你的台幣</div>
                </div>
              </div>
              <p className="text-text-muted text-xs leading-relaxed">{rateDifferenceSentence}</p>
            </div>
          </section>

          {/* Highlights Section */}
          <section className="mb-6 sm:mb-8">
            <div className="flex items-center gap-2 px-1 mb-2 text-text-muted">
              <h2 className="text-[13px] font-semibold">{currencyName}匯率重點</h2>
            </div>

            <div className="card p-4 sm:p-5">
              <ul className="space-y-3 md:grid md:grid-cols-3 md:gap-3 md:space-y-0">
                {highlights.map((highlight, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 md:rounded-xl md:bg-surface md:p-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <span className="text-text text-sm sm:text-base leading-relaxed">
                      {highlight}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* How To Steps Section */}
          <section className="mb-6 sm:mb-8">
            <div className="flex items-center gap-2 px-1 mb-2 text-text-muted">
              <h2 className="text-[13px] font-semibold">使用步驟</h2>
            </div>

            <div className="space-y-3 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
              {howToSteps.map((step) => (
                <div
                  key={step.position}
                  className="card p-4 sm:p-5 flex items-start gap-3 sm:gap-4"
                >
                  <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {step.position}
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                    <h3 className="font-bold text-text text-sm sm:text-base mb-1">{step.name}</h3>
                    <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                      {step.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 常見金額對照表：每列輸出實際試算數字並連到各金額頁。 */}
          {commonAmounts.length > 0 && amountRates && (
            <AmountConversionTable
              entries={commonAmounts}
              rates={amountRates}
              direction={direction}
              currencyCode={currencyCode}
              currencyName={currencyName}
              pathname={pathname.replace(/\/$/, '')}
              currentAmount={amount}
            />
          )}

          {/* Travel Tip Section */}
          {travelTip && (
            <section className="mb-6 sm:mb-8">
              <div className="card p-4 sm:p-5 bg-warning/10 border-transparent">
                <div className="flex items-start gap-3">
                  <Lightbulb
                    className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-text"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-bold text-text text-sm sm:text-base mb-1">
                      旅遊換匯小提示
                    </h3>
                    <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                      {travelTip}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 替代換匯管道比較卡（明洞換匯所等） */}
          {alternativeProviders && alternativeProviders.length > 0 && (
            <section className="mb-6 sm:mb-8" data-testid="provider-comparison-card">
              <div className="flex items-center gap-2 px-1 mb-2 text-text-muted">
                <h2 className="text-[13px] font-semibold">換匯管道比較</h2>
              </div>
              <div className="card p-4 sm:p-5">
                <h3 className="font-bold text-text text-sm sm:text-base mb-3">
                  台銀 vs 現場換匯所比較
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  {/* 臺灣銀行欄：TWD→KRW 顯示現金賣出；KRW→TWD 顯示估算買入率 */}
                  <div className="rounded-xl bg-background p-3">
                    <div className="text-xs font-bold text-text-muted mb-1">
                      {isTwdToForeign ? '臺灣銀行（現金賣出）' : '臺灣銀行（現金買入估算）'}
                    </div>
                    <div className="text-lg font-black text-text">
                      {taiwanBankKrwPerTwd !== null ? taiwanBankKrwPerTwd.toFixed(2) : '—'}{' '}
                      <span className="text-xs font-normal text-text-muted">KRW / TWD</span>
                    </div>
                    <div className="text-xs text-text-muted mt-1">
                      {isTwdToForeign
                        ? `${rateExample?.exampleTWD.toLocaleString()} TWD ≈ ${rateExample?.foreignAtCash.toLocaleString()} KRW`
                        : '估算值；以台銀牌告現金買入率為準'}
                    </div>
                  </div>
                  {/* 替代換匯管道欄 */}
                  {alternativeProviders.map((provider) => {
                    // TWD→KRW: 使用 sell 率（provider.rate），KRW→TWD: 使用 buy 率（provider.rateBuy）
                    // 兩者單位均為 KRW/TWD（46.0 = 1 TWD 換 46 KRW；46.7 = 需 46.7 KRW 換 1 TWD）
                    const displayRate = isTwdToForeign
                      ? provider.rate
                      : (provider.rateBuy ?? provider.rate);
                    const rateLabel = 'KRW / TWD';
                    const exampleAmount = rateExample
                      ? isTwdToForeign
                        ? Math.floor(rateExample.exampleTWD * displayRate)
                        : null // KRW→TWD 方向不顯示台幣換算範例
                      : null;
                    return (
                      <div
                        key={provider.source}
                        data-testid="provider-cell"
                        className="rounded-xl bg-primary/5 p-3"
                      >
                        <div className="text-xs font-bold text-primary-on-surface mb-1">
                          {provider.name}
                        </div>
                        <div className="text-lg font-black text-text">
                          {displayRate.toFixed(2)}{' '}
                          <span className="text-xs font-normal text-text-muted">{rateLabel}</span>
                        </div>
                        {exampleAmount !== null && rateExample && (
                          <div className="text-xs text-text-muted mt-1">
                            {rateExample.exampleTWD.toLocaleString()} TWD ≈{' '}
                            {exampleAmount.toLocaleString()} KRW
                          </div>
                        )}
                        <div className="text-[10px] text-text-muted mt-2">
                          {provider.source} · {provider.rateDate}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10px] text-text-muted leading-relaxed">
                  {isTwdToForeign
                    ? alternativeProviders[0]?.note
                    : `${alternativeProviders[0]?.name ?? '明洞換匯所'}亦提供韓元換台幣服務，現場持韓元現鈔可直接兌換。買入估算匯率，實際以換匯所現場報價為準。`}
                </p>
              </div>
            </section>
          )}

          {/* FAQ Section */}
          <section className="mb-6 sm:mb-8">
            <div className="flex items-center gap-2 px-1 mb-2 text-text-muted">
              <h2 className="text-[13px] font-semibold">{faqTitle}</h2>
            </div>

            <div className="space-y-3 md:max-w-3xl md:mx-auto">
              {faqEntries.map((faq, index) => (
                <details key={index} className="card group" open={index === 0}>
                  <summary className="p-4 sm:p-5 cursor-pointer list-none flex items-start gap-3 hover:bg-surface/50 transition-colors rounded-2xl">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-text text-sm sm:text-base leading-snug pr-4">
                        {faq.question}
                      </h3>
                    </div>
                    <span className="text-text-muted fx-disclosure-chevron transition-transform duration-200 flex-shrink-0">
                      ▼
                    </span>
                  </summary>
                  <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0 ml-11">
                    <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                      {faq.answer}
                    </p>
                    {index === 0 && rateExample && <ExchangeRateApiAttribution />}
                  </div>
                </details>
              ))}
            </div>
          </section>

          {/* 相關攻略（hub-and-spoke 內部鏈接）：依幣別方向提供匯率知識攻略連結 */}
          {relatedGuides.length > 0 && (
            <section className="mb-6">
              <h2 className="text-sm font-bold text-text-muted uppercase tracking-wider px-2 mb-3 flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                相關換算與攻略
              </h2>
              <div className="flex flex-col gap-2">
                {relatedGuides.map((guide) => (
                  <Link
                    key={guide.href}
                    to={guide.href}
                    className="card p-4 sm:p-5 bg-surface border border-border hover:border-primary/40 hover:bg-primary/5 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-5 h-5 text-primary/60 flex-shrink-0 group-hover:text-primary transition-colors" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-text text-sm sm:text-base group-hover:text-primary transition-colors">
                          {guide.label}
                        </p>
                        <p className="text-text-muted text-xs sm:text-sm mt-0.5 leading-relaxed">
                          {guide.description}
                        </p>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-text-muted rotate-180 flex-shrink-0 group-hover:text-primary transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Data Source Notice */}
          <footer className="text-center text-text-muted text-xs opacity-60">
            <p>資料來源：臺灣銀行牌告匯率 · 每 5 分鐘自動更新</p>
            <p className="mt-1">{getCopyrightNotice()}</p>
          </footer>
        </div>
      </div>
    </>
  );
}

export default CurrencyLandingPage;

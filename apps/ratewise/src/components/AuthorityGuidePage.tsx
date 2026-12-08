import { ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PageNavHeader } from './PageNavHeader';
import { SEOHelmet } from './SEOHelmet';
import { AnswerCapsule } from './AnswerCapsule';
import type { AuthorityGuideContent } from '../config/seo-metadata';

const summaryClass =
  'flex cursor-pointer list-none items-center justify-between gap-3 py-4 [&::-webkit-details-marker]:hidden';
const chevronClass = 'shrink-0 text-text-muted transition-transform group-open:rotate-180';

interface AuthorityGuidePageProps {
  page: AuthorityGuideContent;
}

export function AuthorityGuidePage({ page }: AuthorityGuidePageProps) {
  const { t } = useTranslation();
  return (
    <>
      <SEOHelmet
        title={page.title}
        description={page.description}
        pathname={page.pathname}
        breadcrumb={page.breadcrumb}
        jsonLd={page.jsonLd}
        ogType="article"
      />

      <div className="min-h-screen">
        <div className="container mx-auto max-w-5xl px-4 py-8">
          {/* 頁面頂部導航：返回 + 麵包屑（PageNavHeader SSOT 模組）。 */}
          <PageNavHeader
            breadcrumbItems={[
              { label: t('nav.home'), href: '/' },
              { label: page.heading, href: page.pathname },
            ]}
          />

          <header className="mb-6">
            <h1 className="mb-3 text-3xl font-bold leading-tight text-text">{page.heading}</h1>
            <p className="max-w-3xl text-base leading-7 text-text-muted">{page.intro}</p>
          </header>

          <AnswerCapsule items={page.answerCapsule ?? []} />

          <section className="mb-6 card p-5">
            <h2 className="mb-3 text-lg font-bold text-text">重點整理</h2>
            <ol className="space-y-2.5 text-[15px] text-text">
              {page.highlights.map((highlight, index) => (
                <li key={highlight} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <span className="leading-6">{highlight}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* 詳細說明收合呈現：內容仍在 HTML（SEO／AEO 可讀），畫面只先顯示標題。 */}
          <div className="divide-y divide-border/50 card">
            {page.sections.map((section) => (
              <details key={section.title} className="group px-5">
                <summary className={summaryClass}>
                  <h2 className="text-base font-semibold text-text">{section.title}</h2>
                  <ChevronDown size={18} aria-hidden="true" className={chevronClass} />
                </summary>
                <div className="space-y-3 pb-5 text-[15px] text-text-muted">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="leading-7">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </details>
            ))}
          </div>

          {page.faqContent && page.faqContent.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 text-lg font-bold text-text">常見問題</h2>
              <div className="divide-y divide-border/50 card">
                {page.faqContent.map((item) => (
                  <details key={item.question} className="group px-5">
                    <summary className={summaryClass}>
                      <h3 className="text-[15px] font-semibold text-text">{item.question}</h3>
                      <ChevronDown size={18} aria-hidden="true" className={chevronClass} />
                    </summary>
                    <p className="pb-5 text-[15px] leading-7 text-text-muted">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {page.relatedGuides && page.relatedGuides.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 text-lg font-bold text-text">相關攻略</h2>
              <div className="divide-y divide-border/50 card">
                {page.relatedGuides.map((guide) => (
                  <Link
                    key={guide.href}
                    to={guide.href}
                    className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-primary/5"
                  >
                    <div>
                      <p className="font-medium text-text">{guide.label}</p>
                      <p className="mt-0.5 text-sm text-text-muted">{guide.description}</p>
                    </div>
                    <ChevronRight
                      size={18}
                      aria-hidden="true"
                      className="shrink-0 text-text-muted"
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {page.relatedCurrencies && page.relatedCurrencies.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 text-lg font-bold text-text">相關幣別</h2>
              <div className="flex flex-wrap gap-2">
                {page.relatedCurrencies.map((currency) => (
                  <Link
                    key={currency.code}
                    to={currency.href}
                    className="inline-flex items-center rounded-full bg-surface-elevated px-4 py-2 text-sm font-medium text-text transition-colors hover:bg-primary/10 hover:text-primary"
                  >
                    {currency.label}
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="mt-8 rounded-2xl bg-primary/5 p-6">
            <h2 className="mb-2 text-xl font-semibold text-text">{page.ctaTitle}</h2>
            <p className="text-text-muted">{page.ctaDescription}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/"
                className="inline-flex items-center rounded-lg bg-primary px-5 py-3 font-semibold text-white transition-colors hover:bg-primary/90"
              >
                開始換算
              </Link>
              <Link
                to="/faq/"
                className="inline-flex items-center rounded-lg border border-primary/20 px-5 py-3 font-semibold text-primary transition-colors hover:bg-primary/5"
              >
                查看 FAQ
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

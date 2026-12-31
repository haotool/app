/**
 * SEO 內容頁共用的返回導覽與麵包屑區塊。
 */

import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Breadcrumb, type BreadcrumbItem } from './Breadcrumb';

export interface PageNavHeaderProps {
  breadcrumbItems: BreadcrumbItem[];
  fallbackHref?: string;
  className?: string;
}

export function PageNavHeader({
  breadcrumbItems,
  fallbackHref = '/',
  className = '',
}: PageNavHeaderProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallbackHref);
    }
  };

  return (
    <div
      // -mt-8 抵消內容頁容器的 py-8 頂部留白，讓導覽列貼齊頂端（含安裝後 PWA）；
      // 頁面檔不需各自改 padding，避免版面調整牽動 sitemap lastmod。
      className={`fx-breadcrumb-bar sticky top-0 z-20 -mx-4 -mt-8 px-4 pb-2.5 mb-6
        pt-[calc(var(--status-bar-tint-height,0px)+0.625rem)]
        bg-background
        border-b border-border/50 ${className}`}
    >
      <div className="flex min-h-[44px] items-center gap-3">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 cursor-pointer
            text-sm font-medium text-primary
            transition-colors hover:text-primary-hover"
          aria-label={t('common.back')}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('common.back')}</span>
        </button>

        <span className="h-4 w-px bg-border/60 shrink-0" aria-hidden="true" />

        <Breadcrumb items={breadcrumbItems} />
      </div>
    </div>
  );
}

export default PageNavHeader;

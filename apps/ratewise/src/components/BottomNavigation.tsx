/** BottomNavigation：行動版四頁導覽列。 */

import React, { useTransition } from 'react';
import { matchPath, useNavigate, useLocation, useHref } from 'react-router-dom';
import { ArrowRightLeft, Globe, Star, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** 導覽項目型別。 */
interface NavItem {
  path: string;
  labelKey: string;
  ariaLabelKey: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean; strokeWidth?: number }>;
}

/** 導覽項目設定（使用 i18n key）。 */
const navItems: NavItem[] = [
  {
    path: '/',
    labelKey: 'nav.singleCurrency',
    ariaLabelKey: 'nav.singleCurrencyFull',
    icon: ArrowRightLeft,
  },
  {
    path: '/multi',
    labelKey: 'nav.multiCurrency',
    ariaLabelKey: 'nav.multiCurrencyFull',
    icon: Globe,
  },
  {
    path: '/favorites',
    labelKey: 'nav.favorites',
    ariaLabelKey: 'nav.favoritesFull',
    icon: Star,
  },
  {
    path: '/settings',
    labelKey: 'nav.settings',
    ariaLabelKey: 'nav.settingsFull',
    icon: Settings,
  },
];

interface BottomNavigationItemProps {
  item: NavItem;
  isActive: boolean;
  isPending: boolean;
  onNavigate: (event: React.MouseEvent<HTMLAnchorElement>, path: string) => void;
  t: (key: string) => string;
}

function BottomNavigationItem({
  item,
  isActive,
  isPending,
  onNavigate,
  t,
}: BottomNavigationItemProps) {
  const resolvedHref = useHref(item.path);
  // canonical 一律尾斜線，避免爬蟲每次經 308 轉址。
  const href = resolvedHref.endsWith('/') ? resolvedHref : `${resolvedHref}/`;
  const Icon = item.icon;

  return (
    <a
      href={href}
      onClick={(event) => onNavigate(event, item.path)}
      className="flex-1 h-full flex flex-col items-center justify-center gap-0.5 relative group touch-manipulation"
      aria-label={t(item.ariaLabelKey)}
      aria-current={isActive ? 'page' : undefined}
    >
      {/* 圖示＋標籤：未選灰、選中主色；按下時整組輕微縮放（0.94）。 */}
      <div
        className={`relative flex flex-col items-center gap-1 transition-transform duration-150 ease-out group-active:scale-[0.94] ${
          isActive ? 'text-primary-on-surface' : 'text-text-muted'
        } ${isPending ? 'opacity-70' : ''}`}
      >
        <Icon className="h-6 w-6" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden={true} />
        {/* 等待指示點：chunk 載入中時顯示 */}
        {isPending && (
          <span
            className="absolute -right-1 -top-0.5 h-1.5 w-1.5 animate-pulse rounded-full bg-primary"
            aria-hidden="true"
          />
        )}
        <span className={`text-caption leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
          {t(item.labelKey)}
        </span>
      </div>
    </a>
  );
}

/** 底部導覽列（含安全區域）：實色底＋細分隔線，選中以主色呈現。 */
export function BottomNavigation() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [isPending, startTransition] = useTransition();
  const [pendingPath, setPendingPath] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isPending) setPendingPath(null);
  }, [isPending]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    if (path === location.pathname) return;
    setPendingPath(path);
    startTransition(() => {
      navigate(path);
    });
  };

  return (
    <nav
      className="
        fx-bottom-nav fixed bottom-0 inset-x-0 z-30
        bg-surface
        border-t border-border/60
        md:hidden
        pb-[env(safe-area-inset-bottom,0px)]
      "
      aria-label={t('nav.mainNavigation')}
    >
      <div className="flex h-14 max-w-md mx-auto relative px-4">
        {navItems.map((item) => {
          const isActive = matchPath(item.path, location.pathname) !== null;
          const isThisPending = isPending && pendingPath === item.path;

          return (
            <BottomNavigationItem
              key={item.path}
              item={item}
              isActive={isActive}
              isPending={isThisPending}
              onNavigate={handleNavClick}
              t={t}
            />
          );
        })}
      </div>
    </nav>
  );
}

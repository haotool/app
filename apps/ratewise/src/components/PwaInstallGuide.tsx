import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { ArrowUpRight, Compass, Download, ExternalLink, MoreHorizontal, X } from 'lucide-react';
import { APP_INFO } from '../config/app-info';
import { notificationTokens } from '../config/design-tokens';
import {
  type PwaInstallEnvironment,
  readPwaInstallEnvironmentFromBrowser,
} from '../utils/pwaInstallGuide';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISSED_KEY = 'ratewise:pwa-install-guide-dismissed:v1';
const SHOW_DELAY_MS = 1800;

function getAssetPath(fileName: string) {
  const basePath = import.meta.env.BASE_URL || '/';
  return `${basePath}pwa-install/${fileName}`;
}

function hasDismissedGuide() {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

function rememberDismissedGuide() {
  try {
    sessionStorage.setItem(DISMISSED_KEY, 'true');
  } catch {
    // Storage may be blocked in some in-app browsers; closing still works for the current render.
  }
}

function getGuideCopy(environment: PwaInstallEnvironment, t: TFunction) {
  const appName = APP_INFO.shortName;

  if (environment.inAppBrowser) {
    return {
      title: t('pwaInstall.inAppTitle'),
      description: t('pwaInstall.inAppDescription', { appName }),
      steps: [
        t('pwaInstall.inAppStep1'),
        t('pwaInstall.inAppStep2'),
        t('pwaInstall.inAppStep3', { appName }),
      ],
      posterPlatform: environment.platform === 'android' ? 'android' : 'ios',
    } as const;
  }

  if (environment.platform === 'android') {
    return {
      title: t('pwaInstall.androidTitle', { appName }),
      description: t('pwaInstall.androidDescription'),
      steps: [
        t('pwaInstall.androidStep1'),
        t('pwaInstall.androidStep2'),
        t('pwaInstall.androidStep3'),
      ],
      posterPlatform: 'android',
    } as const;
  }

  return {
    title: t('pwaInstall.iosTitle', { appName }),
    description: t('pwaInstall.iosDescription'),
    steps: [
      t('pwaInstall.iosStep1'),
      t('pwaInstall.iosStep2'),
      t('pwaInstall.iosStep3'),
      t('pwaInstall.iosStep4'),
    ],
    posterPlatform: 'ios',
  } as const;
}

/**
 * 內建瀏覽器專屬的右上角動態指引。
 * 以彈跳箭頭與擴散光環引導使用者注意宿主 App 右上角的 ... 選單。
 * 純視覺提示（pointer-events-none + aria-hidden），不攔截點擊。
 */
function InAppBrowserCornerPointer() {
  const { t } = useTranslation();
  return (
    <div
      data-testid="inapp-corner-pointer"
      className="pointer-events-none fixed right-3 top-[calc(env(safe-area-inset-top,0px)+0.5rem)] z-[60] flex animate-point-up-right items-center gap-1.5"
      aria-hidden="true"
    >
      <span className="rounded-full bg-[rgb(var(--color-text))]/85 px-2.5 py-1 text-caption font-bold text-white shadow-card backdrop-blur">
        {t('pwaInstall.openMenuHint')}
      </span>
      <span className="relative inline-flex h-8 w-8 items-center justify-center">
        <span
          className="absolute inset-0 rounded-full bg-primary/40 animate-attention-ring"
          aria-hidden="true"
        />
        <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-card">
          <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
        </span>
      </span>
    </div>
  );
}

export function PwaInstallGuide() {
  if (typeof window === 'undefined') return null;

  return <PwaInstallGuideClient />;
}

function PwaInstallGuideClient() {
  const { t } = useTranslation();
  const [environment, setEnvironment] = React.useState<PwaInstallEnvironment | null>(null);
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = React.useState(false);
  const [posterFailed, setPosterFailed] = React.useState(false);

  React.useEffect(() => {
    const currentEnvironment = readPwaInstallEnvironmentFromBrowser();
    setEnvironment(currentEnvironment);

    if (!currentEnvironment.shouldShowGuide || hasDismissedGuide()) {
      return;
    }

    const timer = window.setTimeout(() => setIsVisible(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    const currentEnvironment = readPwaInstallEnvironmentFromBrowser();
    if (!currentEnvironment.shouldShowGuide || currentEnvironment.platform !== 'android') {
      return;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      rememberDismissedGuide();
      setIsVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  React.useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        rememberDismissedGuide();
        setIsVisible(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible]);

  if (!environment?.shouldShowGuide || !isVisible) {
    return null;
  }

  const guide = getGuideCopy(environment, t);
  const posterPrefix =
    guide.posterPlatform === 'android' ? 'android-install-guide-v2' : 'ios-install-guide-v2';
  const canUseNativeInstall = environment.platform === 'android' && deferredPrompt !== null;

  const close = () => {
    rememberDismissedGuide();
    setIsVisible(false);
  };

  const install = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      rememberDismissedGuide();
      setIsVisible(false);
    }
    setDeferredPrompt(null);
  };

  const isInAppBrowser = Boolean(environment.inAppBrowser);

  return (
    <>
      {isInAppBrowser ? <InAppBrowserCornerPointer /> : null}
      <aside
        className={`${notificationTokens.position} pointer-events-none -translate-x-1/2`}
        style={
          {
            '--notification-mobile-top-offset': notificationTokens.mobileTopOffset,
          } as React.CSSProperties
        }
        role="dialog"
        aria-modal="false"
        aria-labelledby="pwa-install-guide-title"
        aria-describedby="pwa-install-guide-description"
      >
        <div
          className={`pointer-events-auto relative overflow-hidden ${notificationTokens.borderRadius} ${notificationTokens.shadow} border border-brand-border/60 bg-[rgb(var(--color-surface))] text-[rgb(var(--color-text))]`}
        >
          <div
            className={`absolute -right-4 -top-4 ${notificationTokens.decoration.size} rounded-full ${notificationTokens.decoration.topRight} ${notificationTokens.decoration.blur}`}
            aria-hidden="true"
          />
          <div
            className={`absolute -bottom-4 -left-4 ${notificationTokens.decoration.size} rounded-full ${notificationTokens.decoration.bottomLeft} ${notificationTokens.decoration.blur}`}
            aria-hidden="true"
          />

          <button
            type="button"
            className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[rgb(var(--color-text))] shadow-sm backdrop-blur transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={t('pwaInstall.closeAria')}
            onClick={close}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          {!posterFailed && (
            <picture>
              <source srcSet={getAssetPath(`${posterPrefix}.avif`)} type="image/avif" />
              <source srcSet={getAssetPath(`${posterPrefix}.webp`)} type="image/webp" />
              <img
                src={getAssetPath(`${posterPrefix}.png`)}
                alt={guide.title}
                width={640}
                height={960}
                className="block h-[min(32vh,14rem)] w-full bg-[#f3f8fe] object-contain"
                loading="lazy"
                decoding="async"
                onError={() => setPosterFailed(true)}
              />
            </picture>
          )}

          <div className="relative space-y-3 px-4 pb-4 pt-3">
            <div className="flex items-start gap-3 pr-8">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-icon-from to-brand-icon-to text-white shadow-card">
                {environment.inAppBrowser ? (
                  <ExternalLink className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Download className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h2 id="pwa-install-guide-title" className="text-sm font-black leading-5">
                  {guide.title}
                </h2>
                <p
                  id="pwa-install-guide-description"
                  className="mt-1 text-xs leading-5 text-[rgb(var(--color-text-muted))]"
                >
                  {guide.description}
                </p>
              </div>
            </div>

            <ol className="grid gap-2 text-xs font-semibold text-[rgb(var(--color-text-secondary))]">
              {guide.steps.map((step, index) => {
                // 內建瀏覽器流程：第一步（點右上角 ...）為關鍵動作，給予最強動效強調。
                const isPrimaryStep = isInAppBrowser && index === 0;
                const StepIcon = isInAppBrowser
                  ? index === 0
                    ? MoreHorizontal
                    : index === 1
                      ? Compass
                      : null
                  : null;

                return (
                  <li
                    key={step}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors ${
                      isPrimaryStep
                        ? 'border-primary/60 bg-primary/5 ring-1 ring-primary/30'
                        : 'border-[rgb(var(--color-border))] bg-[rgb(var(--color-surface-elevated))]'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        isPrimaryStep
                          ? 'animate-pulse-soft bg-primary text-white'
                          : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">{step}</span>
                    {StepIcon ? (
                      <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center">
                        {isPrimaryStep ? (
                          <span
                            className="absolute inset-0 rounded-full bg-primary/30 animate-attention-ring"
                            aria-hidden="true"
                          />
                        ) : null}
                        <StepIcon
                          className={`relative h-4 w-4 text-primary ${
                            isPrimaryStep ? 'animate-wiggle' : 'animate-pulse-soft'
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ol>

            {canUseNativeInstall ? (
              <button
                type="button"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-bold text-white shadow-card transition hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                onClick={() => void install()}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {t('pwaInstall.installNow', { appName: APP_INFO.shortName })}
              </button>
            ) : null}
          </div>
        </div>
      </aside>
    </>
  );
}

export default PwaInstallGuide;

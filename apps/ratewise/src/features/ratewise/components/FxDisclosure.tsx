import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, type LucideIcon } from 'lucide-react';

interface Props {
  icon: LucideIcon;
  title: string;
  preview: string;
  children: ReactNode;
  testId: string;
}

/** 保留原生開合、焦點及鍵盤行為。摘要不依賴展開狀態，換幣後會同步更新。 */
export function FxDisclosure({ icon: Icon, title, preview, children, testId }: Props) {
  const { i18n } = useTranslation();
  return (
    <details
      lang={i18n?.resolvedLanguage ?? i18n?.language}
      data-testid={testId}
      className="fx-panel"
    >
      <summary>
        <span className="fx-panel-symbol">
          <Icon size={17} aria-hidden="true" />
        </span>
        <span className="fx-panel-title">{title}</span>
        <span className="fx-panel-preview">{preview}</span>
        <ChevronDown className="fx-panel-arrow" size={17} aria-hidden="true" />
      </summary>
      <div className="fx-panel-body">{children}</div>
    </details>
  );
}

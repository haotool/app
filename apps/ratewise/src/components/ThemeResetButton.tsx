import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ThemeResetButtonProps {
  onReset: () => void;
  className: string;
  disabled?: boolean;
}

export function ThemeResetButton({ onReset, className, disabled }: ThemeResetButtonProps) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirming]);

  return (
    <button
      type="button"
      className={className}
      disabled={disabled}
      aria-live="polite"
      onClick={() => {
        if (confirming) {
          setConfirming(false);
          onReset();
        } else {
          setConfirming(true);
        }
      }}
    >
      {t(confirming ? 'customTheme.confirmReset' : 'customTheme.reset')}
    </button>
  );
}

import { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface Props {
  query: string;
  onChange: (query: string) => void;
}

export function CurrencySearch({ query, onChange }: Props) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    onChange('');
    input.current?.focus();
  };
  return (
    <div className="fx-search">
      <Search size={17} aria-hidden="true" />
      <input
        type="search"
        ref={input}
        aria-label={t('fxUi.searchCurrency')}
        placeholder={t('fxUi.searchCurrency')}
        value={query}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && query && !event.nativeEvent.isComposing) {
            event.preventDefault();
            clear();
          }
        }}
      />
      {query && (
        <button type="button" onClick={clear} aria-label={t('fxUi.clearSearch')}>
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

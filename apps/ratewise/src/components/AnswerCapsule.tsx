import { ChevronDown, MessageCircleQuestion } from 'lucide-react';
import type { FAQEntry } from '../config/seo-metadata';

interface AnswerCapsuleProps {
  title?: string;
  items: FAQEntry[];
}

/** 第一題直接顯示。其他答案保留於預渲染 HTML，未載入 JavaScript 也能閱讀。 */
export function AnswerCapsule({ title = '快速答案', items }: AnswerCapsuleProps) {
  if (items.length === 0) return null;
  return (
    <section className="fx-answers mb-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-primary">
        <MessageCircleQuestion size={17} aria-hidden="true" />
        {title}
      </h2>
      {items.map((item, index) => (
        <details key={item.question} open={index === 0}>
          <summary>
            <h3>{item.question}</h3>
            <ChevronDown className="shrink-0 text-text-muted" size={17} aria-hidden="true" />
          </summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </section>
  );
}

import type { FAQEntry } from '../config/seo-metadata';

interface AnswerCapsuleProps {
  title?: string;
  items: FAQEntry[];
}

export function AnswerCapsule({ title = '快速答案', items }: AnswerCapsuleProps) {
  if (items.length === 0) return null;

  return (
    <section className="mb-6 rounded-2xl bg-primary/5 p-5">
      <h2 className="mb-3 text-lg font-bold text-text">{title}</h2>
      <div className="divide-y divide-primary/10">
        {items.map((item) => (
          <article key={item.question} className="py-3 first:pt-0 last:pb-0">
            <h3 className="mb-1 text-[15px] font-semibold text-text">{item.question}</h3>
            <p className="text-sm leading-6 text-text-muted">{item.answer}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

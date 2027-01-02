/** 使用完整頁面導覽，進入遊戲後才載入 繪圖引擎。 */
export default function RevueltoCard() {
  return (
    <a
      href="/revuelto-drive/"
      className="press press-scale focus-ring mt-8 flex flex-col items-center gap-4 overflow-hidden rounded-card border border-border bg-surface p-6 text-center hover:border-primary md:flex-row md:gap-8 md:text-left"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 236 116"
        className="w-52 shrink-0 text-primary-strong"
        fill="none"
      >
        <circle cx="172" cy="33" r="26" fill="currentColor" opacity="0.14" />
        <path
          d="M4 68 49 24l25 23 39-33 41 37 13-10 32 26h33"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M7 108h222M16 85h29m-12 10h23"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M51 90 55 66l32-5 28-18h39l30 20 29 10 6 16-15 5H58Z" fill="currentColor" />
        <path d="m98 61 20-13h31l19 13Z" className="fill-surface" />
        <path d="m192 71 19 5-8 3-14-6M55 72l20 1-9 5H54Z" className="fill-surface" />
        {[85, 181].map((cx) => (
          <g key={cx}>
            <circle
              cx={cx}
              cy="92"
              r="15"
              fill="currentColor"
              className="stroke-surface"
              strokeWidth="3"
            />
            <circle cx={cx} cy="92" r="5" className="fill-surface" />
          </g>
        ))}
      </svg>
      <div className="flex-1">
        <h2 className="text-xl font-bold text-text">Revuelto Drive 台灣公路賽車</h2>
        <p className="mt-2 text-text-muted">
          11 款跑車、10 條台灣公路。挑戰台 21 線山道計時、北宜甩尾與阿里山林鐵追時。
        </p>
      </div>
      <span className="shrink-0 font-semibold text-primary-strong">
        開始遊戲 <span aria-hidden="true">→</span>
      </span>
    </a>
  );
}

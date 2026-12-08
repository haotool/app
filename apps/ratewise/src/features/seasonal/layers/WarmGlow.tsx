/**
 * 暖光：只在畫面頂端透出一道柔和燭光，像燈從上方灑下；
 * 不貼左右邊緣，避免暖色蓋在卡片、按鈕與數字上。
 */
export default function WarmGlow() {
  return (
    <div aria-hidden="true" className="rw-season-layer inset-x-0 top-0 h-64 overflow-hidden">
      <span
        className="rw-season-glow absolute -left-[20%] -top-40 h-72 w-[140%]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgb(255 196 128 / 0.32), rgb(255 196 128 / 0) 70%)',
          ['--rw-glow-duration' as string]: '9s',
        }}
      />
    </div>
  );
}

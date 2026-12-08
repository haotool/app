/** 暖光散景：圓心在畫面外，只在邊緣透出燭光般的暖暈，不壓在卡片與數字上。 */
// 以負位移貼邊，圓心落在視窗外約 1/5 直徑處。
const GLOWS = [
  { style: { left: -190, top: '8%' }, size: 300, duration: 9, delay: 0 },
  { style: { right: -160, top: -120 }, size: 260, duration: 7, delay: 1.5 },
  { style: { right: -200, top: '44%' }, size: 320, duration: 10, delay: 3 },
  { style: { left: -190, top: '62%' }, size: 300, duration: 8, delay: 2 },
  { style: { left: '30%', bottom: -190 }, size: 280, duration: 9.5, delay: 4 },
];

export default function WarmGlow() {
  return (
    <div aria-hidden="true" className="rw-season-layer inset-0 overflow-hidden opacity-30">
      {GLOWS.map((glow, index) => (
        <span
          key={index}
          className="rw-season-glow absolute"
          style={{
            ...glow.style,
            width: glow.size,
            height: glow.size,
            animationDelay: `${glow.delay}s`,
            ['--rw-glow-duration' as string]: `${glow.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

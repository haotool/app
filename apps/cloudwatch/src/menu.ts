import { icon } from './icons';
import { regions, region, sector, perRegion, total } from './maps';
import type { Logbook } from './save';
import { condition, weather, perks, offers, initialHP } from './expedition';
import {
  cost,
  preview,
  upgradeCost,
  refund,
  WAVES,
  type Game,
  type Mob,
  type Kind,
} from './engine';

export const two = (n: number) => String(n).padStart(2, '0');
export const title = (id: number) => regions[region(id)] + ' · ' + two(sector(id));
const units: Record<Kind, [string, string]> = {
  bolt: ['疾風弩', '快速單體'],
  bomb: ['烈焰砲', '範圍爆破'],
  ice: ['冰晶塔', '群體緩速'],
};
const enemies: Record<Mob, string> = { bat: '夜蝠', dash: '疾行獸', tank: '重甲龜', boss: '魔王' };
const badges = ['sky', 'sunset', 'snow'];
const medal = (n: number) =>
  [1, 2, 3]
    .map((i) => '<span class="' + (i <= n ? 'lit' : '') + '">' + icon('star') + '</span>')
    .join('');
export function button(cmd: string, label: string, style = 'soft', aria = '') {
  return (
    '<button data-cmd="' +
    cmd +
    '" class="' +
    style +
    '" ' +
    (aria ? 'aria-label="' + aria + '"' : '') +
    '>' +
    label +
    '</button>'
  );
}
const soundButton = (enabled: boolean) =>
  button('sound', icon(enabled ? 'sound' : 'mute'), 'round', enabled ? '關閉聲音' : '開啟聲音');
export const screenButton = () =>
  document.fullscreenEnabled ? button('full', icon('screen'), 'round', '切換全螢幕') : '';
export function home(book: Logbook, offline: string) {
  const resume = book.save;
  const cleared = book.stars.filter(Boolean).length;
  return `<section class="home"><div class="dust">${Array.from({ length: 15 }, (_, i) => '<i style="left:' + ((i * 31) % 100) + '%;animation-delay:-' + (i % 9) + 's;animation-duration:' + (6 + (i % 6)) + 's"></i>').join('')}</div>
 <div class="controls">${soundButton(book.sound)}${screenButton()}${button('guide', icon('guide'), 'round', '飛行手冊')}</div>
 <div class="intro"><div class="brand"><div class="wings"><b></b>${icon('plane')}<b></b></div>
 <h1>雲海守衛</h1><div class="english">CLOUDWATCH</div></div>
 <div class="actions">
 ${button(resume ? 'resume' : 'play', icon('play') + (resume ? '繼續守城' : '開始出擊'), 'primary launch')}
 ${button('maps', icon('map') + ' 選擇空域', 'secondary')}
 <div class="career">${resume ? title(resume.map) + '\u3000' + (resume.endless ? '無盡' : '') + '第 ' + Math.max(1, resume.wave) + ' 波' : icon('trophy') + ' 戰役 ' + cleared + ' / ' + total + '\u3000' + icon('star') + ' ' + book.stars.reduce((a, b) => a + b, 0)}</div>
 </div></div><div class="offline ${offline.includes('就緒') ? '' : 'error'}" id="offline">${offline}</div></section>`;
}
export function selectMap(book: Logbook) {
  return `<section class="select"><header>${button('home', icon('back'), 'round', '返回主畫面')}<h2>選擇空域</h2><span class="small">${icon('trophy')} 實戰 ${Math.floor(book.seconds / 3600)}h ${Math.floor(book.seconds / 60) % 60}m · 無盡紀錄\u3000${book.best} 波</span></header>
 <div class="worlds">${regions.map((name, i) => button('region-' + i, `<div class="cover" style="background-image:url(./region${i}.webp)"></div><span class="roman">0${i + 1}</span><div class="desc"><small>${['初航', '進階', '精英'][i]}\u3000·\u3000${book.stars.slice(i * perRegion, (i + 1) * perRegion).filter(Boolean).length} / ${perRegion}</small><strong>${name} ${icon('next')}</strong></div>`, 'world ' + badges[i])).join('')}</div></section>`;
}
export function selectLevel(book: Logbook, id: number) {
  const r = region(id);
  const first = r * perRegion + Math.floor((sector(id) - 1) / 12) * 12;
  const [name, info] = weather[condition(id)];
  return `<section class="select"><header>${button('maps', icon('back'), 'round', '返回空域')}<h2>${regions[r]}</h2><span class="small">${icon('star')} ${book.stars.slice(r * perRegion, (r + 1) * perRegion).reduce((a, b) => a + b, 0)} / ${perRegion * 3}</span></header>
 <div class="levels"><div class="list"><div class="grid">${Array.from({ length: 12 }, (_, i) => button('pick-' + (first + i), two(sector(first + i)) + '<div>' + medal(book.stars[first + i]) + '</div>', 'level ' + (id === first + i ? 'active' : ''))).join('')}</div>
 <div class="pages">${button('prev', icon('back'), 'round', '上一頁')}<span>${Math.floor((sector(id) - 1) / 12) + 1}\u3000/\u300010</span>${button('next', icon('next'), 'round', '下一頁')}</div></div>
 <div class="detail" style="background-image:linear-gradient(transparent 0%,#082037f2 51%),url(./region${r}.webp)">
 <strong>${two(sector(id))}\u3000${name}</strong><p>${info}</p><div class="pair">${button('endless', '無盡', 'soft')}${button('begin', '出擊 ' + icon('play'), 'primary')}</div></div></div></section>`;
}
export const panel = (heading: string, content: string, cls = '') =>
  `<section class="shade"><div class="panel ${cls}"><h2>${heading}</h2>${content}</div></section>`;
export function guide(offline: string) {
  return panel(
    '飛行手冊',
    `<div class="manual"><p><b>守住風車</b>\u3000點地基上的＋造塔，再點塔升級或出售。按「迎戰」出兵，360 個程序生成戰場，每關撐過 8 波就贏。魔王突破會扣 10 點耐久。</p><p><b>搭配火力</b>\u3000轉彎處放冰晶塔，讓烈焰砲轟炸聚集的敵人。疾風弩專攻落單敵人。敵群靠近終點時呼叫赤翼空襲。</p><p><b>指揮戰場</b>\u3000每擊退 12 隻可開啟 8 秒雙倍攻速。速度鍵可切 1、2、4 倍，連戰會自動迎接下一波。拖曳空地旋轉，雙指縮放。鏡頭鍵回正。戰鬥中選塔會放慢時間，切到其他 App 自動暫停。</p><p><b>搭機前</b>\u3000${offline}。用 Safari 分享或 Chrome 選單加入主畫面，再從圖示開啟並確認離線就緒。存檔留在此裝置與瀏覽器。</p></div>${button('home', '準備好了', 'primary')}`,
    'guide',
  );
}
export const confirmNew = () =>
  panel(
    '替換進行中的戰局？',
    '<p>已取得的星章和紀錄會保留。</p><div class="pair">' +
      button('cancel', '取消') +
      button('replace', '開始新局', 'primary') +
      '</div>',
  );
export function paused(g: Game, book: Logbook) {
  const [name, info] = weather[condition(g.map)];
  return panel(
    '暫停指揮',
    `<p>${title(g.map)} · ${name}<br>${info}</p><div class="skillList">${[...new Set(g.perks)].map((p) => perks[p][0] + ' ×' + g.perks.filter((k) => k === p).length).join('\u3000')}</div><div class="pair">${soundButton(book.sound)}${screenButton()}${button('leave', '存檔離開')}${button('unpause', '繼續', 'primary')}</div>`,
  );
}
export function award(g: Game) {
  return panel(
    '挑選空投補給',
    `<p>第 ${g.wave} 波守住了，選一項強化至本局結束。</p><div class="choices">${offers(
      g.map,
      g.wave,
    )
      .map((p) =>
        button(
          'perk-' + p,
          `<i class="gear ${{ power: 'bomb', haste: 'bolt', repair: 'ice', pierce: 'bolt', wealth: 'strike', blast: 'bomb', frost: 'ice', storm: 'strike' }[p]}"></i><strong>${perks[p][0]}</strong><small>${p === 'wealth' ? '立即獲得 ' + (40 + 20 * g.wave) + ' 金幣，後續收入 +15%' : perks[p][1]}</small>`,
          'choice',
        ),
      )
      .join('')}</div>`,
    'award',
  );
}
export const starsFor = (g: Game) =>
  g.lives === initialHP(g.map) ? 3 : g.lives >= initialHP(g.map) * 0.5 ? 2 : 1;
export function result(g: Game) {
  const win = g.phase === 'won';
  return panel(
    win ? '空域守住了！' : g.endless ? '無盡遠征結束' : '燈塔失守',
    `
 ${win ? '<div class="medal">' + medal(starsFor(g)) + '</div>' : ''}
 <p>${title(g.map)}\u3000·\u3000守住 ${win ? g.wave : g.wave - 1} 波<br>擊退 ${g.kills} 隻\u3000·\u3000${Math.floor(g.time / 60)} 分 ${Math.floor(g.time % 60)} 秒</p>
 ${win ? '' : '<p>試試在迴轉處集中火力，留空襲對付快攻。</p>'}
 <div class="pair">${button('leave', '主畫面')}${button('restart', '再戰一局', win ? 'soft' : 'primary')}${win && g.map < total - 1 ? button('advance', '下一關', 'primary') : ''}</div>`,
  );
}
function shop(g: Game, selected: number) {
  const t = g.towers.find((t) => t.pad === selected);
  const close = button('deselect', icon('close'), 'round', '關閉');
  const item = (k: Kind, cmd: string, label: string, price: number) =>
    button(
      cmd,
      `<i data-price="${price}" class="gear ${k}"></i><div><b>${label}</b><small>${Number.isFinite(price) ? icon('coin') + ' ' + price : '已滿級'}</small></div>`,
      'buy ' + (g.gold < price ? 'dim' : ''),
    );
  if (t)
    return `<div class="shop">${item(t.kind, 'upgrade', units[t.kind][0] + ' ' + (t.level < 3 ? '升至 ' + (t.level + 1) + ' 級' : 'Ⅲ'), upgradeCost(t))}${button('sell', '出售 +' + refund(t), 'sell')}${close}</div>`;
  return `<div class="shop">${(Object.keys(cost) as Kind[]).map((k) => item(k, 'build-' + k, units[k][0] + '<span class="trait">' + units[k][1] + '</span>', cost[k])).join('')}${close}</div>`;
}
export function hud(g: Game, selected: number, speed: number, auto: boolean) {
  const ready = g.phase === 'ready';
  const wave = ready ? g.wave + 1 : g.wave;
  const next = ready ? preview(wave, g.map) : [];
  const boss = wave % 4 === 0;
  const hint =
    g.towers.length === 0 && ready
      ? '點 ＋ 建造第一座塔'
      : ready
        ? [...new Set(next)]
            .map((m) => enemies[m] + '×' + next.filter((k) => k === m).length)
            .join('\u3000')
        : '';
  return `<div class="stats"><span>${icon('heart')}<b id="hp">${g.lives}</b></span><span>${icon('coin')}<b id="gold">${g.gold}</b></span><span>${icon('flag')}${two(wave)}<small> / ${g.endless ? '∞' : WAVES}</small></span></div>
 <div id="bossbar" hidden><i></i><div>風暴魔王 <b id="bossnum"></b><div class="health"><div id="bossfill"></div></div></div></div><div class="area">${title(g.map)} <em>${boss ? '魔王來襲' : weather[condition(g.map)][0]}</em></div>
 <div class="controls">${button('auto', auto ? '連戰中' : '連戰', auto ? 'round auto on' : 'round auto', '自動接波')}${button('camera', icon('camera'), 'round', '重設鏡頭')}${button('speed', speed + '×', 'round', '切換速度')}${button('pause', icon('pause'), 'round', '暫停')}</div>
 ${
   selected >= 0
     ? shop(g, selected)
     : `<div class="bottom"><div class="skills">${button('strike', '<i class="gear strike"></i><span id="cd">空襲</span>', 'air', '赤翼空襲')}${button('boost', '<i class="gear fox"></i><span id="charge">超載</span>', 'air hero', '火力超載')}</div>${hint ? '<div class="hint">' + hint + '</div>' : ''}
 ${ready ? button('start', icon('play') + ' <span id="incoming">迎戰</span>', 'primary start') : '<div class="leftover">剩餘 <b id="left"></b></div>'}</div>`
 }`;
}

// 街頭遊戲機排行榜，兩個遊戲和入口頁共用這一份。
// 把 Google Apps Script 部署後的網址（https://script.google.com/macros/s/…/exec）貼在下面。
// 留空時，排行榜只存在玩家自己的瀏覽器。
{
const BOARD_URL = '';

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
// 只留文字、數字、空白和少數符號，最多 8 個字
const clean = s => [...String(s).normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 8).join('').trim();
// 同名只留最高分；同分時先達成的排前面
const top = rows => {
  const seen = new Set();
  return [...rows].sort((a, b) => b.score - a.score || a.t - b.t)
    .filter(r => { const k = r.name.toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, 10);
};
async function call(url, opt) {
  const c = new AbortController(), timer = setTimeout(() => c.abort(), 20000);
  try {
    const d = await (await fetch(url, { ...opt, signal: c.signal })).json();
    if (!d.ok) throw Object.assign(new Error(d.error || 'failed'), { said: d.error });
    return d.top;
  } finally { clearTimeout(timer); }
}
const load = async game => BOARD_URL ? call(`${BOARD_URL}?game=${encodeURIComponent(game)}`) : top(store.get('arcade-' + game, []));
const save = async (game, name, score) => {
  if (BOARD_URL) return call(BOARD_URL, { method: 'POST', body: JSON.stringify({ game, name, score }) });
  const rows = top([...store.get('arcade-' + game, []), { name, score, t: Date.now() }]);
  store.set('arcade-' + game, rows);
  return rows;
};

const css = `
.arcade{max-width:440px;margin:28px auto 0;color:#fff6d8;font:500 16px/1.5 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;text-align:left}
.arcade *{box-sizing:border-box}
.arcade .sign{position:relative;margin:0 14px;padding:14px 12px;border-radius:14px 14px 0 0;background:#d13523;border:4px solid #0b0f2a;border-bottom:0;text-align:center}
.arcade .sign::before,.arcade .sign::after{content:"";position:absolute;left:12px;right:12px;height:5px;background:radial-gradient(circle,#ffd02e 2.4px,transparent 2.8px) 0 0/16px 5px}
.arcade .sign::before{top:4px}.arcade .sign::after{bottom:4px}
.arcade .sign h3{margin:0;font-size:22px;line-height:1.3;font-weight:900;color:#fff}
.arcade .tube{background:#2450d8;border:4px solid #0b0f2a;padding:16px 18px;border-radius:8px 8px 0 0}
.arcade .crt{background:#0b0f2a repeating-linear-gradient(0deg,transparent 0 3px,#ffffff0a 3px 4px);border-radius:16px;padding:16px 14px;box-shadow:inset 0 0 0 4px #1b2560}
.arcade ol{list-style:none;margin:0;padding:0}
.arcade li{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:8px;align-items:baseline;margin:0;padding:3px 6px;border-radius:6px;font-weight:700}
.arcade li b,.arcade li i{font:400 13px/1.9 "Press Start 2P",ui-monospace,monospace;font-style:normal}
.arcade li i{color:#8fb0ff}.arcade li b{color:#ffd02e}.arcade li span{overflow-wrap:anywhere}
.arcade li.no{color:#8b94c4}.arcade li.no b{color:#56609a}
.arcade li.me{background:#ffd02e;color:#0b0f2a}.arcade li.me i,.arcade li.me b{color:#0b0f2a}
.arcade .deck{position:relative;background:#14193a;border:4px solid #0b0f2a;border-top:0;padding:16px 18px 18px;border-radius:0 0 14px 14px}
.arcade .deck p{margin:0 0 10px;font-size:15px;max-width:none}.arcade .deck p:last-child{margin:0}.arcade .pts{font-weight:900;font-size:20px!important;color:#ffd02e}
.arcade form{display:flex;gap:10px;margin:0 0 10px}
.arcade input{flex:1;min-width:0;min-height:50px;padding:8px 12px;border:3px solid #ffd02e;border-radius:10px;background:#0b0f2a;color:#fff;font:700 18px/1.4 inherit;font-family:inherit}
.arcade input::placeholder{color:#98a1cf;opacity:1}
.arcade button{min-height:50px;padding:8px 18px;border:0;border-radius:12px;background:#d13523;color:#fff;font:900 17px/1.4 inherit;font-family:inherit;box-shadow:0 5px 0 #7d1a10;cursor:pointer}
.arcade button:hover{background:#b92b1b}.arcade button:active{transform:translateY(4px);box-shadow:0 1px 0 #7d1a10}.arcade button:disabled{opacity:.6}
.arcade :focus-visible{outline:4px solid #fff;outline-offset:3px}
.arcade .other{display:block;margin:0 0 16px}
.arcade .stick{display:flex;justify-content:space-between;align-items:end;margin-bottom:14px}.arcade .stick svg{display:block;width:100%;height:46px}`;
const knobs = '<div class="stick" aria-hidden="true"><svg viewBox="0 0 360 46" preserveAspectRatio="xMidYMid meet"><ellipse cx="60" cy="38" rx="30" ry="7" fill="#0b0f2a"/><path d="M57 14h6v24h-6z" fill="#9aa3cc"/><circle cx="60" cy="13" r="12" fill="#d13523"/><circle cx="56" cy="9" r="3.500" fill="#ff9c8f"/><g fill="#0b0f2a"><ellipse cx="230" cy="34" rx="19" ry="9"/><ellipse cx="278" cy="29" rx="19" ry="9"/><ellipse cx="326" cy="34" rx="19" ry="9"/></g><ellipse cx="230" cy="29" rx="15" ry="7" fill="#ffd02e"/><ellipse cx="278" cy="24" rx="15" ry="7" fill="#13a5a0"/><ellipse cx="326" cy="29" rx="15" ry="7" fill="#fff6d8"/></svg></div>';

// el：放機台的元素；score 沒給就只顯示排行榜；hint：還不能留名時的說明
function mount(el, { game, title, score, hint }) {
  if (!document.getElementById('arcade-css')) {
    document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap">');
    document.head.insertAdjacentHTML('beforeend', `<style id="arcade-css">${css}</style>`);
  }
  el.innerHTML = `<section class="arcade" aria-label="排行榜"><div class="sign"><h3></h3></div><div class="tube"><div class="crt"><ol></ol></div></div><div class="deck">${knobs}<div class="ctl"></div><p class="say" role="status"></p></div></section>`;
  const q = s => el.querySelector(s), say = t => { q('.say').textContent = t; q('.say').hidden = !t; };
  q('h3').textContent = title;
  const sentKey = 'arcade-sent-' + game, can = Number.isInteger(score);
  let sent = store.get(sentKey, null);
  const show = rows => {
    const li = Array.from({ length: 10 }, (_, i) => {
      const r = rows[i], x = document.createElement('li');
      x.innerHTML = '<i></i><span></span><b></b>';
      x.children[0].textContent = i + 1;
      x.children[1].textContent = r ? r.name : '等你來';
      x.children[2].textContent = r ? r.score : '---';
      x.className = !r ? 'no' : sent && r.name.toLowerCase() === sent.name.toLowerCase() ? 'me' : '';
      return x;
    });
    q('ol').replaceChildren(...li);
  };
  const where = BOARD_URL ? '名字大家都看得到，建議用暱稱。' : '目前只記在這支裝置上，別人看不到。';
  const idle = () => {
    if (!can) { q('.ctl').innerHTML = ''; return say(hint || ''); }
    const done = sent && sent.score === score;
    q('.ctl').innerHTML = `<p class="pts">你的分數：${score}</p>` + (done
      ? '<button type="button" class="other">換人留名</button>'
      : '<form><input id="arcade-name" aria-label="你的名字" placeholder="你的名字" autocomplete="off" enterkeyhint="done"><button>留名</button></form>');
    if (done) q('.other').onclick = () => { sent = null; store.set(sentKey, null); idle(); q('input').focus(); };
    else q('form').onsubmit = submit;
    say(done ? '' : `最多 8 個字。${where}`);
  };
  async function submit(e) {
    e.preventDefault();
    const b = q('form button'), name = clean(q('input').value);
    if (!name) { say('請輸入名字，可以用中文、英文或數字。'); return q('input').focus(); }
    b.disabled = true; say('記錄中…');
    try {
      const rows = await save(game, name, score);
      sent = { name, score }; store.set(sentKey, sent);
      show(rows); idle();
      const n = rows.findIndex(r => r.name.toLowerCase() === name.toLowerCase());
      say(n < 0 ? `已記錄。這次沒進前十名，第十名是 ${rows[9]?.score ?? 0} 分。`
        : rows[n].score > score ? `你目前第 ${n + 1} 名。榜上留的是你之前的最高分 ${rows[n].score}。` : `上榜了！你是第 ${n + 1} 名。`);
    } catch (err) {
      b.disabled = false;
      say(err.said === 'name' ? '這個名字不能用，換一個吧。' : '連不上排行榜，還沒記錄。請再按一次「留名」。');
    }
  }
  show([]); idle();
  if (BOARD_URL) say('讀取排行榜…');
  load(game).then(rows => { if (!q('ol')) return; show(rows); if (q('.say').textContent === '讀取排行榜…') idle(); },
    () => { if (q('ol') && q('.say').textContent === '讀取排行榜…') { idle(); say('暫時讀不到排行榜，請稍後重新整理。'); } });
}
window.Arcade = { mount };
}

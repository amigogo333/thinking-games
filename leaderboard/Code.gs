// 想一想遊戲街排行榜。貼到 Google 試算表的「擴充功能 → Apps Script」。
// 先執行一次 setup，再部署成網頁應用程式。
const SHEET = '排行榜';
const GAMES = ['media', 'theory'];
// 名字含有這些字就拒收，可以自己增減
const BLOCK = ['幹你', '操你', '他媽', '你媽', '雞掰', '機掰', '白癡', '智障', '去死', '牛逼', '低能兒', '滴能兒', '白吃', '萊爾校長', 'fuck', 'shit', 'bitch'];

function setup() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (!sh.getLastRow()) sh.appendRow(['時間', '遊戲', '名字', '分數', '隱藏（填任何字就不顯示）']);
  sh.setFrozenRows(1);
  sh.getRange('C:C').setNumberFormat('@');
}

function cleanName(s) {
  const t = String(s == null ? '' : s).normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim();
  return Array.from(t).slice(0, 8).join('').trim();
}

// 每個名字只留最高分；同分時先達成的排前面
function topFive(rows, game) {
  const seen = {};
  return rows
    .filter(r => r[1] === game && r[2] !== '' && String(r[4]).trim() === '')
    .map(r => ({ name: String(r[2]), score: Number(r[3]), t: new Date(r[0]).getTime() }))
    .sort((a, b) => b.score - a.score || a.t - b.t)
    .filter(r => { const k = '_' + r.name.toLowerCase(); if (seen[k]) return false; seen[k] = true; return true; })
    .slice(0, 5)
    .map(r => ({ name: r.name, score: r.score }));
}

function readRows(sh) {
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, 5).getValues() : [];
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const game = e && e.parameter && e.parameter.game;
  if (GAMES.indexOf(game) < 0) return reply({ ok: false, error: 'game' });
  return reply({ ok: true, top: topFive(readRows(SpreadsheetApp.getActive().getSheetByName(SHEET)), game) });
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false, error: 'data' }); }
  if (!d || GAMES.indexOf(d.game) < 0) return reply({ ok: false, error: 'game' });
  if (typeof d.score !== 'number' || d.score % 1 !== 0 || d.score < 0 || d.score > 1000) return reply({ ok: false, error: 'score' });
  const name = cleanName(d.name), low = name.toLowerCase().replace(/[ _.-]/g, '');
  if (!low || BLOCK.some(w => low.indexOf(w) >= 0)) return reply({ ok: false, error: 'name' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return reply({ ok: false, error: 'busy' });
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
    const row = sh.getLastRow() + 1;
    sh.getRange(row, 3).setNumberFormat('@');
    sh.getRange(row, 1, 1, 5).setValues([[new Date(), d.game, name, d.score, '']]);
    SpreadsheetApp.flush();
    return reply({ ok: true, top: topFive(readRows(sh), d.game) });
  } finally { lock.releaseLock(); }
}

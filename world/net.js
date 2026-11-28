// 섬 친구들: 중계 서버의 섬 방(island-1 ~ 12)에 붙어 서로의 자리 · 걸음 · 모습을 나눠요.
// 아이용 kids/js/net.js 와 같은 방식 (서버도 같은 snapzoo-rooms). 채팅은 없어요: 서버가 이름(낱말 조합) · 숫자만 넘겨요.
// 서버가 없거나 닿지 않으면 조용히 혼자 산책. 끊기면 2초, 4초 … 뒤 다시 붙고, 30초 안이면 친구 화면에서는 나간 적 없는 것처럼 보여요.
import { RELAY_URL, NAME_A, NAME_B } from '../kids/js/data.js';

export const ISLANDS = 10, CAP = 20;   // 서버(server/worker.js)의 섬 방 수 · 인원과 같아야 해요
// 시즌마다 방이 따로예요: 시즌 1 노을 섬 = island-N, 시즌 2 겨울 땅 = winter-N (index.html 이 SZ_KIND 를 정해요)
const KIND = globalThis.SZ_KIND === 'winter' ? 'winter' : 'island';
const RELAY = (() => {
  const q = new URLSearchParams(location.search).get('relay');   // 시험용: ?relay=http://localhost:8787
  return (q && /^https?:\/\/[\w.:-]+$/.test(q) ? q : RELAY_URL).replace(/\/$/, '');
})();
const store = (k, make) => { try { let v = localStorage.getItem(k); if (v === null) { v = make(); localStorage.setItem(k, v); } return v; } catch { return make(); } };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// 내 이름 · 모습: 이 기기에 기억 (처음 한 번 무작위)
export let myName = store('snapzoo-island-name', () => `${pick(NAME_A)} ${pick(NAME_B)}`);
export { NAME_A, NAME_B };
// 닉네임 바꾸기: 서버가 낱말 조합만 넘겨 줘서 앞말 · 뒷말을 골라요
export function setMyName(n) { myName = n; try { localStorage.setItem('snapzoo-island-name', n); } catch {} }
export const myLook = +store('snapzoo-island-look', () => String(Math.floor(Math.random() * 8))) % 8;
// 이 탭의 열쇠: 새로 고침했을 때만 이어 받아요. 탭을 복제하거나 새 탭으로 열면 sessionStorage 가 복사돼 같은 열쇠가 되는데,
// 그러면 서버가 두 탭을 한 사람으로 보고 먼저 탭을 밀어내요(먼저 들어온 쪽이 나중 사람을 못 봄). 그래서 그 밖엔 늘 새 열쇠.
const TAB_KEY = (() => {
  const fresh = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random())).replace(/-/g, '').slice(0, 12);
  try {
    const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
    let k = reload ? sessionStorage.getItem('snapzoo:island-tab') : null;
    if (!k) k = fresh();
    sessionStorage.setItem('snapzoo:island-tab', k); return k;
  } catch { return fresh(); }
})();

export class IslandNet {
  constructor(h) { this.h = h; this.ws = null; this.room = 0; this.online = false; this.last = null; this.lastSent = 0; this.lastJson = ''; }
  // 사람이 있는(친구가 모인) 방 중 덜 찬 곳 → 아니면 1번
  async join() {
    if (!RELAY) return false;
    let n = 1;
    try {
      const j = await fetch(`${RELAY}/counts?kind=${KIND}`, { signal: AbortSignal.timeout(15000) }).then((r) => r.json());
      let bc = -1; (j.counts || []).forEach((c, i) => { if (c < CAP && c > bc) { bc = c; n = i + 1; } });
      if (bc < 0 && (j.counts || []).length) { this.full = true; this.h.onStatus?.(); this.h.onFull?.(); return false; }   // 방이 모두 찼어요: 접속만 그만두고 혼자 둘러봐요
      this.full = false;
    } catch { this.h.onStatus?.(); clearTimeout(this.retry); this.retry = setTimeout(() => this.join(), 20000); return false; }   // 섬이 무거워 처음엔 늦을 수 있어요: 20초 뒤 다시
    this.tries = 0; this.open(n); return true;
  }
  // 서버(섬 방)마다 지금 인원: [n1 … n10] (못 읽으면 null)
  async counts() { if (!RELAY) return null; try { return (await fetch(`${RELAY}/counts?kind=${KIND}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then((r) => r.json())).counts || null; } catch { return null; } }
  // 내가 고른 서버로 옮겨요 (꽉 찼으면 false)
  async moveTo(n) { const c = await this.counts(); if (c && c[n - 1] >= CAP) return false; this.tries = 0; this.full = false; this.open(n); return true; }
  open(n, attempt = 0) {
    this.close(true); this.room = n;
    let ws; try { ws = new WebSocket(`${RELAY.replace(/^http/, 'ws')}/ws?room=${KIND}-${n}&k=${TAB_KEY}`); } catch { return; }
    this.ws = ws;
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'hello') { this.online = true; this.h.onReset?.(); this.peers = new Set(m.peers.filter((p) => p.st).map((p) => p.id)); m.peers.forEach((p) => p.st && this.h.onState?.(p.id, p.st)); this.h.onStatus?.(); }
      else if (m.t === 'st') { if (!(this.peers ||= new Set()).has(m.id)) { this.peers.add(m.id); this.lastSent = 0; } this.h.onState?.(m.id, m.d); }
      else if (m.t === 'leave') { this.peers?.delete(m.id); this.h.onLeave?.(m.id); }
      else if (m.t === 'full') { ws.onclose = null; ws.close(); if (++this.tries >= ISLANDS) { if (this.ws === ws) this.ws = null; this.full = true; this.online = false; this.h.onStatus?.(); this.h.onFull?.(); return; } this.open(n % ISLANDS + 1); }
    };
    ws.onopen = () => { if (this.last) ws.send(JSON.stringify({ t: 'st', d: this.last })); };
    ws.onclose = (ev) => {
      if (ev && ev.code === 4000) { if (this.ws === ws) { this.ws = null; this.online = false; this.h.onReset?.(); this.h.onStatus?.(); } return; }   // 다른 탭이 같은 열쇠로 들어와 나를 대신함: 다시 붙지 않아요
      if (this.ws !== ws) return;
      this.online = false; this.h.onStatus?.();
      const again = () => { if (this.ws === ws) this.open(n, attempt + 1); };
      if (document.hidden) { const back = () => { if (document.hidden) return; removeEventListener('visibilitychange', back); again(); }; addEventListener('visibilitychange', back); }
      else setTimeout(again, Math.min(15000, 2000 * 2 ** attempt));
    };
    clearInterval(this.pinger); this.pinger = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); }, 25000);
  }
  // 내 모습 보내기 (2026-11-07 무료 한도 절약): 방에 친구가 있을 때만 자주(바뀌면 0.25초, 그대로면 15초),
  //  혼자면 아주 가끔(바뀌면 5초, 그대로면 30초), 다른 탭을 보고 있으면 안 보내요. 새 친구가 오면 바로 한 번 보내요
  send(st, now) {
    this.last = st;
    if (!this.ws || this.ws.readyState !== 1 || document.hidden) return;
    // 위치는 움직였을 때만 보내요. 가만히 있으면 안 보내요 (친구가 있을 때만 1분에 한 번 '여기 있어요').
    // 방에 나 혼자면 받을 사람이 없으니 5초에 한 번만 (새 친구가 들어오면 바로 한 번 보내요)
    const j = JSON.stringify(st), alone = !this.peers?.size, same = j === this.lastJson;
    if (same && (alone || now - this.lastSent < 60000)) return;
    if (now - this.lastSent < (alone ? 5000 : 250)) return;
    this.lastJson = j; this.lastSent = now; this.ws.send(JSON.stringify({ t: 'st', d: st }));
  }

  close(keep) {
    if (this.ws) { const ws = this.ws; this.ws = null; ws.onclose = null; try { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'bye' })); } catch {} try { ws.close(1000, 'bye'); } catch {} }
    clearInterval(this.pinger); this.online = false; if (!keep) this.room = 0; this.h.onReset?.(); this.h.onStatus?.();
  }
}

// 방문 · 머문 시간 세기 (moontr.site 관리자 허브용 숫자만, 누구인지는 보내지 않아요): 기기마다 하루 한 번 방문 +1, 나갈 때 머문 초
{ const day = new Date().toDateString(); let seen = ''; try { seen = localStorage.getItem('snapzoo-island-visit') || ''; } catch {}
  if (RELAY && seen !== day) fetch(`${RELAY}/visit?kind=island`, { method: 'POST' }).then((r) => { if (r.ok) try { localStorage.setItem('snapzoo-island-visit', day); } catch {} }).catch(() => {});
  let shown = document.hidden ? 0 : performance.now(), acc = 0, sent = false;
  const flush = () => { if (shown) { acc += (performance.now() - shown) / 1000; shown = 0; } };
  addEventListener('visibilitychange', () => { if (document.hidden) flush(); else shown = performance.now(); });
  addEventListener('pagehide', () => { flush(); if (sent || !RELAY || acc < 3) return; sent = true; try { navigator.sendBeacon(`${RELAY}/tally`, JSON.stringify({ stay: Math.round(acc) })); } catch {} });
}

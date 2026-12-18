// ===== 다른 플레이어 목록 =====
import { db, ref, onValue } from './firebase.js';
import { S } from './state.js';
import { $, clamp, clip, okColor } from './util.js';
import { sys } from './chat.js';
import { putMe } from './session.js';

let known = null;   // 직전 목록 (누가 들어오고 나갔는지 비교용)

// 오른쪽 "지금 접속 중" 목록
export function renderPeers() {
  const ul = $('plist'); ul.textContent = '';
  const list = [...(S.active ? [{ n: S.nick + ' (나)', c: S.col }] : []), ...Object.values(S.others)];
  for (const p of list) {
    const li = document.createElement('li');
    li.textContent = p.n; li.style.borderLeft = '6px solid ' + p.c;
    ul.append(li);
  }
}

export function watchPlayers() {
  onValue(ref(db, 'players'), s => {
    const v = s.val() || {}, next = {};
    for (const [id, p] of Object.entries(v)) {
      if (id === S.myId || !p) continue;
      const old = S.others[id];
      next[id] = {
        x: clamp(p.x), y: clamp(p.y), n: clip(p.n, 10), c: okColor(p.c) ? p.c : '#ccc',
        dx: old ? old.dx : clamp(p.x), dy: old ? old.dy : clamp(p.y)   // 화면에 그리는 위치는 이어받음
      };
    }
    if (known) {
      for (const id in next) if (!known[id]) sys(next[id].n + ' 님이 들어왔어요');
      for (const id in known) if (!next[id]) sys(known[id].n + ' 님이 나갔어요');
    }
    known = next; S.others = next;
    if (S.active && !v[S.myId]) putMe();   // 내 캐릭터가 어떤 이유로 지워졌으면 다시 올림
    renderPeers();
  });
}

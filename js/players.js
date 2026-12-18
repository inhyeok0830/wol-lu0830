// ===== 다른 플레이어 목록 =====
import { db, ref, onValue } from './firebase.js?v=202612181425';
import { S } from './state.js?v=202612181425';
import { $, clamp, clip, okColor } from './util.js?v=202612181425';
import { sys } from './chat.js?v=202612181425';
import { putMe } from './session.js?v=202612181425';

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
      if (id === S.myId || !p || typeof p.n !== 'string') continue;   // 이름 없는 건 나간 사람 흔적이라 무시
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
    const mine = v[S.myId];
    if (S.active && (!mine || typeof mine.n !== 'string')) putMe();   // 내 캐릭터가 지워졌으면 다시 올림
    // 누가 나를 밀었으면 (서버의 내 위치가 바뀌었으면) 그 위치로 이동. 내가 직접 움직이는 중엔 내 쪽이 우선
    else if (S.active && performance.now() - S.lastInput > 250 &&
             Math.hypot(clamp(mine.x) - S.me.x, clamp(mine.y) - S.me.y) > .002) {
      S.me.x = clamp(mine.x); S.me.y = clamp(mine.y);
    }
    renderPeers();
  });
}

// ===== 채팅 =====
import { db, ref, push, onChildAdded, query, limitToLast, serverTimestamp } from './firebase.js';
import { S } from './state.js';
import { $, clip } from './util.js';
import { sayBubble } from './game.js';

// 회색 안내 문구 (누가 들어옴/나감 등)
export function sys(text) {
  const d = document.createElement('div');
  d.className = 'sys'; d.textContent = text;
  $('log').append(d); $('log').scrollTop = 1e9;
}

// 일반 채팅 한 줄
function line(name, text) {
  const d = document.createElement('div'), b = document.createElement('b');
  b.textContent = clip(name, 10) + ': ';
  d.append(b, clip(text, 200));
  $('log').append(d); $('log').scrollTop = 1e9;
}

export function startChat() {
  // 최근 30개를 불러오고, 새 메시지가 오면 계속 추가
  onChildAdded(query(ref(db, 'chat'), limitToLast(30)), s => {
    const v = s.val() || {};
    line(v.n, v.t);
    // 방금 보낸 메시지만 말풍선으로 (예전 기록은 채팅창에만)
    const age = typeof v.ts === 'number' ? Date.now() + S.timeOffset - v.ts : 0;
    if (typeof v.id === 'string' && age < 8000) sayBubble(v.id, String(v.t ?? ''));
  });

  $('chatf').addEventListener('submit', e => {
    e.preventDefault();
    const t = $('msg').value.trim();
    if (!t || !S.active) return;
    push(ref(db, 'chat'), { id: S.myId, n: S.nick, t: clip(t, 200), ts: serverTimestamp() })
      .then(() => { $('msg').value = ''; })
      .catch(() => sys('보내기 실패 (데이터베이스 규칙을 확인해 주세요)'));
  });
}

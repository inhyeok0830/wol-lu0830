// ===== 채팅 =====
// 메시지는 보낸 지 KEEP_MINUTES분이 지나면 자동으로 지워짐
// (서버가 따로 없어서, 접속해 있는 사람의 브라우저가 오래된 메시지를 대신 지워줌)
import { db, ref, get, push, update, onChildAdded, onChildRemoved, query, orderByChild,
         startAt, endAt, limitToFirst, limitToLast, serverTimestamp } from './firebase.js?v=202612181455';
import { S } from './state.js?v=202612181455';
import { $, clip } from './util.js?v=202612181455';
import { sayBubble } from './game.js?v=202612181455';

const KEEP_MINUTES = 15;                   // ← 채팅 보관 시간 (분). 바꾸면 규칙 파일의 900000도 같이 바꿔야 함
const KEEP = KEEP_MINUTES * 60 * 1000;
const serverNow = () => Date.now() + S.timeOffset;

// 회색 안내 문구 (누가 들어옴/나감 등)
export function sys(text) {
  const d = document.createElement('div');
  d.className = 'sys'; d.textContent = text;
  $('log').append(d); $('log').scrollTop = 1e9;
}

// 일반 채팅 한 줄 (나중에 지울 수 있게 메시지 번호와 시각을 붙여둠)
function line(key, name, text, ts) {
  const d = document.createElement('div'), b = document.createElement('b');
  d.dataset.key = key; d.dataset.ts = ts || 0;
  b.textContent = clip(name, 10) + ': ';
  d.append(b, clip(text, 200));
  $('log').append(d); $('log').scrollTop = 1e9;
}

// 오래된 메시지 정리: 화면에서 빼고, 서버에서도 지움
async function cleanup() {
  const limit = serverNow() - KEEP;
  for (const d of $('log').querySelectorAll('[data-key]')) if (+d.dataset.ts && +d.dataset.ts < limit) d.remove();
  if (!S.active) return;
  try {
    const old = await get(query(ref(db, 'chat'), orderByChild('ts'), endAt(limit), limitToFirst(50)));
    const del = {};
    old.forEach(c => { del[c.key] = null; });
    if (Object.keys(del).length) await update(ref(db, 'chat'), del);
  } catch (e) { /* 규칙이 아직 예전 버전이면 실패할 수 있음. 화면에서는 이미 빠짐 */ }
}

export function startChat() {
  // 최근 KEEP_MINUTES분 안의 메시지만, 최대 30개 불러오고 새 메시지가 오면 계속 추가
  const recent = query(ref(db, 'chat'), orderByChild('ts'), startAt(serverNow() - KEEP), limitToLast(30));
  onChildAdded(recent, s => {
    const v = s.val() || {};
    if (typeof v.ts === 'number' && v.ts < serverNow() - KEEP) return;   // 이미 지난 메시지는 안 보여줌
    line(s.key, v.n, v.t, v.ts);
    // 방금 보낸 메시지만 말풍선으로 (예전 기록은 채팅창에만)
    const age = typeof v.ts === 'number' ? serverNow() - v.ts : 0;
    if (typeof v.id === 'string' && age < 8000) sayBubble(v.id, String(v.t ?? ''));
  });
  // 누가 지웠으면 내 화면에서도 빼기
  onChildRemoved(recent, s => { $('log').querySelector(`[data-key="${CSS.escape(s.key)}"]`)?.remove(); });

  cleanup();
  setInterval(cleanup, 30 * 1000);        // 30초마다 정리

  $('chatf').addEventListener('submit', e => {
    e.preventDefault();
    const t = $('msg').value.trim();
    if (!t || !S.active) return;
    push(ref(db, 'chat'), { id: S.myId, n: S.nick, t: clip(t, 200), ts: serverTimestamp() })
      .then(() => { $('msg').value = ''; })
      .catch(() => sys('보내기 실패 (데이터베이스 규칙을 확인해 주세요)'));
  });
}

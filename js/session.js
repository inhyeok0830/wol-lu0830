// ===== 접속 관리 =====
// 한 계정은 한 곳에서만: 마지막으로 들어온 탭/기기가 이기고, 이전 곳은 끊김
import { db, ref, set, remove, onValue, onDisconnect, serverTimestamp } from './firebase.js?v=202612181437';
import { S } from './state.js?v=202612181437';
import { $ } from './util.js?v=202612181437';

// 내 캐릭터를 서버에 올리기 (창을 닫으면 자동으로 지워지게 예약)
export function putMe() {
  onDisconnect(S.myRef).remove();
  return set(S.myRef, { x: S.me.x, y: S.me.y, n: S.nick, c: S.col, t: serverTimestamp() });
}

export function takeSession() {
  return set(ref(db, 'sessions/' + S.myId), S.sessionId).then(() => {
    S.active = true; S.dirty = true;
    $('dup').hidden = true;
    return putMe();
  });
}

export function watchSession() {
  // 다른 곳에서 같은 계정으로 들어오면 여기는 끊음
  onValue(ref(db, 'sessions/' + S.myId), s => {
    const v = s.val();
    if (S.active && v && v !== S.sessionId) {
      S.active = false;
      onDisconnect(S.myRef).cancel().catch(() => {});   // 내가 닫혀도 새 접속자의 캐릭터를 지우지 않게
      $('dup').hidden = false;
    }
  });

  // 연결 상태 표시 + 끊겼다 다시 붙으면 내 캐릭터 다시 올리기
  onValue(ref(db, '.info/connected'), s => {
    const ok = s.val() === true;
    $('dot').className = ok ? 'on' : 'off';
    $('stxt').textContent = ok ? '연결됨' : '연결 중…';
    if (ok && S.active) putMe();
  });

  onValue(ref(db, '.info/serverTimeOffset'), s => { S.timeOffset = s.val() || 0; });

  $('dupBtn').addEventListener('click', takeSession);
}

// 로그아웃 전에 내 캐릭터 정리
export async function leave() {
  S.active = false;
  if (!S.myRef) return;
  await onDisconnect(S.myRef).cancel().catch(() => {});
  await remove(S.myRef).catch(() => {});
}

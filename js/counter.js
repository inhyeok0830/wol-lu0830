// ===== 공용 버튼 (저장 테스트) =====
import { db, ref, onValue, runTransaction } from './firebase.js?v=202612181425';
import { S } from './state.js?v=202612181425';
import { $, clip } from './util.js?v=202612181425';

export function startCounter() {
  onValue(ref(db, 'counter'), s => {
    const v = s.val() || {};
    $('count').textContent = typeof v.n === 'number' ? v.n : 0;
    $('tap').disabled = false;
    $('cnote').textContent = v.by
      ? '마지막으로 누른 사람: ' + clip(v.by, 10)
      : '아직 아무도 안 눌렀어요. 페이지를 닫았다 열어도 숫자가 남아요.';
  }, () => { $('cnote').textContent = '저장소를 읽지 못했어요 (데이터베이스 규칙을 확인해 주세요).'; });

  $('tap').addEventListener('click', () => {
    if (!S.active) return;
    // 여러 명이 동시에 눌러도 숫자가 안 꼬이게 transaction 사용
    runTransaction(ref(db, 'counter'), v => ({ n: ((v && v.n) || 0) + 1, by: S.nick }))
      .catch(() => { $('cnote').textContent = '저장 실패 (데이터베이스 규칙을 확인해 주세요).'; });
  });
}

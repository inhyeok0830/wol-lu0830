// ===== 회원탈퇴 =====
// 순서: 비밀번호 확인 → 내 캐릭터/닉네임/계정정보 지우기 → 로그인 계정 삭제
import { auth, db, ref, remove, EmailAuthProvider, reauthenticateWithCredential, deleteUser } from './firebase.js?v=202612181425';
import { S } from './state.js?v=202612181425';
import { $ } from './util.js?v=202612181425';
import { leave } from './session.js?v=202612181425';

const ERR = {
  'auth/invalid-credential': '비밀번호가 틀렸어요.',
  'auth/wrong-password': '비밀번호가 틀렸어요.',
  'auth/too-many-requests': '시도가 너무 많아요. 잠시 후 다시 해주세요.',
  'auth/network-request-failed': '인터넷 연결을 확인해 주세요.'
};

export function openWithdraw() {
  $('wdPw').value = ''; $('wdErr').textContent = '';
  $('withdraw').hidden = false;
  $('wdPw').focus();
}

export function setupWithdraw() {
  $('wdCancel').addEventListener('click', () => { $('withdraw').hidden = true; });

  let busy = false;
  $('wdForm').addEventListener('submit', async e => {
    e.preventDefault();
    const user = auth.currentUser;
    if (busy || !user) return;
    const pw = $('wdPw').value;
    if (!pw) { $('wdErr').textContent = '비밀번호를 입력해 주세요.'; return; }

    busy = true; $('wdOk').disabled = true; $('wdErr').textContent = '';
    try {
      // 1. 본인 확인 (계정 삭제는 방금 비밀번호를 확인한 경우에만 허용됨)
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, pw));
      // 2. 게임 데이터 정리 (채팅 기록은 남음)
      await leave();
      await remove(ref(db, 'nicknames/' + S.nick.toLowerCase())).catch(() => {});
      await remove(ref(db, 'users/' + user.uid)).catch(() => {});
      await remove(ref(db, 'sessions/' + user.uid)).catch(() => {});
      // 3. 로그인 계정 삭제
      await deleteUser(user);
      alertDone();
    } catch (err) {
      $('wdErr').textContent = ERR[err && err.code] || ('문제가 생겼어요. (' + (err && (err.code || err.message)) + ')');
      busy = false; $('wdOk').disabled = false;
    }
  });
}

function alertDone() {
  $('withdraw').querySelector('.box').innerHTML =
    '<p class="big">탈퇴했어요</p><p>그동안 고마웠어요. 잠시 후 처음 화면으로 돌아가요.</p>';
  setTimeout(() => location.reload(), 1800);
}

// ===== 로그인 / 회원가입 =====
import { auth, db, ref, get, set, runTransaction, serverTimestamp,
         onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
         signOut, deleteUser } from './firebase.js?v=202612181455';
import { $ } from './util.js?v=202612181455';

// Firebase는 이메일 형식만 받아서, 아이디 뒤에 이걸 붙여서 내부적으로만 씀 (메일은 안 감)
export const ID_DOMAIN = '@players.wol-lu0830-65293.firebaseapp.com';

const ERR = {
  'auth/invalid-credential': '아이디나 비밀번호가 틀렸어요.',
  'auth/wrong-password': '아이디나 비밀번호가 틀렸어요.',
  'auth/user-not-found': '아이디나 비밀번호가 틀렸어요.',
  'auth/invalid-email': '아이디 형식이 올바르지 않아요.',
  'auth/email-already-in-use': '이미 있는 아이디예요.',
  'auth/weak-password': '비밀번호는 6자 이상이어야 해요.',
  'auth/too-many-requests': '시도가 너무 많아요. 잠시 후 다시 해주세요.',
  'auth/network-request-failed': '인터넷 연결을 확인해 주세요.',
  'auth/operation-not-allowed': 'Firebase에서 이메일/비밀번호 로그인이 꺼져 있어요. (관리자 설정 필요)',
  'nick-taken': '이미 누가 쓰고 있는 닉네임이에요.'
};
const errMsg = e => ERR[e && e.code] || ('문제가 생겼어요. (' + (e && (e.code || e.message) || '알 수 없음') + ')');

let joinMode = false, busy = false, pendingJoin = false;

function setMode(join) {
  joinMode = join;
  $('tabLogin').setAttribute('aria-selected', !join);
  $('tabJoin').setAttribute('aria-selected', join);
  $('nickRow').hidden = !join;
  $('pw').autocomplete = join ? 'new-password' : 'current-password';
  $('authBtn').textContent = join ? '가입하고 시작하기' : '로그인';
  $('authErr').textContent = '';
}

// 로그인이 끝나면 onLogin(user)를 불러줌
export function setupLogin(onLogin) {
  $('tabLogin').addEventListener('click', () => setMode(false));
  $('tabJoin').addEventListener('click', () => setMode(true));

  $('authf').addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    const id = $('uid').value.trim().toLowerCase(), pw = $('pw').value, nk = $('nickIn').value.trim();
    const err = t => { $('authErr').textContent = t; };
    if (!/^[a-z0-9_]{4,16}$/.test(id)) return err('아이디는 영어 소문자, 숫자, _ 로 4~16자예요.');
    if (pw.length < 6) return err('비밀번호는 6자 이상이어야 해요.');
    if (joinMode && !/^[가-힣a-zA-Z0-9_]{2,10}$/.test(nk)) return err('닉네임은 한글, 영어, 숫자로 2~10자예요.');

    busy = true; $('authBtn').disabled = true; err('');
    try {
      if (!joinMode) {
        await signInWithEmailAndPassword(auth, id + ID_DOMAIN, pw);   // 성공하면 아래 onAuthStateChanged가 이어받음
      } else {
        const key = nk.toLowerCase();
        if ((await get(ref(db, 'nicknames/' + key))).exists()) throw { code: 'nick-taken' };
        pendingJoin = true;
        const cred = await createUserWithEmailAndPassword(auth, id + ID_DOMAIN, pw);
        // 닉네임 선점 (동시에 같은 닉네임으로 가입하는 경우 대비)
        const r = await runTransaction(ref(db, 'nicknames/' + key), v => v === null ? cred.user.uid : undefined);
        if (!r.committed) { await deleteUser(cred.user).catch(() => {}); throw { code: 'nick-taken' }; }
        await set(ref(db, 'users/' + cred.user.uid), { id, nick: nk, created: serverTimestamp() });
        pendingJoin = false;
        onLogin(cred.user);
      }
    } catch (e2) {
      pendingJoin = false;
      err(errMsg(e2));
    }
    busy = false; $('authBtn').disabled = false;
  });

  // 자동 로그인 포함: 로그인 상태가 바뀔 때마다 불림
  onAuthStateChanged(auth, user => {
    if (!user) { $('auth').hidden = false; $('logout').hidden = true; $('who').textContent = ''; return; }
    if (!pendingJoin) onLogin(user);   // 가입 중일 땐 닉네임 저장이 끝난 뒤에 시작
  });
}

export async function logout(beforeSignOut) {
  await beforeSignOut();
  await signOut(auth);
  location.reload();
}

// ===== 시작점: 각 파일을 순서대로 연결 =====
import { db, ref, get } from './firebase.js?v=202612181425';
import { S } from './state.js?v=202612181425';
import { $, clip } from './util.js?v=202612181425';
import { setupLogin, logout } from './login.js?v=202612181425';
import { watchSession, takeSession, leave } from './session.js?v=202612181425';
import { startGameLoop } from './game.js?v=202612181425';
import { watchPlayers } from './players.js?v=202612181425';
import { startChat } from './chat.js?v=202612181425';
import { startCounter } from './counter.js?v=202612181425';
import { setupMenu } from './menu.js?v=202612181425';
import { setupInventory, loadInventory } from './inventory.js?v=202612181425';

startGameLoop();   // 로그인 전에도 맵은 그려둠
setupMenu();       // 우측 상단 아이콘
setupInventory();  // 인벤토리 (E 키, 가방 버튼)

let started = false;
setupLogin(async user => {
  if (started) return; started = true;

  // 1. 내 정보 불러오기
  S.myId = user.uid;
  S.myRef = ref(db, 'players/' + S.myId);
  const prof = (await get(ref(db, 'users/' + S.myId)).catch(() => null))?.val() || {};
  S.nick = clip(prof.nick || (user.email || '').split('@')[0] || '플레이어', 10);

  // 2. 화면 전환
  $('who').textContent = S.nick;
  $('logout').hidden = false;
  $('auth').hidden = true;

  // 3. 각 기능 시작
  watchSession();
  watchPlayers();
  startChat();
  startCounter();
  loadInventory();
  takeSession();   // 이 탭으로 접속 (다른 곳에 있던 접속은 끊김)
});

$('logout').addEventListener('click', () => logout(leave));

// ===== 우측 상단 아이콘 (옵션, 언어) =====
// 아이콘 그림 바꾸기: images/icons/option.svg, language.svg 파일을 같은 이름으로 덮어쓰면 끝
// (png를 쓰고 싶으면 index.html의 src="...svg" 부분만 .png로 바꾸기)
import { S } from './state.js?v=202612181425';
import { $ } from './util.js?v=202612181425';
import { openWithdraw, setupWithdraw } from './account.js?v=202612181425';

// 잠깐 떴다 사라지는 안내 문구
export function toast(text) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.append(t); }
  t.textContent = text; t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 1600);
}

function closeMenu() { $('optMenu').hidden = true; $('btnOption').setAttribute('aria-expanded', 'false'); }

export function setupMenu() {
  setupWithdraw();

  // 옵션: 메뉴 열고 닫기 (로그인 상태에 따라 보이는 항목이 다름)
  $('btnOption').addEventListener('click', e => {
    e.stopPropagation();
    const open = $('optMenu').hidden;
    const loggedIn = !!S.myId;
    $('optNote').hidden = loggedIn;
    $('btnWithdraw').hidden = !loggedIn;
    $('optMenu').hidden = !open;
    $('btnOption').setAttribute('aria-expanded', String(open));
  });
  $('optMenu').addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', closeMenu);                       // 바깥 누르면 닫힘
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  $('btnWithdraw').addEventListener('click', () => { closeMenu(); openWithdraw(); });

  // 언어: 아직 자리만
  $('btnLang').addEventListener('click', () => toast('언어 설정은 준비 중이에요'));
}

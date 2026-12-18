// ===== 우측 상단 아이콘 (옵션, 언어) =====
// 아이콘 그림 바꾸기: images/icons/option.svg, language.svg 파일을 같은 이름으로 덮어쓰면 끝
// (png를 쓰고 싶으면 index.html의 src="...svg" 부분만 .png로 바꾸기)
import { $ } from './util.js';

// 잠깐 떴다 사라지는 안내 문구
function toast(text) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.append(t); }
  t.textContent = text; t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 1600);
}

export function setupMenu() {
  // 지금은 자리만. 나중에 여기에 옵션 창, 언어 선택 창을 연결하면 됨
  $('btnOption').addEventListener('click', () => toast('옵션은 준비 중이에요'));
  $('btnLang').addEventListener('click', () => toast('언어 설정은 준비 중이에요'));
}

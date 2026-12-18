// ===== 인벤토리 (4 x 4 = 16칸) =====
// 열기/닫기: E 키, 맵 오른쪽 아래 가방 버튼, ✕ 버튼, Esc
// 옮기기: 칸 하나를 누르고 → 다른 칸을 누르면 자리 바꿈 (같은 아이템이면 합쳐짐)
import { db, ref, get, set, update, onValue } from './firebase.js?v=202612181425';
import { S } from './state.js?v=202612181425';
import { $ } from './util.js?v=202612181425';
import { ITEMS, STARTER } from './items.js?v=202612181425';

export const SIZE = 16;
let slots = Array(SIZE).fill(null);   // 각 칸: null 또는 { id, n }
let selected = -1;                    // 고른 칸 번호 (-1 = 없음)
let slotsRef = null;

const isOpen = () => !$('inv').hidden;

export function openInv() {
  $('inv').hidden = false; $('invBtn').setAttribute('aria-expanded', 'true');
  render();
}
export function closeInv() {
  $('inv').hidden = true; $('invBtn').setAttribute('aria-expanded', 'false');
  selected = -1;
}
const toggleInv = () => (isOpen() ? closeInv() : openInv());

// ---------- 화면 그리기 ----------
function render() {
  const grid = $('invGrid');
  if (!grid.children.length) {               // 처음 한 번만 16칸 만들기
    for (let i = 0; i < SIZE; i++) {
      const b = document.createElement('button');
      b.className = 'slot'; b.type = 'button'; b.dataset.i = i;
      b.addEventListener('click', () => clickSlot(i));
      grid.append(b);
    }
  }
  [...grid.children].forEach((b, i) => {
    const s = slots[i], item = s && ITEMS[s.id];
    b.classList.toggle('sel', i === selected);
    b.textContent = '';
    b.setAttribute('aria-label', item ? `${item.name} ${s.n}개` : `빈 칸 ${i + 1}`);
    if (!item) return;
    const img = document.createElement('img'); img.src = item.icon; img.alt = '';
    b.append(img);
    if (s.n > 1) { const c = document.createElement('span'); c.className = 'cnt'; c.textContent = s.n; b.append(c); }
  });
  // 아래 안내 문구
  const info = $('invInfo'), s = slots[selected], item = s && ITEMS[s.id];
  info.textContent = '';
  if (item) {
    const b = document.createElement('b'); b.textContent = item.name;
    info.append(b, ` ${s.n}개 · 옮길 칸을 누르세요`);
  } else {
    const used = slots.filter(Boolean).length;
    info.textContent = `${used} / ${SIZE}칸 사용 중`;
  }
}

// ---------- 칸 누르기 ----------
function clickSlot(i) {
  if (selected === -1) { if (slots[i]) selected = i; render(); return; }   // 고르기
  if (selected === i) { selected = -1; render(); return; }                 // 같은 칸 다시 누르면 취소

  const a = slots[selected], b = slots[i];
  let na = b, nb = a;                                                      // 기본: 자리 바꾸기
  if (a && b && a.id === b.id) {                                           // 같은 아이템이면 합치기
    const max = ITEMS[a.id]?.max || 1, moved = Math.min(a.n, max - b.n);
    nb = { id: b.id, n: b.n + moved };
    na = a.n - moved > 0 ? { id: a.id, n: a.n - moved } : null;
  }
  save({ [selected]: na, [i]: nb });
  selected = -1;
}

function save(changes) {
  for (const [k, v] of Object.entries(changes)) slots[k] = v;               // 화면 먼저 반영
  render();
  if (slotsRef) update(slotsRef, changes).catch(() => { $('invInfo').textContent = '저장 실패 (데이터베이스 규칙을 확인해 주세요)'; });
}

// ---------- 다른 파일에서 쓸 수 있게: 아이템 넣기 ----------
// 예) addItem('apple', 2) → 넣고 남은 개수를 돌려줌 (0이면 다 들어감)
export function addItem(id, n = 1) {
  const max = ITEMS[id]?.max || 1, changes = {};
  const cur = slots.map(s => s && { ...s });
  for (let i = 0; i < SIZE && n > 0; i++) {                                // 1) 같은 아이템 칸 채우기
    if (cur[i] && cur[i].id === id && cur[i].n < max) {
      const k = Math.min(n, max - cur[i].n); cur[i].n += k; n -= k; changes[i] = cur[i];
    }
  }
  for (let i = 0; i < SIZE && n > 0; i++) {                                // 2) 빈 칸에 넣기
    if (!cur[i]) { const k = Math.min(n, max); cur[i] = { id, n: k }; n -= k; changes[i] = cur[i]; }
  }
  if (Object.keys(changes).length) save(changes);
  return n;
}

// ---------- 시작 ----------
export function setupInventory() {
  $('invBtn').addEventListener('click', e => { e.stopPropagation(); toggleInv(); });
  $('invBtn').addEventListener('pointerdown', e => e.stopPropagation());   // 버튼 누를 때 캐릭터가 따라오지 않게
  $('inv').addEventListener('pointerdown', e => e.stopPropagation());
  $('invClose').addEventListener('click', closeInv);
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || !S.active) return;                // 채팅 칠 때는 무시
    if (e.key === 'e' || e.key === 'E' || e.key === 'ㄷ') { e.preventDefault(); toggleInv(); }   // 한글 자판이면 ㄷ
    else if (e.key === 'Escape' && isOpen()) closeInv();
  });
  render();
}

// 로그인 후: 내 인벤토리 불러오고 바뀌면 다시 그리기
export async function loadInventory() {
  const base = 'inventories/' + S.myId;
  slotsRef = ref(db, base + '/slots');
  try {
    // 처음 들어온 사람이면 테스트 아이템 지급 (한 번만)
    if (!(await get(ref(db, base + '/init'))).exists()) {
      const start = {}; STARTER.forEach((s, i) => { if (i < SIZE) start[i] = s; });
      await set(ref(db, base), { init: true, slots: start });
    }
  } catch (e) { /* 규칙 문제 등: 아래 onValue에서 다시 시도됨 */ }
  onValue(slotsRef, s => {
    const v = s.val() || {};
    slots = Array.from({ length: SIZE }, (_, i) => {
      const x = v[i];
      return x && ITEMS[x.id] && x.n > 0 ? { id: x.id, n: Math.floor(x.n) } : null;
    });
    if (selected !== -1 && !slots[selected]) selected = -1;
    render();
  }, () => { $('invInfo').textContent = '인벤토리를 불러오지 못했어요 (데이터베이스 규칙을 확인해 주세요)'; });
}

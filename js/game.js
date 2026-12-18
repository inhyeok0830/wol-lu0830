// ===== 게임 화면: 그리기, 말풍선, 이동 =====
import { db, ref, update } from './firebase.js?v=202612181455';
import { S } from './state.js?v=202612181455';
import { $, clamp, clip } from './util.js?v=202612181455';

const cv = $('cv'), ctx = cv.getContext('2d'), arena = $('arena');

// ===== 맵 배경 그림 =====
// 그림 바꾸기: images/map/ 에 파일을 넣고 아래 경로만 바꾸면 됨 ('' 로 비우면 단색 바닥 + 격자)
const MAP_BG = 'images/map/grass.webp';
const bgImg = new Image();
let bgReady = false;
if (MAP_BG) { bgImg.onload = () => { bgReady = true; }; bgImg.src = MAP_BG; }

// 색은 css/style.css 맨 위의 변수에서 가져옴 (CSS만 고치면 맵 색도 같이 바뀜)
const C = {};
function readColors() {
  const st = getComputedStyle(document.documentElement), v = n => st.getPropertyValue(n).trim();
  Object.assign(C, { floor: v('--floor'), grid: v('--grid'), ink: v('--ink'), bg: v('--bg') });
}
readColors();

// 캔버스 크기를 화면에 맞춤 (고해상도 화면 대응)
function size() {
  const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
  cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  readColors();
}
new ResizeObserver(size).observe(cv);

// ---------- 맵 크기와 카메라 ----------
// 위치는 맵 전체를 0~1로 놓고 저장함. 화면에는 그중 일부(VIEW)만 보이고, 캐릭터를 따라 움직임
const WORLD = 2;          // ← 맵 크기 = 화면 몇 개만큼 (2면 가로세로 각각 2배). 바꿔도 저장 데이터는 그대로 씀
const VIEW = 1 / WORLD;   // 화면에 보이는 맵 비율
const EDGE = .3;          // 캐릭터가 화면 가장자리 30% 안으로 가면 화면이 따라감
const cam = { x: 0, y: 0, ready: false };   // 화면 왼쪽 위가 맵의 어디인지
const sx = x => (x - cam.x) / VIEW * cv.clientWidth;    // 맵 좌표 → 화면 좌표
const sy = y => (y - cam.y) / VIEW * cv.clientHeight;

function updateCam() {
  const lim = v => Math.min(1 - VIEW, Math.max(0, v));
  if (!cam.ready) {                                     // 처음엔 내 캐릭터를 가운데로
    cam.x = lim(S.me.x - VIEW / 2); cam.y = lim(S.me.y - VIEW / 2); cam.ready = true; return;
  }
  const lo = EDGE * VIEW, hi = (1 - EDGE) * VIEW;
  if (S.me.x - cam.x < lo) cam.x = S.me.x - lo; else if (S.me.x - cam.x > hi) cam.x = S.me.x - hi;
  if (S.me.y - cam.y < lo) cam.y = S.me.y - lo; else if (S.me.y - cam.y > hi) cam.y = S.me.y - hi;
  cam.x = lim(cam.x); cam.y = lim(cam.y);
}

// ---------- 캐릭터 ----------
const RADIUS = .032 * VIEW;   // 캐릭터 반지름 (맵 전체 대비). 그리기와 충돌에 같이 씀
const inMap = v => Math.min(1 - RADIUS, Math.max(RADIUS, v));   // 맵 끝에서 몸이 잘리지 않게
function blob(x, y, c, name, mine) {
  const w = cv.clientWidth, h = cv.clientHeight, px = sx(x), py = sy(y), r = Math.max(8, w * RADIUS / VIEW);
  if (px < -60 || py < -60 || px > w + 60 || py > h + 60) return;   // 화면 밖이면 안 그림
  ctx.fillStyle = '#0005'; ctx.beginPath(); ctx.ellipse(px, py + r * .9, r * .9, r * .3, 0, 0, 7); ctx.fill();   // 그림자
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();                                        // 몸
  if (mine) { ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke(); }                                          // 내 캐릭터 테두리
  ctx.fillStyle = '#1a1208'; ctx.beginPath();                                                                           // 눈
  ctx.arc(px - r * .35, py - r * .15, r * .14, 0, 7); ctx.arc(px + r * .35, py - r * .15, r * .14, 0, 7); ctx.fill();
  ctx.font = '700 14px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center';                                         // 이름표
  const label = name + (mine ? ' (나)' : '');
  ctx.lineWidth = 4; ctx.strokeStyle = '#000a'; ctx.strokeText(label, px, py - r - 8);
  ctx.fillStyle = C.ink; ctx.fillText(label, px, py - r - 8);
}

// ---------- 말풍선 ----------
const bubbles = {};   // 플레이어 id -> { text, until }

export function sayBubble(id, text) {
  const t = clip(text, 60);
  bubbles[id] = { text: t, until: performance.now() + 4000 + t.length * 80 };   // 긴 글은 더 오래
}

// 띄어쓰기 단위로 줄바꿈, 한 단어가 너무 길면 글자 단위로 자름 (최대 3줄)
function wrap(text, maxW) {
  const lines = []; let cur = '';
  for (const word of text.split(' ')) {
    const tryLine = cur ? cur + ' ' + word : word;
    if (ctx.measureText(tryLine).width <= maxW) { cur = tryLine; continue; }
    if (cur) lines.push(cur);
    cur = '';
    for (const ch of word) {
      if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; } else cur += ch;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) { lines.length = 3; lines[2] = lines[2].slice(0, -1) + '…'; }
  return lines;
}

function bubble(x, y, b, now) {
  const w = cv.clientWidth, h = cv.clientHeight, r = Math.max(8, w * RADIUS / VIEW);
  const left = b.until - now; if (left <= 0) return false;   // 시간 끝나면 false
  const px = sx(x), py = sy(y);
  if (px < -60 || py < -60 || px > w + 60 || py > h + 60) return true;   // 화면 밖이면 안 그림 (시간은 계속 흐름)
  ctx.save();
  ctx.globalAlpha = Math.min(1, left / 400);                 // 사라질 때 살짝 흐려짐
  ctx.font = '500 14px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center';
  const lines = wrap(b.text, Math.min(170, w * .45)), lh = 18, pad = 8;
  const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + pad * 2;
  const bh = lines.length * lh + pad * 2 - 4;
  let cx = px, top = py - r - 28 - bh;                 // 이름표 위
  cx = Math.min(w - bw / 2 - 4, Math.max(bw / 2 + 4, cx));   // 화면 밖으로 안 나가게
  if (top < 4) top = 4;
  const tx = Math.min(cx + bw / 2 - 12, Math.max(cx - bw / 2 + 12, px));   // 꼬리 위치
  ctx.fillStyle = C.ink; ctx.strokeStyle = '#0003'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(cx - bw / 2, top, bw, bh, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx - 6, top + bh - 1); ctx.lineTo(tx, top + bh + 7); ctx.lineTo(tx + 6, top + bh - 1); ctx.fill();
  ctx.fillStyle = C.bg;
  lines.forEach((l, i) => ctx.fillText(l, cx, top + pad + 10 + i * lh));
  ctx.restore();
  return true;
}

// ---------- 한 프레임 그리기 ----------
function draw() {
  const w = cv.clientWidth, h = cv.clientHeight, now = performance.now();
  // 바닥 + 격자
  if (S.active) updateCam();
  if (bgReady) {
    // 배경 그림을 화면 한 칸 크기로 맵 전체에 이어 붙임
    for (let i = 0; i < WORLD; i++) for (let j = 0; j < WORLD; j++) {
      const x0 = sx(i * VIEW), y0 = sy(j * VIEW);
      if (x0 > w || y0 > h || x0 + w < 0 || y0 + h < 0) continue;
      const s = Math.max(w / bgImg.width, h / bgImg.height);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w + 1, h + 1); ctx.clip();
      ctx.drawImage(bgImg, x0 + (w - bgImg.width * s) / 2, y0 + (h - bgImg.height * s) / 2, bgImg.width * s, bgImg.height * s);
      ctx.restore();
    }
  } else {
    // 그림이 없거나 아직 로딩 중이면 단색 바닥 + 격자 (격자도 맵과 같이 움직임)
    ctx.fillStyle = C.floor; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    const n = 12 * WORLD;
    for (let i = 1; i < n; i++) { const X = sx(i / n); if (X > 0 && X < w) { ctx.beginPath(); ctx.moveTo(X, 0); ctx.lineTo(X, h); ctx.stroke(); } }
    for (let i = 1; i < n; i++) { const Y = sy(i / n); if (Y > 0 && Y < h) { ctx.beginPath(); ctx.moveTo(0, Y); ctx.lineTo(w, Y); ctx.stroke(); } }
  }
  // 캐릭터
  for (const p of Object.values(S.others)) {
    p.dx += (p.x - p.dx) * .2; p.dy += (p.y - p.dy) * .2;   // 받은 위치로 부드럽게 따라가기
    blob(p.dx, p.dy, p.c, p.n, false);
  }
  if (S.active) blob(S.me.x, S.me.y, S.col, S.nick, true);
  // 말풍선은 캐릭터들 위에
  for (const [id, p] of Object.entries(S.others)) if (bubbles[id] && !bubble(p.dx, p.dy, bubbles[id], now)) delete bubbles[id];
  if (bubbles[S.myId] && !bubble(S.me.x, S.me.y, bubbles[S.myId], now)) delete bubbles[S.myId];
}

// ---------- 이동 ----------
const SPEED = .35 * VIEW; // 1초에 화면 폭의 35%만큼 이동
const PUSH_RATE = .3;    // 밀거나 밀릴 때 속도 = 평소의 30%
const MIN_DIST = RADIUS * 2;        // 캐릭터끼리 이보다 가까우면 겹친 것
const HARD_DIST = MIN_DIST * .6;    // 밀어도 이 이상은 파고들 수 없음
const SEND_EVERY = 80;   // 위치 전송 간격 (ms) → 1초에 약 12번
let keys = {}, target = null, last = performance.now(), lastSent = 0;
const pushed = {};   // 내가 민 캐릭터의 새 위치 (서버로 보낼 것): id -> { x, y }

function tick(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  let dx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
  let dy = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
  if (dx || dy) target = null;                      // 키보드를 쓰면 클릭 목적지는 취소
  if (target) {
    dx = target.x - S.me.x; dy = target.y - S.me.y;
    if (Math.hypot(dx, dy) < .01 * VIEW) { target = null; dx = dy = 0; }
  }
  const m = Math.hypot(dx, dy);
  if (S.active) {
    const others = Object.values(S.others);
    let nx = S.me.x, ny = S.me.y;

    // 1) 내가 움직이기: 앞에 캐릭터가 붙어 있으면 미는 중이라 30% 속도
    if (m) {
      S.lastInput = t;
      const ux = dx / m, uy = dy / m;
      const ahead = Object.entries(S.others).filter(([, p]) => {
        const ox = p.x - S.me.x, oy = p.y - S.me.y;
        return Math.hypot(ox, oy) < MIN_DIST + .004 * VIEW && ox * ux + oy * uy > 0;   // 붙어 있고 그쪽으로 가는 중
      });
      const v = SPEED * (ahead.length ? PUSH_RATE : 1) * dt;
      nx += ux * v; ny += uy * v;
      // 밀린 상대는 내 화면에서 바로 밀어내고, 서버에도 그 위치를 보냄
      // (상대 화면이 멈춰 있어도, 예를 들어 다른 탭을 보고 있어도 밀리게)
      for (const [id, p] of ahead) {
        let ox = p.x - nx, oy = p.y - ny, d = Math.hypot(ox, oy);
        if (d >= MIN_DIST) continue;
        if (d < 1e-6) { ox = ux; oy = uy; d = 1; }
        p.x = inMap(nx + ox / d * MIN_DIST); p.y = inMap(ny + oy / d * MIN_DIST);
        pushed[id] = { x: +p.x.toFixed(4), y: +p.y.toFixed(4) };
      }
    }

    // 2) 내가 밀리기: 누가 나랑 겹쳐 있으면 반대쪽으로 30% 속도로 빠져나감
    //    (내가 그쪽으로 밀고 있는 상대는 제외: 밀리는 건 상대 화면에서 처리됨)
    for (const p of others) {
      let ox = nx - p.x, oy = ny - p.y, d = Math.hypot(ox, oy);
      if (d >= MIN_DIST) continue;
      if (m && (p.x - S.me.x) * dx + (p.y - S.me.y) * dy > 0) continue;
      if (d < 1e-6) { const a = Math.random() * 7; ox = Math.cos(a); oy = Math.sin(a); d = 1; }   // 완전히 같은 자리면 아무 방향으로
      const step = Math.min(MIN_DIST - Math.hypot(nx - p.x, ny - p.y), SPEED * PUSH_RATE * dt);
      nx += ox / d * step; ny += oy / d * step;
    }

    // 3) 너무 깊게 파고들지 않게 (상대 화면이 멈춰 있어도 완전히 겹치진 않음)
    for (const p of others) {
      const ox = nx - p.x, oy = ny - p.y, d = Math.hypot(ox, oy);
      if (d > 1e-6 && d < HARD_DIST) { nx = p.x + ox / d * HARD_DIST; ny = p.y + oy / d * HARD_DIST; }
    }

    nx = inMap(nx); ny = inMap(ny);
    if (nx !== S.me.x || ny !== S.me.y) { S.me.x = nx; S.me.y = ny; S.dirty = true; }
    if (target && m && Math.hypot(target.x - nx, target.y - ny) < .01 * VIEW) target = null;
  }
  if (S.dirty && S.active && t - lastSent > SEND_EVERY) {   // 움직였을 때만 전송
    update(S.myRef, { x: +S.me.x.toFixed(4), y: +S.me.y.toFixed(4), n: S.nick, c: S.col }).catch(() => {});
    S.dirty = false; lastSent = t;
  }
  if (S.active && t - lastSent > SEND_EVERY / 2) {           // 내가 민 캐릭터 위치 전송
    for (const id in pushed) { update(ref(db, 'players/' + id), pushed[id]).catch(() => {}); delete pushed[id]; }
  }
  draw();
  requestAnimationFrame(tick);
}

export function startGameLoop() {
  // 키보드
  const keyName = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;   // 채팅 칠 때는 이동 안 함
    const k = keyName(e);
    if (/^(Arrow|[wasd]$)/.test(k)) { keys[k] = 1; e.preventDefault(); }
  });
  addEventListener('keyup', e => { keys[keyName(e)] = 0; });
  addEventListener('blur', () => { keys = {}; });

  // 마우스/터치: 누르고 있는 동안 손가락을 따라감
  let holding = false;
  const aim = e => {
    const r = cv.getBoundingClientRect();
    target = { x: clamp(cam.x + (e.clientX - r.left) / r.width * VIEW), y: clamp(cam.y + (e.clientY - r.top) / r.height * VIEW) };   // 화면 → 맵 좌표
  };
  arena.addEventListener('pointerdown', e => { holding = true; arena.setPointerCapture?.(e.pointerId); aim(e); e.preventDefault(); });
  arena.addEventListener('pointermove', e => { if (holding) aim(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) arena.addEventListener(ev, () => { holding = false; });

  requestAnimationFrame(tick);
}

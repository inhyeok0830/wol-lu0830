// ===== 자주 쓰는 작은 도구들 =====
export const $ = id => document.getElementById(id);
export const clamp = v => Math.min(1, Math.max(0, +v || 0));          // 0~1 사이로 자르기
export const clip = (s, n) => String(s ?? '').slice(0, n);             // 글자 수 자르기
export const okColor = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

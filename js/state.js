// ===== 여러 파일이 같이 쓰는 값들 =====
// 캐릭터 색 후보 (접속할 때 하나 랜덤). 어두운 바탕에서 서로 잘 구분되는 색들
const COLORS = ['#ff7a1a','#7fb8ff','#ffd166','#5fd3c4','#f28fb0','#b89cff','#9be37a','#e8e2d0'];

export const S = {
  myId: null,          // 로그인한 계정 고유번호 (Firebase uid)
  nick: '',            // 게임에서 보이는 이름
  active: false,       // 지금 이 탭이 게임에 참여 중인지
  myRef: null,         // 데이터베이스에서 내 캐릭터 위치
  col: COLORS[Math.floor(Math.random() * COLORS.length)],
  me: { x: .2 + Math.random() * .6, y: .2 + Math.random() * .6 },   // 내 위치 (0~1)
  others: {},          // 다른 플레이어들: id -> { x, y, n, c, dx, dy }
  dirty: true,         // 내 위치를 서버에 보내야 하는지
  sessionId: Math.random().toString(36).slice(2, 12),   // 이 탭의 고유 번호
  timeOffset: 0,       // 서버 시계와 내 시계 차이
  lastInput: 0         // 마지막으로 직접 움직인 시각 (밀렸을 때 판단용)
};

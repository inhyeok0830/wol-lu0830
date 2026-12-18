// ===== 여러 파일이 같이 쓰는 값들 =====
// 캐릭터 색 후보 (접속할 때 하나 랜덤). 서로 구분되면서 숲속 분위기에 맞춘 색들
const COLORS = ['#ff8a2b','#b6e34a','#ffd166','#5fd3c4','#f2a07b','#c9a0ff','#8ecae6','#e8d9b0'];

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
  timeOffset: 0        // 서버 시계와 내 시계 차이
};

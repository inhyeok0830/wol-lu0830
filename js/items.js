// ===== 아이템 목록 =====
// 새 아이템 추가: 아래에 한 줄 추가 + images/items/ 에 그림 파일 넣기
// 그림 바꾸기: images/items/ 안의 파일을 같은 이름으로 덮어쓰기 (png도 가능, 그땐 icon 경로만 .png로)
//   id(영어)   : { name: 게임에 보이는 이름, icon: 그림 경로, max: 한 칸에 최대 몇 개 }
export const ITEMS = {
  apple: { name: '사과',     icon: 'images/items/apple.svg', max: 20 },
  stick: { name: '나뭇가지', icon: 'images/items/stick.svg', max: 20 },
  stone: { name: '돌',       icon: 'images/items/stone.svg', max: 20 },
};

// 처음 가입한 사람에게 한 번 주는 테스트용 아이템 (필요 없으면 비워도 됨: [])
export const STARTER = [
  { id: 'apple', n: 3 },
  { id: 'stick', n: 5 },
  { id: 'stone', n: 2 },
];

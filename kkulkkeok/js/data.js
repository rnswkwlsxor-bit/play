// 수치표: 난이도, 강화, 적, 보스 이름
export const DIFF = {
  kid: { n: '아이용', hp: 12, spd: .55, ehp: .45, rate: 1.8 },
  easy: { n: '순한맛', hp: 8, spd: .78, ehp: .8, rate: 1.3 },
  normal: { n: '보통맛', hp: 5, spd: 1, ehp: 1, rate: 1 },
  hot: { n: '매운맛', hp: 4, spd: 1.2, ehp: 1.3, rate: .8 }
};
// r: 0 흔함, 1 귀함, 2 전설
export const UP = [
  { id: 'belly', c: '배', n: '큰 배', d: '배에 탄을 4개 더 담습니다', r: 0, max: 4 },
  { id: 'lung', c: '숨', n: '깊은 숨', d: '들이마시는 시간이 35% 길어집니다', r: 0, max: 3 },
  { id: 'wide', c: '입', n: '넓은 입', d: '삼키는 범위가 18% 넓어집니다', r: 0, max: 3 },
  { id: 'spice', c: '매', n: '매운맛', d: '뱉는 불의 피해가 25% 늘어납니다', r: 0, max: 5 },
  { id: 'spark', c: '불', n: '센 불씨', d: '저절로 나가는 불씨가 더 세고 빨라집니다', r: 0, max: 4 },
  { id: 'boots', c: '발', n: '날쌘 짚신', d: '이동속도가 15% 빨라집니다', r: 0, max: 3 },
  { id: 'dash', c: '축', n: '축지법', d: '구르기를 25% 더 자주 씁니다', r: 0, max: 3 },
  { id: 'heart', c: '엿', n: '호박엿', d: '최대 체력이 1 늘고 체력을 2 회복합니다', r: 0, max: 4 },
  { id: 'keen', c: '눈', n: '눈치 백단', d: '완벽하게 삼키기가 한결 쉬워집니다', r: 0, max: 2 },
  { id: 'split', c: '쪽', n: '콩 쪼개기', d: '뱉은 불이 맞으면 작은 불 2개로 갈라집니다', r: 1, max: 2 },
  { id: 'blast', c: '펑', n: '폭죽 트림', d: '뱉은 불이 터지며 둘레의 적도 태웁니다', r: 1, max: 3 },
  { id: 'orbit', c: '돌', n: '도는 도깨비불', d: '도깨비불 1개가 곁을 돌며 적을 태웁니다', r: 1, max: 4 },
  { id: 'trail', c: '길', n: '불길 걸음', d: '구른 자리에 불길이 남습니다', r: 1, max: 2 },
  { id: 'frost', c: '빙', n: '서리 입김', d: '뱉은 불에 맞은 적이 느려집니다', r: 1, max: 2 },
  { id: 'zap', c: '번', n: '번개 트림', d: '뱉을 때 가까운 적들에게 번개가 옮겨붙습니다', r: 1, max: 3 },
  { id: 'vamp', c: '약', n: '식후 보약', d: '탄을 45개 삼킬 때마다 체력을 1 회복합니다', r: 1, max: 2 },
  { id: 'pot', c: '솥', n: '솥뚜껑', d: '14초마다 공격을 한 번 막아 줍니다', r: 1, max: 2 },
  { id: 'wind', c: '풍', n: '바람 짚신', d: '이동속도가 12% 빨라지고, 구른 뒤 2초 동안 훨씬 더 빨라집니다', r: 1, max: 2 },
  { id: 'gulpdash', c: '꿀', n: '구르며 꿀꺽', d: '구르는 동안 닿은 탄을 모두 삼킵니다', r: 1, max: 1 },
  { id: 'iron', c: '철', n: '강철 위장', d: '보라 가시탄도 삼킵니다. 배에 3배로 찹니다', r: 2, max: 1 },
  { id: 'twin', c: '쌍', n: '그림자 쌍둥이', d: '뱉을 때 그림자가 절반의 힘으로 한 번 더 뱉습니다', r: 2, max: 1 },
  { id: 'gold', c: '금', n: '순금 방망이', d: '필살기를 1번 더 받고 필살기 피해가 60% 늘어납니다', r: 2, max: 2 },
  { id: 'feast', c: '잔', n: '잔칫상', d: '배가 꽉 찼을 때 뱉는 만복포가 2배로 세집니다', r: 2, max: 1 },
  // 합체: mix 의 두 부적을 모두 가지면 나온다
  { id: 'dragon', c: '용', n: '불꽃 용', d: '뱉을 때 불꽃 용이 날아올라 적을 휘감습니다', r: 3, max: 1, mix: ['spice', 'blast'] },
  { id: 'storm', c: '뇌', n: '천둥 잔치', d: '3초마다 하늘에서 벼락이 여러 줄기 떨어집니다', r: 3, max: 1, mix: ['zap', 'spark'] },
  { id: 'wheel', c: '륜', n: '불수레 바퀴', d: '커다란 불수레 셋이 넓게 돌며 적과 탄을 태웁니다', r: 3, max: 1, mix: ['orbit', 'boots'] },
  { id: 'flower', c: '화', n: '얼음꽃', d: '뱉을 때 얼음꽃이 피어 둘레의 적을 얼리고 탄을 금화로 바꿉니다', r: 3, max: 1, mix: ['frost', 'wide'] },
  { id: 'meteor', c: '별', n: '별똥별', d: '탄을 10개 삼킬 때마다 별똥별이 떨어집니다', r: 3, max: 1, mix: ['split', 'keen'] },
  { id: 'clone', c: '군', n: '꼬마 도깨비단', d: '꼬마 도깨비 둘이 따라다니며 함께 불을 쏩니다', r: 3, max: 1, mix: ['belly', 'dash'] }
];
export const RN = ['흔함', '귀함', '전설', '합체'];
export const EN = {
  lantern: { hp: 26, r: .6, spd: 2, cost: 1, pt: 100 }, mushroom: { hp: 42, r: .7, spd: 1.1, cost: 1.5, pt: 140 }, kite: { hp: 24, r: .65, spd: 4.2, cost: 1.4, pt: 150 },
  stone: { hp: 85, r: .95, spd: 1.5, cost: 2, pt: 200 }, toad: { hp: 55, r: .85, spd: 1.5, cost: 2, pt: 200 }, drum: { hp: 72, r: .75, spd: 1.3, cost: 2.6, pt: 260 }, ice: { hp: 58, r: .65, spd: 2, cost: 2.3, pt: 240 }, jar: { hp: 170, r: .85, spd: 0, cost: 9, pt: 500 }
};
export const POOL = [['lantern', 'mushroom', 'kite'], ['stone', 'toad', 'lantern', 'kite', 'mushroom'], ['drum', 'kite', 'stone', 'toad', 'mushroom'], ['ice', 'drum', 'stone', 'toad', 'kite']];
export const BOSS = [
  { t: 'bee', n: '꽃가마 여왕벌', hp: 1250, r: 1.6 }, { t: 'imugi', n: '장마 이무기', hp: 2500, r: 1.3 }, { t: 'scare', n: '허수아비 장군', hp: 4600, r: 1.3 }, { t: 'frost', n: '서리 임금', hp: 7600, r: 1.9 }, { t: 'moon', n: '달을 삼킨 그믐', hp: 9800, r: 1.7 }
];

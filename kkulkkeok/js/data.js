// 수치표: 난이도, 강화, 적, 보스 이름
export const DIFF = {
  kid: { n: '아이용', hp: 12, spd: .55, ehp: .45, rate: 1.8 },
  easy: { n: '순한맛', hp: 8, spd: .84, ehp: .85, rate: 1.14 },
  normal: { n: '보통맛', hp: 5, spd: 1.08, ehp: 1.08, rate: .85 },
  hot: { n: '매운맛', hp: 4, spd: 1.27, ehp: 1.4, rate: .68 }
};
// r: 0 흔함, 1 귀함, 2 전설
export const UP = [
  { id: 'belly', e: '🍚', c: '배', n: '큰 배', d: '배에 탄을 4개 더 담습니다', r: 0, max: 4 },
  { id: 'lung', e: '🌬️', c: '숨', n: '깊은 숨', d: '들이마시는 시간이 35% 길어집니다', r: 0, max: 3 },
  { id: 'wide', e: '👄', c: '입', n: '넓은 입', d: '삼키는 범위가 18% 넓어집니다', r: 0, max: 3 },
  { id: 'spice', e: '🌶️', c: '매', n: '매운맛', d: '뱉는 불의 피해가 25% 늘어납니다', r: 0, max: 5 },
  { id: 'spark', e: '🔥', c: '불', n: '센 불씨', d: '저절로 나가는 불씨가 더 세고 빨라집니다', r: 0, max: 4 },
  { id: 'boots', e: '👟', c: '발', n: '날쌘 짚신', d: '이동속도가 15% 빨라집니다', r: 0, max: 3 },
  { id: 'dash', e: '💨', c: '축', n: '축지법', d: '구르기를 25% 더 자주 씁니다', r: 0, max: 3 },
  { id: 'heart', e: '🍬', c: '엿', n: '호박엿', d: '최대 체력이 1 늘고 체력을 2 회복합니다', r: 0, max: 4 },
  { id: 'keen', e: '👀', c: '눈', n: '눈치 백단', d: '완벽하게 삼키기가 한결 쉬워집니다', r: 0, max: 2 },
  { id: 'split', e: '🫘', c: '쪽', n: '콩 쪼개기', d: '뱉은 불이 맞으면 작은 불 2개로 갈라집니다', r: 1, max: 2 },
  { id: 'blast', e: '🎆', c: '펑', n: '폭죽 트림', d: '뱉은 불이 터지며 둘레의 적도 태웁니다', r: 1, max: 3 },
  { id: 'orbit', e: '🔵', c: '돌', n: '도는 도깨비불', d: '도깨비불 1개가 곁을 돌며 적을 태웁니다', r: 1, max: 4 },
  { id: 'trail', e: '👣', c: '길', n: '불길 걸음', d: '구른 자리에 불길이 남습니다', r: 1, max: 2 },
  { id: 'frost', e: '❄️', c: '빙', n: '서리 입김', d: '뱉은 불에 맞은 적이 느려집니다', r: 1, max: 2 },
  { id: 'zap', e: '⚡', c: '번', n: '번개 트림', d: '뱉을 때 가까운 적들에게 번개가 옮겨붙습니다', r: 1, max: 3 },
  { id: 'vamp', e: '🍵', c: '약', n: '식후 보약', d: '탄을 45개 삼킬 때마다 체력을 1 회복합니다', r: 1, max: 2 },
  { id: 'pot', e: '🛡️', c: '솥', n: '솥뚜껑', d: '14초마다 공격을 한 번 막아 줍니다', r: 1, max: 2 },
  { id: 'wind', e: '🌀', c: '풍', n: '바람 짚신', d: '이동속도가 12% 빨라지고, 구른 뒤 2초 동안 훨씬 더 빨라집니다', r: 1, max: 2 },
  { id: 'gulpdash', e: '🤸', c: '꿀', n: '구르며 꿀꺽', d: '구르는 동안 닿은 탄을 모두 삼킵니다', r: 1, max: 1 },
  { id: 'iron', e: '🦾', c: '철', n: '강철 위장', d: '보라 가시탄도 삼킵니다. 배에 3배로 찹니다', r: 2, max: 1 },
  { id: 'twin', e: '👥', c: '쌍', n: '그림자 쌍둥이', d: '뱉을 때 그림자가 절반의 힘으로 한 번 더 뱉습니다', r: 2, max: 1 },
  { id: 'gold', e: '🔨', c: '금', n: '순금 방망이', d: '필살기를 1번 더 받고 필살기 피해가 60% 늘어납니다', r: 2, max: 2 },
  { id: 'feast', e: '🍱', c: '잔', n: '잔칫상', d: '배가 꽉 찼을 때 뱉는 만복포가 2배로 세집니다', r: 2, max: 1 },
  // 합체: mix 의 두 부적을 모두 가지면 나온다
  { id: 'dragon', e: '🐉', c: '용', n: '불꽃 용', d: '뱉을 때 불꽃 용이 날아올라 적을 휘감습니다', r: 3, max: 1, mix: ['spice', 'blast'] },
  { id: 'storm', e: '🌩️', c: '뇌', n: '천둥 잔치', d: '3초마다 하늘에서 벼락이 여러 줄기 떨어집니다', r: 3, max: 1, mix: ['zap', 'spark'] },
  { id: 'wheel', e: '🎡', c: '륜', n: '불수레 바퀴', d: '커다란 불수레 셋이 넓게 돌며 적과 탄을 태웁니다', r: 3, max: 1, mix: ['orbit', 'boots'] },
  { id: 'flower', e: '💠', c: '화', n: '얼음꽃', d: '뱉을 때 얼음꽃이 피어 둘레의 적을 얼리고 탄을 금화로 바꿉니다', r: 3, max: 1, mix: ['frost', 'wide'] },
  { id: 'meteor', e: '🌠', c: '별', n: '별똥별', d: '탄을 10개 삼킬 때마다 별똥별이 떨어집니다', r: 3, max: 1, mix: ['split', 'keen'] },
  { id: 'clone', e: '👶', c: '군', n: '꼬마 도깨비단', d: '꼬마 도깨비 둘이 따라다니며 함께 불을 쏩니다', r: 3, max: 1, mix: ['belly', 'dash'] }
];
export const RN = ['흔함', '귀함', '전설', '합체'];
export const EN = {
  lantern: { hp: 26, r: .6, spd: 2, cost: 1, pt: 100 }, mushroom: { hp: 42, r: .7, spd: 1.1, cost: 1.5, pt: 140 }, kite: { hp: 24, r: .65, spd: 4.2, cost: 1.4, pt: 150 },
  stone: { hp: 85, r: .95, spd: 1.5, cost: 2, pt: 200 }, toad: { hp: 55, r: .85, spd: 1.5, cost: 2, pt: 200 }, drum: { hp: 72, r: .75, spd: 1.3, cost: 2.6, pt: 260 }, ice: { hp: 58, r: .65, spd: 2, cost: 2.3, pt: 240 }, jar: { hp: 170, r: .85, spd: 0, cost: 9, pt: 500 },
  mandu: { hp: 48, r: .75, spd: 1.6, cost: 1.5, pt: 150 }, ottugi: { hp: 78, r: .8, spd: 1.2, cost: 2, pt: 210 }, bubble: { hp: 36, r: .7, spd: 1.3, cost: 1.6, pt: 180 }, ghost: { hp: 50, r: .65, spd: 2.2, cost: 2, pt: 230 }, spark: { hp: 44, r: .6, spd: 3.4, cost: 1.8, pt: 220 }
};
export const POOL = [['lantern', 'mushroom', 'kite'], ['stone', 'toad', 'lantern', 'kite', 'mushroom'], ['drum', 'kite', 'stone', 'toad', 'mushroom'], ['ice', 'drum', 'stone', 'toad', 'kite']];
export const BOSS = [
  { t: 'bee', n: '꽃가마 여왕벌', hp: 1250, r: 1.6 }, { t: 'imugi', n: '장마 이무기', hp: 2500, r: 1.3 }, { t: 'scare', n: '허수아비 장군', hp: 4600, r: 1.3 }, { t: 'frost', n: '서리 임금', hp: 7600, r: 1.9 }, { t: 'moon', n: '달을 삼킨 그믐', hp: 9800, r: 1.7 },
  { t: 'ricer', n: '칙칙폭폭 밥솥장군', hp: 1900, r: 1.7 }, { t: 'bear', n: '태엽 감은 곰돌이', hp: 3300, r: 1.6 }, { t: 'duck', n: '거품오리 대장', hp: 5400, r: 1.8 }, { t: 'mangtae', n: '망태할아버지', hp: 7800, r: 1.3 }, { t: 'king', n: '도깨비대왕', hp: 9000, r: 1.6 }
];

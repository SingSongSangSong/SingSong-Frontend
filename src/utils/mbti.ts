import {msg} from '../i18n';

export type Axis = 0 | 1 | 2 | 3; // 분위기, 음역, 선곡, 무대
export const LETTERS = [
  ['E', 'I'],
  ['H', 'L'],
  ['N', 'O'],
  ['S', 'T'],
] as const;
export type Choice = 0 | 1; // 0 = 첫 글자 쪽
export type MbtiCode = string;
export interface MbtiQuestion {
  axis: Axis;
  text: string;
  options: [string, string]; // 곡 문항이면 빈 문자열 두 개
  songs?: [number, number]; // 곡 문항만: 보기별 songId
}

const ask = (axis: Axis, text: string, a: string, b: string): MbtiQuestion => ({
  axis,
  text,
  options: [a, b],
});
const pickSong = (axis: Axis, songs: [number, number]): MbtiQuestion => ({
  ...ask(axis, msg('둘 중 뭐 부를래?'), '', ''),
  songs,
});

// 축이 섞이게 놓은 화면 순서
export const QUESTIONS: MbtiQuestion[] = [
  ask(
    0,
    msg('노래방 문을 열자마자'),
    msg('신나는 곡으로 바로 달린다'),
    msg('잔잔한 곡으로 목부터 푼다'),
  ),
  ask(
    1,
    msg('하이라이트 고음이 다가온다'),
    msg('원키로 지른다'),
    msg('키를 내린다'),
  ),
  ask(
    2,
    msg('예약 목록 첫 곡은'),
    msg('이번 달 차트에 있는 노래'),
    msg('학창 시절에 부르던 노래'),
  ),
  ask(
    3,
    msg('친구가 부르는 중이다'),
    msg('화음 넣으며 같이 부른다'),
    msg('탬버린 들고 리액션'),
  ),
  // 보기 0 = 작은 것들을 위한 시 – 방탄소년단 / 보기 1 = 어떻게 이별까지 사랑하겠어 – AKMU
  pickSong(0, [68424, 67864]),
  // 보기 0 = 사건의 지평선 – 윤하 / 보기 1 = 스토커 – 10CM
  pickSong(1, [66508, 70692]),
  // 보기 0 = REDRED – CORTIS / 보기 1 = 벚꽃 엔딩 – 버스커버스커
  pickSong(2, [62920, 71598]),
  ask(3, msg('리모컨은'), msg('내 손에 있다'), msg('누가 잡든 상관없다')),
  ask(
    0,
    msg('10분 남았다. 마지막 곡은'),
    msg('다 같이 뛰는 곡'),
    msg('여운이 남는 곡'),
  ),
  ask(
    1,
    msg('점수가 낮게 나왔다'),
    msg('그래도 다음 곡은 고음'),
    msg('내 음역 곡으로 만회'),
  ),
  ask(
    2,
    msg('친구가 처음 듣는 노래를 불렀다'),
    msg('무슨 노래야? 바로 담는다'),
    msg('역시 아는 노래가 최고'),
  ),
  ask(
    3,
    msg('"한 곡 더!" 소리가 들린다'),
    msg('마이크를 다시 잡는다'),
    msg('다음 사람을 밀어준다'),
  ),
];

export const CODES: MbtiCode[] = LETTERS.reduce<string[]>(
  (heads, pair) => heads.flatMap(head => pair.map(letter => head + letter)),
  [''],
);

export const isCode = (v: unknown): v is MbtiCode =>
  CODES.includes(v as MbtiCode);

export const percentsOf = (
  answers: Choice[],
): [number, number, number, number] => {
  if (answers.length !== QUESTIONS.length) {
    throw new Error(`mbti: ${answers.length} answers`);
  }
  const of = (axis: Axis) =>
    Math.round(
      (answers.filter((c, i) => QUESTIONS[i].axis === axis && c === 0).length /
        3) *
        100,
    );
  return [of(0), of(1), of(2), of(3)];
};

export const codeOf = (answers: Choice[]): MbtiCode =>
  percentsOf(answers)
    .map((percent, axis) => LETTERS[axis][percent > 50 ? 0 : 1])
    .join('');

export const seedsOf = (answers: Choice[]): number[] =>
  QUESTIONS.flatMap((q, i) => (q.songs ? [q.songs[answers[i]]] : []));

export const prefOf = (
  code: MbtiCode,
): {vocalRange: 'high' | 'low'; preferEasy: boolean; tags: string[]} => ({
  vocalRange: code[1] === 'H' ? 'high' : 'low',
  preferEasy: code[1] === 'L',
  tags: [
    code[0] === 'E' ? 'dance' : 'ballads',
    ...(code[2] === 'O' ? ['classics'] : []),
  ],
});

export const matchOf = (code: MbtiCode): MbtiCode =>
  code.slice(0, 3) + (code[3] === 'S' ? 'T' : 'S');

export const groupOf = (code: MbtiCode) =>
  code.slice(0, 2) as 'EH' | 'EL' | 'IH' | 'IL';

export const TYPE_NAME: Record<MbtiCode, string> = {
  EHNS: msg('고음 폭주 센터'),
  EHNT: msg('떼창 응원단장'),
  EHOS: msg('그 시절 록스타'),
  EHOT: msg('추억의 샤우팅 메이트'),
  ELNS: msg('요즘 노래 댄스 담당'),
  ELNT: msg('탬버린 장인'),
  ELOS: msg('회식의 트로트 왕'),
  ELOT: msg('박수 부대 대장'),
  IHNS: msg('새벽 고음 발라더'),
  IHNT: msg('숨은 고수 리액션 장인'),
  IHOS: msg('이별 노래 전문가'),
  IHOT: msg('감성 충전 관객'),
  ILNS: msg('잔잔한 감성러'),
  ILNT: msg('조용한 선곡 요정'),
  ILOS: msg('포장마차 음유시인'),
  ILOT: msg('옛 노래 허밍러'),
};

export const TYPE_LINE: Record<MbtiCode, string> = {
  EHNS: msg('신곡 고음도 원키로 달려요. 마이크를 잡으면 방이 들썩여요.'),
  EHNT: msg('최신곡 떼창은 먼저 시작해요. 화끈한 호응으로 분위기를 올려요.'),
  EHOS: msg('추억의 명곡을 시원하게 질러요. 그 시절 무대가 다시 열려요.'),
  EHOT: msg('아는 노래가 나오면 함께 외쳐요. 추억까지 크게 불러내요.'),
  ELNS: msg('요즘 노래에 몸이 먼저 움직여요. 편한 음으로도 무대를 채워요.'),
  ELNT: msg('탬버린 하나로 박자를 살려요. 누구의 노래든 신곡처럼 빛나요.'),
  ELOS: msg('구성진 한 곡으로 모두를 일으켜요. 앙코르는 늘 예약이에요.'),
  ELOT: msg('익숙한 노래에 박수가 절로 나와요. 곁에 있으면 힘이 나요.'),
  IHNS: msg('잔잔하게 시작해 고음을 터뜨려요. 새벽 감성이 목소리에 담겨요.'),
  IHNT: msg('고음 실력을 조용히 품고 있어요. 남의 무대도 섬세하게 빛내요.'),
  IHOS: msg('이별 노래의 고음을 깊게 불러요. 부르고 나면 여운이 오래 남아요.'),
  IHOT: msg('옛 발라드를 마음으로 들어요. 가끔 보태는 고음이 특별해요.'),
  ILNS: msg('편한 음으로 감정을 차분히 담아요. 요즘 노래도 내 색으로 불러요.'),
  ILNT: msg('숨은 좋은 노래를 잘 골라요. 조용히 분위기를 완성해 줘요.'),
  ILOS: msg('옛 노래에 이야기를 실어 불러요. 낮은 목소리가 오래 남아요.'),
  ILOT: msg('추억의 노래를 나직이 따라 불러요. 편안한 온기를 더해 줘요.'),
};

export const AXIS_LABEL: [string, string][] = [
  [msg('신나게'), msg('잔잔하게')],
  [msg('고음'), msg('편한 음')],
  [msg('요즘 노래'), msg('추억 노래')],
  [msg('주인공'), msg('탬버린')],
];

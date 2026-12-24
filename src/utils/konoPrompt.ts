import {KonoItem, KonoRatingBody} from '../types';

export type KonoQuestion = {
  key: KonoItem | 'machine' | 'isCoin' | 'songsPer1000';
  label: string;
  choices: {label: string; value: KonoRatingBody[keyof KonoRatingBody]}[];
};

const FACES = [
  {label: '😣', value: 1 as const},
  {label: '😐', value: 2 as const},
  {label: '😆', value: 3 as const},
];

// 순서: 마이크 → 음향 → 청결 → 최신곡 → 대기 → 기계 → (코인 모름일 때만) 코인 → (일반 노래방이 아닐 때만) 가격. 에코는 잘 몰라서 뺐다
export const KONO_QUESTIONS: KonoQuestion[] = [
  {key: 'mic', label: '마이크 어때요?', choices: FACES},
  {key: 'sound', label: '음향 어때요?', choices: FACES},
  {key: 'clean', label: '깨끗해요?', choices: FACES},
  {
    key: 'newSongs',
    label: '최신곡 잘 들어와요?',
    choices: [
      {label: '늦어요', value: 1},
      {label: '보통', value: 2},
      {label: '잘 들어와요', value: 3},
    ],
  },
  {
    key: 'wait',
    label: '대기 있었어요?',
    choices: [
      {label: '없음', value: 1},
      {label: '조금', value: 2},
      {label: '많음', value: 3},
    ],
  },
  {
    key: 'machine',
    label: '어떤 기계예요?',
    choices: [
      {label: 'TJ', value: 'TJ'},
      {label: '금영', value: 'KY'},
      {label: '둘 다', value: 'BOTH'},
    ],
  },
  {
    key: 'isCoin',
    label: '여기 코인 노래방 맞아요?',
    choices: [
      {label: '네', value: true},
      {label: '아니요', value: false},
    ],
  },
  {
    key: 'songsPer1000',
    label: '천 원에 몇 곡이에요?',
    choices: [
      {label: '1곡', value: 1},
      {label: '2곡', value: 2},
      {label: '3곡', value: 3},
      {label: '4곡 이상', value: 4},
      {label: '시간제', value: 0},
    ],
  },
];

export function nextQuestion(
  answered: Set<string>,
  coin: boolean | null,
): KonoQuestion | null {
  return (
    KONO_QUESTIONS.find(
      q =>
        !answered.has(q.key) &&
        !(q.key === 'isCoin' && coin !== null) &&
        !(q.key === 'songsPer1000' && coin === false),
    ) ?? null
  );
}

// 하루 한 번: 날짜는 한국 시간 기준.
export function promptKey(konoId: number, date: Date): string {
  const kst = new Date(date.getTime() + 9 * 3600 * 1000);
  return `konoPrompt:${konoId}:${kst.toISOString().slice(0, 10)}`;
}

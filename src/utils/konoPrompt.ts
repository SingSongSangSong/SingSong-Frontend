import {KonoItem, KonoRatingBody} from '../types';
import {msg} from '../i18n';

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
  {key: 'mic', label: msg('마이크 어때요?'), choices: FACES},
  {key: 'sound', label: msg('음향 어때요?'), choices: FACES},
  {key: 'clean', label: msg('깨끗해요?'), choices: FACES},
  {
    key: 'newSongs',
    label: msg('최신곡 잘 들어와요?'),
    choices: [
      {label: msg('늦어요'), value: 1},
      {label: msg('보통'), value: 2},
      {label: msg('잘 들어와요'), value: 3},
    ],
  },
  {
    key: 'wait',
    label: msg('대기 있었어요?'),
    choices: [
      {label: msg('없음'), value: 1},
      {label: msg('조금'), value: 2},
      {label: msg('많음'), value: 3},
    ],
  },
  {
    key: 'machine',
    label: msg('어떤 기계예요?'),
    choices: [
      {label: 'TJ', value: 'TJ'},
      {label: msg('금영'), value: 'KY'},
      {label: msg('둘 다'), value: 'BOTH'},
    ],
  },
  {
    key: 'isCoin',
    label: msg('여기 코인 노래방 맞아요?'),
    choices: [
      {label: msg('네'), value: true},
      {label: msg('아니요'), value: false},
    ],
  },
  {
    key: 'songsPer1000',
    label: msg('천 원에 몇 곡이에요?'),
    choices: [
      {label: msg('1곡'), value: 1},
      {label: msg('2곡'), value: 2},
      {label: msg('3곡'), value: 3},
      {label: msg('4곡 이상'), value: 4},
      {label: msg('시간제'), value: 0},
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

// 한국 시간으로 며칠인지(YYYY-MM-DD)
export const kstDay = (date: Date): string =>
  new Date(date.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);

// 하루 한 번: 날짜는 한국 시간 기준.
export function promptKey(konoId: number, date: Date): string {
  return `konoPrompt:${konoId}:${kstDay(date)}`;
}

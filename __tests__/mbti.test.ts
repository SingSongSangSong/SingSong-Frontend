import {
  CODES,
  Choice,
  QUESTIONS,
  TYPE_LINE,
  TYPE_NAME,
  codeOf,
  groupOf,
  isCode,
  matchOf,
  percentsOf,
  prefOf,
  seedsOf,
} from '../src/utils/mbti';

const all0 = Array(12).fill(0) as Choice[];

it('12문제, 축마다 3문제, 축마다 곡 문항 1개(무대 축 제외)', () => {
  expect(QUESTIONS).toHaveLength(12);
  [0, 1, 2, 3].forEach(a =>
    expect(QUESTIONS.filter(q => q.axis === a)).toHaveLength(3),
  );
  [0, 1, 2].forEach(a =>
    expect(QUESTIONS.filter(q => q.axis === a && q.songs)).toHaveLength(1),
  );
  expect(QUESTIONS.filter(q => q.axis === 3 && q.songs)).toHaveLength(0);
});

it('모두 보기 0이면 EHNS, 모두 보기 1이면 ILOT', () => {
  expect(codeOf(all0)).toBe('EHNS');
  expect(codeOf(Array(12).fill(1))).toBe('ILOT');
});

it('축에서 2:1이면 많은 쪽 글자', () => {
  const a = [...all0];
  a[QUESTIONS.findIndex(q => q.axis === 3)] = 1;
  expect(codeOf(a)).toBe('EHNS');
  expect(percentsOf(a)).toEqual([100, 100, 100, 67]);
});

it('4096가지 답에서 16유형이 모두 나온다', () => {
  const seen = new Set(
    Array.from({length: 4096}, (_, n) =>
      codeOf(
        Array.from(
          {length: 12},
          (__, i) => (Math.floor(n / 2 ** i) % 2) as Choice,
        ),
      ),
    ),
  );
  expect([...seen].sort()).toEqual([...CODES].sort());
  expect(seen.size).toBe(16);
});

it('답이 12개가 아니면 던진다', () => {
  expect(() => codeOf([0, 1])).toThrow();
});

it('prefOf', () => {
  expect(prefOf('EHNS')).toEqual({
    vocalRange: 'high',
    preferEasy: false,
    tags: ['dance'],
  });
  expect(prefOf('ILOT')).toEqual({
    vocalRange: 'low',
    preferEasy: true,
    tags: ['ballads', 'classics'],
  });
});

it('matchOf는 무대 글자만 뒤집는다', () => {
  expect(matchOf('EHNS')).toBe('EHNT');
  expect(matchOf('ILOT')).toBe('ILOS');
});

it('groupOf', () => {
  expect(groupOf('ILOT')).toBe('IL');
});

it('isCode는 모르는 값을 거른다', () => {
  expect(isCode('EHNS')).toBe(true);
  expect(isCode('ABCD')).toBe(false);
  expect(isCode(undefined)).toBe(false);
});

it('유형 16개 모두 이름과 설명이 있다', () => {
  expect(CODES).toHaveLength(16);
  CODES.forEach(c => {
    expect(TYPE_NAME[c]).toBeTruthy();
    expect(TYPE_LINE[c]).toBeTruthy();
  });
});

it('seedsOf는 곡 문항에서 고른 곡 3개', () => {
  expect(seedsOf(all0)).toHaveLength(3);
});

it('곡 문항 6개 id는 모두 0보다 크고 서로 다르다', () => {
  const ids = QUESTIONS.flatMap(q => q.songs ?? []);
  expect(ids).toHaveLength(6);
  ids.forEach(id => expect(id).toBeGreaterThan(0));
  expect(new Set(ids).size).toBe(6);
});

it('씨앗 곡은 보기 0이면 [분위기, 음역, 선곡] 순서 곡 id', () => {
  expect([...seedsOf(all0)].sort((a, b) => a - b)).toEqual(
    [62920, 66508, 68424].sort((a, b) => a - b),
  );
});

it('씨앗 곡은 보기 1이면 나머지 3곡 id', () => {
  expect(
    [...seedsOf(Array(12).fill(1) as Choice[])].sort((a, b) => a - b),
  ).toEqual([67864, 70692, 71598].sort((a, b) => a - b));
});

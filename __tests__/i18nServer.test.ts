import {applyLang} from '../src/i18n';
import {tServer} from '../src/i18n/server';

afterEach(() => applyLang('ko'));

const cases: [string, string][] = [
  ['발라드송', 'Ballads'],
  ['그시절띵곡', 'Classics'],
  ['좋은 날과 비슷', 'Similar to 좋은 날'],
  ['봄날와 비슷', 'Similar to 봄날'],
  ['비슷한 보관함에 많이 담긴 곡', 'Popular in similar lists'],
  ['1990년대', '1990s'],
  ['요즘 차트', 'On the charts'],
  ['남자 발라드', 'Male Ballads'],
  [
    '발라드·이별 · 남자 노래 · 보관한 곡 포함',
    'Ballads·Breakup · Male songs · Saved songs included',
  ],
  ['오늘 AI 추천 5번을 다 썼어요', "You've used all 5 AI picks for today"],
  ['3옥타브도#', 'C#5'],
  ['2옥타브라', 'A4'],
  ['서버가 새로 보낸 말', '서버가 새로 보낸 말'],
  ['', ''],
];

test.each(cases)('영어: %s', (ko, en) => {
  applyLang('en');
  expect(tServer(ko)).toBe(en);
});

test.each(cases)('한국어는 받은 그대로: %s', ko => {
  expect(tServer(ko)).toBe(ko);
});

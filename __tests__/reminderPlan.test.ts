import {applyLang} from '../src/i18n';
import {buildReminders} from '../src/utils/reminderPlan';

const at = (y: number, m: number, d: number, h = 18, min = 30) =>
  new Date(y, m - 1, d, h, min).getTime();
const times = (now: Date) => buildReminders(now, []).map(r => r.timestamp);
const WED = new Date(2026, 11, 30, 10, 0); // 2026-12-30 수요일

it('수요일: 다음 두 주의 금·토 네 번, 해를 넘긴다', () => {
  expect(times(WED)).toEqual([
    at(2027, 1, 1),
    at(2027, 1, 2),
    at(2027, 1, 8),
    at(2027, 1, 9),
  ]);
});

it('금요일 06:30은 정확히 12시간이라 오늘도 넣는다', () => {
  expect(times(new Date(2026, 11, 25, 6, 30))[0]).toBe(at(2026, 12, 25));
});

it('금요일 09:00과 20:00은 오늘을 빼고 토요일부터', () => {
  for (const h of [9, 20]) {
    expect(times(new Date(2026, 11, 25, h, 0))).toEqual([
      at(2026, 12, 26),
      at(2027, 1, 1),
      at(2027, 1, 2),
    ]);
  }
});

it('토요일 23:00은 다음 금요일부터', () => {
  expect(times(new Date(2026, 11, 26, 23, 0))[0]).toBe(at(2027, 1, 1));
});

it('담은 곡이 없으면 인기곡 문구로 홈을 연다', () => {
  expect(buildReminders(WED, [])[0]).toEqual({
    id: 'revisit-2027-01-01',
    title: '(광고) 오늘 노래방에서 뭐 부르지?',
    body: '(광고) 싱송생송에서 지금 인기곡을 확인해 보세요',
    kind: 'chart',
    deepLink: 'singsongsangsong://home',
    timestamp: at(2027, 1, 1),
  });
});

it('담은 곡은 하나씩 쓰고 모자라면 돌려 쓴다', () => {
  const r = buildReminders(WED, ['A', 'B']);
  expect(r.map(x => x.title)).toEqual(
    ['A', 'B', 'A', 'B'].map(s => `(광고) 담아 둔 〈${s}〉, 오늘 불러 볼까요?`),
  );
  expect(r[0]).toMatchObject({
    body: '(광고) 싱송생송 보관함에서 번호를 바로 볼 수 있어요',
    kind: 'keep',
    deepLink: 'singsongsangsong://keep',
  });
});

it('제목이 빈 곡은 건너뛰고, 다 비면 인기곡 문구', () => {
  expect(buildReminders(WED, [null, 'B'])[0].title).toContain('〈B〉');
  expect(buildReminders(WED, [null, '', undefined])[0].kind).toBe('chart');
});

it('다른 언어에서는 광고 표시만 두고 그 언어로 쓴다', () => {
  applyLang('en');
  try {
    expect(buildReminders(WED, ['Spring Day'])[0]).toMatchObject({
      title: '(광고) Sing “Spring Day” from your list today?',
      body: '(광고) Its number is in your SingSong lists',
    });
  } finally {
    applyLang('ko');
  }
});

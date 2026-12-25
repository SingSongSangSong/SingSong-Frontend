import {applyLang, LANGS, t} from '../src/i18n';
import {tServer} from '../src/i18n/server';
import {wheelTextWidth} from '../src/utils/party';

afterEach(() => applyLang('ko'));

const foreign = LANGS.map(l => l.code).filter(c => c !== 'ko');

test('여러 곳에서 쓰는 짧은 말은 어느 자리에서도 뜻이 맞다', () => {
  applyLang('en');
  // 음역대가 없음 / 대기가 없음
  expect(t('없음')).toBe('None');
  // 음역대가 보통 / 최신곡이 보통 / 😐
  expect(t('보통')).toBe('Average');
});

test.each(foreign)(
  '%s: 서버가 보내는 장르와 AI 답에 한국어가 남지 않는다',
  lang => {
    applyLang(lang);
    const texts = [
      '간단 검색 결과예요',
      '성인가요/트로트',
      '국내드라마',
      '포크/블루스',
      '애니메이션/웹툰',
      '일렉트로니카',
      '키즈',
      '국내영화',
      '국외영화',
      '월드뮤직',
      '컨트리',
      '재즈',
      '클래식',
      '창작동요',
      '국내뮤지컬',
    ];
    expect(texts.filter(x => /[가-힣]/.test(tServer(x)))).toEqual([]);
  },
);

test('룰렛 글자 크기: 한국어는 글자 수 그대로, 다른 언어는 좁은 글자를 좁게 센다', () => {
  expect(wheelTextWidth('노래 부르기')).toBe(6);
  applyLang('en');
  expect(wheelTextWidth("neighbor's pick")).toBeCloseTo(9);
  expect(wheelTextWidth('노래')).toBe(2);
  applyLang('th');
  expect(wheelTextWidth('เลี้ยง')).toBeCloseTo(2.4); // 위아래에 붙는 부호는 너비가 없다
});

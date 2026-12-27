import {getLang, msg, t} from './index';

// 서버가 한국어로 보내는 짧은 말. 여기 없는 말은 받은 그대로 보인다.
const KNOWN = new Set<string>([
  // 태그 (서버 listTagsV4)
  msg('밴드송'),
  msg('힙합송'),
  msg('J-POP송'),
  msg('뮤지컬송'),
  msg('그시절띵곡'),
  msg('마무리송'),
  msg('고음송'),
  msg('저음송'),
  msg('댄스송'),
  msg('발라드송'),
  msg('이별송'),
  msg('R&B송'),
  msg('듀엣송'),
  msg('썸송'),
  msg('팝스타송'),
  msg('비올때송'),
  msg('캐롤송'),
  msg('사회생활송'),
  msg('축가송'),
  msg('입대송'),
  // 취향 태그 (서버 airec.TagLabel)
  msg('이별'),
  msg('발라드'),
  msg('썸'),
  msg('캐롤'),
  msg('듀엣'),
  msg('비 오는 날'),
  msg('축가'),
  msg('군대'),
  msg('회식'),
  msg('마무리'),
  msg('명곡'),
  msg('신나는'),
  msg('고음'),
  msg('저음'),
  msg('알앤비'),
  msg('팝'),
  msg('힙합'),
  msg('뮤지컬'),
  msg('밴드'),
  // 고른 까닭 (서버 airec.reasons, genderWord, 멜론 장르)
  msg('인기'),
  msg('요즘 차트'),
  msg('쉬움'),
  msg('남자'),
  msg('여자'),
  msg('혼성'),
  msg('댄스'),
  msg('랩/힙합'),
  msg('록/메탈'),
  msg('인디음악'),
  msg('트로트'),
  msg('성인가요/트로트'),
  msg('국내드라마'),
  msg('포크/블루스'),
  msg('애니메이션/웹툰'),
  msg('일렉트로니카'),
  msg('키즈'),
  msg('국내영화'),
  msg('국외영화'),
  msg('월드뮤직'),
  msg('컨트리'),
  msg('재즈'),
  msg('클래식'),
  msg('창작동요'),
  msg('국내뮤지컬'),
  msg('비슷한 보관함에 많이 담긴 곡'),
  msg('남자 노래'),
  msg('여자 노래'),
  msg('보관한 곡 포함'),
  msg('최근 본 곡'),
  // AI 답 (서버 airec.Recommend)
  msg('고음 자신 있음 기준으로 골랐어요'),
  msg('저음이 편한 기준으로 골랐어요'),
  msg('간단 검색 결과예요'),
  // 월드컵 주제
  msg('가수'),
  // 취향 카드의 규칙 별명 (서버 card.go ruleNicknames)
  msg('감성 발라더'),
  msg('분위기 메이커'),
  msg('랩 좀 하는 사람'),
  msg('그루브 장인'),
  msg('샤우팅 담당'),
  msg('숨은 명곡 수집가'),
  msg('흥 부자'),
  msg('제이팝 덕후'),
  msg('팝송 장인'),
  msg('노래방 만능캐'),
  msg('뭐든 잘 부르는 사람'),
]);

const NOTES: Record<string, string> = {
  도: 'C',
  레: 'D',
  미: 'E',
  파: 'F',
  솔: 'G',
  라: 'A',
  시: 'B',
};

// 탈퇴한 회원 이름(서버 member.go)만 옮긴다. 사람이 지은 이름은 tServer로 나누면 안 된다.
export const tName = (name: string): string =>
  name === msg('(알수없음)') ? t(name) : name;

export const tServer = (text: string): string => {
  if (getLang() === 'ko' || !text) {
    return text;
  }
  if (KNOWN.has(text)) {
    return t(text);
  }
  const similar = text.match(/^(.+)[과와] 비슷$/);
  if (similar) {
    return t('{name}과 비슷', {name: similar[1]});
  }
  const fan = text.match(/^(.+)[을를] 자주 부르는 사람$/);
  if (fan) {
    return t('{name}을 자주 부르는 사람', {name: fan[1]});
  }
  const cup = text.match(/^(.+) 월드컵$/);
  if (cup) {
    return t('{name} 월드컵', {name: tServer(cup[1])});
  }
  const decade = text.match(/^(\d{4})년대$/);
  if (decade) {
    return t('{year}년대', {year: decade[1]});
  }
  // 한국의 2옥타브 라가 국제 표기로 A4다
  const note = text.match(/^(\d)옥타브([도레미파솔라시])(#?)$/);
  if (note) {
    return `${NOTES[note[2]]}${note[3]}${Number(note[1]) + 2}`;
  }
  const limit = text.match(/^오늘 AI 추천 (\d+)번을 다 썼어요$/);
  if (limit) {
    return t('오늘 AI 추천 {n}번을 다 썼어요', {n: limit[1]});
  }
  // "발라드·이별 · 남자 노래", "남자 발라드"처럼 이어 붙인 말
  for (const mark of [' · ', '·', ' ']) {
    if (text.includes(mark)) {
      return text.split(mark).map(tServer).join(mark);
    }
  }
  return text;
};

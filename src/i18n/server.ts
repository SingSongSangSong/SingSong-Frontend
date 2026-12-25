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
  msg('비슷한 보관함에 많이 담긴 곡'),
  msg('남자 노래'),
  msg('여자 노래'),
  msg('보관한 곡 포함'),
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

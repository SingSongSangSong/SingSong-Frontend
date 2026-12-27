import {
  exampleTitleList,
  mainTitleList,
  subTitleList,
} from '../src/constants/keywords';

// 가이드 화면은 세 목록을 같은 번호로 읽는다
test('제목·설명·예시가 6개씩 짝이 맞는다', () => {
  expect([
    mainTitleList.length,
    subTitleList.length,
    exampleTitleList.length,
  ]).toEqual([6, 6, 6]);
});

// 예시는 "추천 검색"에서 누르면 입력칸에 그대로 들어간다
test('예시 하나는 질문 하나다', () => {
  expect(exampleTitleList.filter(e => e.includes('또는'))).toEqual([]);
});

// 지금 AI는 옥타브 조건을 읽지 않는다
test('AI가 읽지 않는 조건을 안내하지 않는다', () => {
  expect(
    [...mainTitleList, ...subTitleList, ...exampleTitleList].filter(s =>
      s.includes('옥타브'),
    ),
  ).toEqual([]);
});

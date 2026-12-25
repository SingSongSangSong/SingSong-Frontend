import {msg, t} from '../i18n';
import {tServer} from '../i18n/server';

const NO_RESULT = msg('검색 결과가 없습니다.');

// AI 결과 화면 캐릭터 말풍선 줄들. 나중에 Gemini 답장 한 줄로 바꿔 끼울 자리.
export const aiPickMessage = (
  query: string | undefined,
  count: number,
  serverMessage?: string,
): string[] => {
  if (count === 0) {
    return [t('맞는 노래를 찾지 못했어요.')];
  }
  const lines = [
    query
      ? t('‘{query}’에 맞는 노래 {count}곡을 골랐어요.', {query, count})
      : t('맞는 노래 {count}곡을 골랐어요.', {count}),
  ];
  const extra = serverMessage?.trim();
  if (extra && extra !== NO_RESULT) {
    lines.push(tServer(extra));
  }
  return lines;
};

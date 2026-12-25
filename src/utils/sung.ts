import {SungSong} from '../types';

export const keyLabel = (key: number) =>
  key === 0 ? '원키' : key > 0 ? `+${key}` : String(key);

// '2026-12-25' → '12월 25일', 올해가 아니면 연도까지
export const dayTitle = (day: string, now = new Date()) => {
  const [y, m, d] = day.split('-').map(Number);
  return `${y === now.getFullYear() ? '' : `${y}년 `}${m}월 ${d}일`;
};

// 서버가 최근 순으로 준 기록을 날짜별로 묶는다
export const groupByDay = (songs: SungSong[], now = new Date()) => {
  const groups: {day: string; title: string; data: SungSong[]}[] = [];
  songs.forEach(s => {
    const last = groups[groups.length - 1];
    if (last?.day === s.sungOn) {
      last.data.push(s);
    } else {
      groups.push({day: s.sungOn, title: dayTitle(s.sungOn, now), data: [s]});
    }
  });
  return groups;
};

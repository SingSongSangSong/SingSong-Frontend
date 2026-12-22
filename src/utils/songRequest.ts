import {RequestedSong, SongRequestItem} from '../types';

const ANONYMOUS = '익명'; // 서버가 빈 별명에 넣는 값

export const requestCount = (songs: RequestedSong[]) =>
  songs.reduce((n, s) => n + s.requests.length, 0);

// "민수, 지은 외 2명". 이름 있는 사람을 먼저 보인다.
export function requesterText(requests: SongRequestItem[]): string {
  const names = requests.map(r => r.nickname);
  const sorted = [
    ...names.filter(n => n !== ANONYMOUS),
    ...names.filter(n => n === ANONYMOUS),
  ];
  const rest = sorted.length - 2;
  return sorted.slice(0, 2).join(', ') + (rest > 0 ? ` 외 ${rest}명` : '');
}

export const REQUEST_NAME_MAX = 8;

// "12/22 21:05". 익명이 여럿일 때 누구인지 가리는 데 쓴다.
export function requestTime(createdAt: string): string {
  const d = new Date(createdAt);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${two(d.getHours())}:${two(
    d.getMinutes(),
  )}`;
}

export const requestShareText = (url: string) =>
  `나 노래방에서 뭐 부를까? 신청곡 받아요 🎤\n${url}`;

// 회원 별명을 링크 이름으로 미리 채운다. 게스트·탈퇴 기본값은 쓰지 않는다.
export const defaultRequestName = (nickname?: string) =>
  !nickname || nickname === 'Anonymous' || nickname === '(알수없음)'
    ? ''
    : [...nickname].slice(0, REQUEST_NAME_MAX).join('').trim();

import {STORE_LINK} from '../constants';
import {shownSong} from '../hooks/useSongName';
import {getLang, t} from '../i18n';

export function quizShareText(
  date: string,
  marks: boolean[],
  streak: number,
): string {
  const [, m, d] = date.split('-').map(Number);
  const hit = marks.filter(Boolean).length;
  const row = marks.map(ok => (ok ? '🟩' : '🟥')).join('');
  return t(
    '🎤 싱송생송 오늘의 퀴즈 {m}/{d}  {hit}/5\n{row}  🔥{streak}일 연속\n{link}',
    {m, d, hit, row, streak, link: STORE_LINK},
  );
}

export function worldcupShareText(
  name: string,
  winner: {songId: number; title: string; artist: string},
  isArtist: boolean,
): string {
  const {title, singer} = shownSong(winner.songId, winner.title, winner.artist);
  const who = isArtist ? singer : `${title} - ${singer}`;
  return t('🏆 내 {name} 우승: {who}\n{link}', {name, who, link: STORE_LINK});
}

// winners[i] = entry index that won the i-th match, in play order (round by round).
export function bracketState(count: number, winners: number[]) {
  let players = Array.from({length: count}, (_, i) => i);
  let offset = 0;
  while (players.length > 1) {
    const matches = players.length / 2;
    const done = winners.length - offset;
    const round =
      players.length === 2 ? t('결승') : t('{n}강', {n: players.length});
    if (done < matches) {
      const pair: [number, number] = [players[done * 2], players[done * 2 + 1]];
      return {round, match: done + 1, matches, pair};
    }
    players = winners.slice(offset, offset + matches);
    offset += matches;
  }
  return {round: t('결승'), match: 1, matches: 1, pair: null};
}

// 외국어 화면은 영어 제목 하나를 같이 쓴다
export const playlistTitle = (p: {title: string; titleEn?: string}) =>
  getLang() === 'ko' ? p.title : p.titleEn || p.title;

export function playlistShareText(
  title: string,
  songs: {
    songId: number;
    title: string;
    artist: string;
    songNumber: number;
  }[],
): string {
  const lines = songs.slice(0, 5).map(s => {
    const shown = shownSong(s.songId, s.title, s.artist);
    return `${shown.title} – ${shown.singer} (TJ ${s.songNumber})`;
  });
  return [`🎤 ${title}`, ...lines, STORE_LINK].join('\n');
}

// axios 오류의 HTTP 상태. 옛 서버(404)를 가려낼 때 쓴다.
export const statusOf = (e: unknown): number | undefined =>
  (e as {response?: {status?: number}} | null)?.response?.status;

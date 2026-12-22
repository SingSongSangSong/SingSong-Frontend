import {STORE_LINK} from '../constants';

export function quizShareText(
  date: string,
  marks: boolean[],
  streak: number,
): string {
  const [, m, d] = date.split('-').map(Number);
  const hit = marks.filter(Boolean).length;
  const row = marks.map(ok => (ok ? '🟩' : '🟥')).join('');
  return `🎤 싱송생송 오늘의 퀴즈 ${m}/${d}  ${hit}/5\n${row}  🔥${streak}일 연속\n${STORE_LINK}`;
}

export function worldcupShareText(
  name: string,
  winner: {title: string; artist: string},
  isArtist: boolean,
): string {
  const who = isArtist ? winner.artist : `${winner.title} - ${winner.artist}`;
  return `🏆 내 ${name} 우승: ${who}\n${STORE_LINK}`;
}

// winners[i] = entry index that won the i-th match, in play order (round by round).
export function bracketState(count: number, winners: number[]) {
  let players = Array.from({length: count}, (_, i) => i);
  let offset = 0;
  while (players.length > 1) {
    const matches = players.length / 2;
    const done = winners.length - offset;
    const round = players.length === 2 ? '결승' : `${players.length}강`;
    if (done < matches) {
      const pair: [number, number] = [players[done * 2], players[done * 2 + 1]];
      return {round, match: done + 1, matches, pair};
    }
    players = winners.slice(offset, offset + matches);
    offset += matches;
  }
  return {round: '결승', match: 1, matches: 1, pair: null};
}

export function playlistShareText(
  title: string,
  songs: {title: string; artist: string; songNumber: number}[],
): string {
  const lines = songs
    .slice(0, 5)
    .map(s => `${s.title} – ${s.artist} (TJ ${s.songNumber})`);
  return [`🎤 ${title}`, ...lines, STORE_LINK].join('\n');
}

// axios 오류의 HTTP 상태. 옛 서버(404)를 가려낼 때 쓴다.
export const statusOf = (e: unknown): number | undefined =>
  (e as {response?: {status?: number}} | null)?.response?.status;

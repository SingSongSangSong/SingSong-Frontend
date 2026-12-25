// Field names match the server's JSON tags (internal/handler/quiz.go, worldcup.go).
export interface QuizToday {
  date: string;
  opened: number;
  answered: number;
  correct: number;
  finished: boolean;
  streak: number;
  rank: number;
}

export interface QuizQuestion {
  no: number;
  kind: 'cover' | 'year' | 'desc';
  album: string;
  title: string;
  artist: string;
  description: string;
  options: string[];
  remainingMs: number;
}

export interface QuizAnswer {
  correct: boolean;
  answer: number;
  elapsedMs: number;
  remainingMs: number;
}

export interface QuizRankRow {
  rank: number;
  nickname: string;
  correct: number;
  remainingMs: number;
}

export interface QuizRanking {
  top: QuizRankRow[];
  me: QuizRankRow | null;
}

export interface WorldcupTheme {
  key: string;
  name: string;
  cover: string;
}

export interface WorldcupEntry {
  key: string;
  songId: number;
  title: string;
  artist: string;
  album: string;
  songNumber: number;
}

export interface WorldcupPlay {
  playId: number;
  theme: string;
  name: string;
  entries: WorldcupEntry[];
}

export interface WorldcupWinnerRow extends WorldcupEntry {
  wins: number;
}

export interface WorldcupFinish {
  winner: WorldcupEntry;
  winRate: number;
  firstWin: boolean;
  top: WorldcupWinnerRow[];
}

export interface WeeklyPlaylist {
  playlistId: number;
  title: string;
  description: string;
  titleEn?: string; // 옛 서버는 안 준다
  descriptionEn?: string;
  publishOn: string;
  songCount: number;
  covers: string[];
}

export interface WeeklyPlaylistSong {
  songId: number;
  title: string;
  artist: string;
  album: string;
  songNumber: number;
}

export interface WeeklyPlaylistDetail {
  playlistId: number;
  title: string;
  description: string;
  titleEn?: string; // 옛 서버는 안 준다
  descriptionEn?: string;
  publishOn: string;
  songs: WeeklyPlaylistSong[];
}

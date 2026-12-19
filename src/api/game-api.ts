import {API_GAME} from '../constants/api';
import {
  QuizAnswer,
  QuizQuestion,
  QuizRanking,
  QuizToday,
  WorldcupFinish,
  WorldcupPlay,
  WorldcupTheme,
  WeeklyPlaylist,
  WeeklyPlaylistDetail,
} from '../types';
import axiosInstance from './axiosIns';

// Unlike older helpers (which return the whole {message, data} body), these return the inner data.
export async function getQuizToday(): Promise<QuizToday> {
  const res = await axiosInstance.get(API_GAME.QUIZ_TODAY);
  return res.data.data;
}

export async function openQuizQuestion(no: number): Promise<QuizQuestion> {
  const res = await axiosInstance.post(API_GAME.QUIZ_OPEN(no));
  return res.data.data;
}

export async function answerQuizQuestion(
  no: number,
  choice: number,
): Promise<QuizAnswer> {
  const res = await axiosInstance.post(API_GAME.QUIZ_ANSWER(no), {choice});
  return res.data.data;
}

export async function getQuizRanking(): Promise<QuizRanking> {
  const res = await axiosInstance.get(API_GAME.QUIZ_RANKING);
  return res.data.data;
}

export async function getWorldcupThemes(): Promise<WorldcupTheme[]> {
  const res = await axiosInstance.get(API_GAME.WORLDCUP_THEMES);
  return res.data.data;
}

export async function startWorldcup(theme: string): Promise<WorldcupPlay> {
  const res = await axiosInstance.post(API_GAME.WORLDCUP_START(theme));
  return res.data.data;
}

export async function finishWorldcup(
  playId: number,
  winners: number[],
): Promise<WorldcupFinish> {
  const res = await axiosInstance.post(API_GAME.WORLDCUP_FINISH(playId), {
    winners,
  });
  return res.data.data;
}

export async function getWeeklyPlaylists(): Promise<WeeklyPlaylist[]> {
  const res = await axiosInstance.get(API_GAME.WEEKLY_PLAYLISTS);
  return res.data.data;
}

export async function getWeeklyPlaylist(
  id: number,
): Promise<WeeklyPlaylistDetail> {
  const res = await axiosInstance.get(API_GAME.WEEKLY_PLAYLIST(id));
  return res.data.data;
}

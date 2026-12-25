import React, {useEffect} from 'react';
import {create} from 'zustand';
import {postSongNames} from '../api/songName-api';
import {getLang} from '../i18n';
import type {SongForeignName} from '../types';

const MAX = 100; // 서버가 한 번에 받는 곡 수
const REST_MS = 30_000; // 실패한 뒤 쉬는 시간. 목록을 넘길 때마다 다시 묻지 않게

const useNames = create<Record<number, SongForeignName>>(() => ({}));
const asked = new Set<number>();
let queue: number[] = [];
let restUntil = 0;
// 못 받은 곡은 쉬고 나서 알아서 다시 묻는다. 서버가 계속 안 되면 그만둔다.
const RETRIES = 3;
const missed = new Set<number>();
let fails = 0;

const store = (names: SongForeignName[]) =>
  useNames.setState(Object.fromEntries(names.map(n => [n.songId, n])));

// 화면에 그리지 않고 바로 쓸 때(공유 글, 알림, 방 화면) 먼저 부른다. 못 받으면 원래 제목으로 나간다.
export const loadSongNames = async (songIds: number[]): Promise<void> => {
  const ids = songIds.filter(id => !asked.has(id)).slice(0, MAX);
  if (getLang() === 'ko' || ids.length === 0) {
    return;
  }
  try {
    store(await postSongNames(ids));
    ids.forEach(id => asked.add(id));
  } catch (e) {
    console.warn('곡 이름 받기 실패:', e);
  }
};

const flush = () => {
  const ids = queue;
  queue = [];
  for (let i = 0; i < ids.length; i += MAX) {
    const part = ids.slice(i, i + MAX);
    postSongNames(part)
      .then(names => {
        fails = 0;
        store(names);
      })
      .catch(() => {
        part.forEach(id => {
          asked.delete(id);
          missed.add(id);
        });
        if (Date.now() < restUntil) {
          return; // 같이 보낸 다른 묶음이 이미 실패했다
        }
        restUntil = Date.now() + REST_MS;
        if (fails++ < RETRIES) {
          setTimeout(askMissed, REST_MS);
        }
      });
  }
};

const ask = (songId: number) => {
  if (asked.has(songId)) {
    return;
  }
  if (Date.now() < restUntil) {
    missed.add(songId);
    return;
  }
  asked.add(songId);
  if (queue.push(songId) === 1) {
    setTimeout(flush, 30); // 같이 그려지는 줄을 한 번에 묻는다
  }
};

const askMissed = () => {
  restUntil = 0;
  const ids = [...missed];
  missed.clear();
  ids.forEach(ask);
};

// 테스트용
export const resetSongNames = () => {
  useNames.setState({}, true);
  asked.clear();
  queue = [];
  restUntil = 0;
  missed.clear();
  fails = 0;
};

const NOT_LATIN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/;

// lines: 원래 제목이 붙으면 둘째 줄이 길어져서 두 줄까지 쓴다
type ShownSong = {title: string; singer: string; sub: string; lines: 1 | 2};

const shown = (
  found: SongForeignName | undefined,
  name: string,
  artist: string,
): ShownSong => {
  if (getLang() === 'ko' || !found) {
    return {title: name, singer: artist, sub: artist, lines: 1};
  }
  const singer = found.artistEn || artist;
  const title = found.nameEn || found.nameRoman;
  if (!title || !NOT_LATIN.test(name)) {
    return {title: name, singer, sub: singer, lines: 1};
  }
  const sound =
    found.nameEn && found.nameRoman ? `${name} (${found.nameRoman})` : name;
  return {title, singer, sub: `${singer} · ${sound}`, lines: 2};
};

// 이미 받아 둔 이름으로 바로 답한다. 없으면 원래 제목.
export const shownSong = (songId: number, name: string, artist: string) =>
  shown(useNames.getState()[songId], name, artist);

// 한국어가 아닌 화면에서 곡을 읽을 수 있게: 영어 제목(없으면 발음)이 첫 줄, 가수와 노래방 화면에서 찾을 원래 제목은 둘째 줄
const useSongName = (
  songId: number | undefined,
  name: string,
  artist: string,
): ShownSong => {
  const foreign = getLang() !== 'ko';
  const found = useNames(s => (songId ? s[songId] : undefined));
  useEffect(() => {
    if (foreign && songId) {
      ask(songId);
    }
  }, [foreign, songId]);

  return shown(found, name, artist);
};

type Song = {songId: number; songName: string; singerName: string};

// 목록을 그리는 함수 안에서는 훅을 못 쓰므로 감싸서 쓴다
export const SongName = ({
  song,
  children,
}: {
  song: Song;
  children: (shown: ShownSong) => React.ReactNode;
}) => children(useSongName(song.songId, song.songName, song.singerName));

export default useSongName;

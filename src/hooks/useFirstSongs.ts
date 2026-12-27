import {useEffect, useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {getSingNow, getV2Chart} from '../api/song-api';
import {ChartV2Response, Song} from '../types';
import {chartDefaults} from '../utils/chart';
import {getLang} from '../i18n';
import usePreference from './usePreference';
import useRecentKeeps from './useRecentKeeps';
import useStarterSongs from './useStarterSongs';

const PAGE = 6;

type FirstSong = Pick<Song, 'songId' | 'songName' | 'singerName' | 'album'>;

// 첫 곡 고르기 목록: 고른 취향의 추천(한국어가 아니면 고른 종류의 대표곡), 비면 인기차트.
const useFirstSongs = (enabled: boolean) => {
  const {preference} = usePreference();
  const keepQ = useRecentKeeps();
  const [page, setPage] = useState(0);
  // 취향을 바꾸고 돌아오면 새 목록의 첫 쪽부터
  useEffect(() => setPage(0), [enabled]);
  const foreign = getLang() !== 'ko';
  const starter = useStarterSongs(enabled);
  // 대표곡과 차트에는 담았는지 표시가 없어 최근 담은 곡으로 거른다
  const kept = new Set(keepQ.data?.map(s => s.songId));
  const picksQ = useQuery({
    queryKey: ['singNow'],
    queryFn: getSingNow,
    enabled: enabled && !foreign,
  });
  const picks = foreign
    ? starter.songs.filter(s => !kept.has(s.songId))
    : (picksQ.data?.songs ?? []).filter(s => !s.isKeep);
  const waiting = picksQ.isFetching || starter.loading;
  const needChart = enabled && !waiting && picks.length === 0;
  const chartQ = useQuery<ChartV2Response>({
    queryKey: ['chartsV2'],
    queryFn: getV2Chart,
    staleTime: 3600000,
    enabled: needChart,
  });
  let songs: FirstSong[] = picks;
  const chart = chartQ.data?.data;
  if (needChart && chart) {
    const {gender, ageGroup} = chartDefaults(
      chart.gender,
      chart.ageGroup,
      preference?.singGender ?? undefined,
    );
    const found = chart.charts.find(
      c => c.chartKey === `${gender}_${ageGroup}`,
    );
    songs = (found?.songs ?? [])
      .filter(s => !kept.has(s.songId))
      .map(s => ({...s, singerName: s.artistName}));
  }
  const more = () => {
    if ((page + 1) * PAGE < songs.length) {
      setPage(page + 1);
      return;
    }
    setPage(0);
    if (!needChart && !foreign) {
      picksQ.refetch(); // 추천은 부를 때마다 다른 곡이 온다
    }
  };
  return {
    songs: songs.slice(page * PAGE, (page + 1) * PAGE),
    // 새 목록이 오는 동안 옛 곡을 보여 주면 누르려던 줄이 바뀐다
    loading: waiting || chartQ.isFetching || keepQ.isLoading,
    more,
  };
};

export default useFirstSongs;

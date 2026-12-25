import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {getSingNow, getV2Chart} from '../api/song-api';
import {ChartV2Response, Song} from '../types';
import {chartDefaults} from '../utils/chart';
import usePreference from './usePreference';

const PAGE = 6;

type FirstSong = Pick<Song, 'songId' | 'songName' | 'singerName' | 'album'>;

// 첫 곡 고르기 목록: 고른 취향의 추천, 취향이 없거나 추천이 비면 인기차트.
const useFirstSongs = (enabled: boolean) => {
  const {preference} = usePreference();
  const [page, setPage] = useState(0);
  const picksQ = useQuery({
    queryKey: ['singNow'],
    queryFn: getSingNow,
    enabled,
  });
  const picks = (picksQ.data?.songs ?? []).filter(s => !s.isKeep);
  const needChart = enabled && !picksQ.isFetching && picks.length === 0;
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
    songs = (found?.songs ?? []).map(s => ({...s, singerName: s.artistName}));
  }
  const more = () => {
    if ((page + 1) * PAGE < songs.length) {
      setPage(page + 1);
      return;
    }
    setPage(0);
    if (!needChart) {
      picksQ.refetch(); // 추천은 부를 때마다 다른 곡이 온다
    }
  };
  return {
    songs: songs.slice(page * PAGE, (page + 1) * PAGE),
    // 새 목록이 오는 동안 옛 곡을 보여 주면 누르려던 줄이 바뀐다
    loading: picksQ.isFetching || chartQ.isFetching,
    more,
  };
};

export default useFirstSongs;

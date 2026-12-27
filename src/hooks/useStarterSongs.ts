import {useQuery} from '@tanstack/react-query';
import {getStarterSongs, StarterSong} from '../api/song-api';
import {getLang} from '../i18n';
import {useSongKinds} from '../store/useSongKindsStore';

const NONE: StarterSong[] = [];

// 고른 종류의 대표곡. 첫 화면, 홈, 검색이 같이 쓴다. 못 받으면 빈 목록이고 부르는 쪽이 알아서 숨긴다.
const useStarterSongs = (enabled: boolean) => {
  const kinds = useSongKinds();
  const {data, isLoading, refetch} = useQuery({
    queryKey: ['starterSongs', ...kinds],
    queryFn: () => getStarterSongs(kinds),
    enabled: enabled && getLang() !== 'ko',
    retry: false,
    staleTime: 3600000,
  });
  return {songs: data ?? NONE, loading: isLoading, refetch};
};

export default useStarterSongs;

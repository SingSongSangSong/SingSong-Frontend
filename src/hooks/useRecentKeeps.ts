import {useQuery} from '@tanstack/react-query';
import {getKeepV2} from '../api/keep-api';
import {KeepSongV2} from '../types';

// 최근 담은 곡(최대 10개). 게스트도 회원 행과 토큰이 있어 같이 쓴다.
// 키가 keepLists로 시작해 담고 뺄 때 하는 새로고침을 같이 받는다.
const useRecentKeeps = () =>
  useQuery({
    queryKey: ['keepLists', 'recent'],
    queryFn: () => getKeepV2('recent', -1, 10),
    select: (data: {data: {songs: KeepSongV2[]}}) => data.data.songs,
  });

export default useRecentKeeps;

import {useRef, useState} from 'react';
// import postRcdRefresh from '../api/recommendation/postRcdRefresh';
import {Song} from '../types';
import Toast from 'react-native-toast-message';
import {logButtonClick, logRefresh} from '../utils';
import * as amplitude from '@amplitude/analytics-react-native';
// import useKeepListStore from '../store/useKeepStore';
import {postRcdRefreshV2, TagSort} from '../api/song-api';
import {addKeep, removeKeep} from '../utils/keepActions';

type UseSongProps = {
  initTag: string;
};

const useSong = ({initTag}: UseSongProps) => {
  const [refreshing, setRefreshing] = useState(false);
  const [songLst, setSongLst] = useState<Song[]>(); //songlist를 렌더링하기 위함
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [sort, setSortState] = useState<TagSort>('recommend');
  const sortRef = useRef<TagSort>('recommend'); // 정렬을 바꾼 뒤 도착한 예전 정렬 응답은 버린다
  // const setKeepList = useKeepListStore(state => state.setKeepList);

  // const {data: tempAiSongs} = useQuery({
  //   queryKey: [`tag_${initTag}`],
  //   queryFn: () => postRcdRefreshV2(1, initTag),
  //   staleTime: 0,
  //   select: data => data.data,
  // });

  // useEffect(() => {
  //   if (tempAiSongs) {
  //     setSongLst(tempAiSongs.songs);
  //     console.log('tempAiSongs:', tempAiSongs);
  //     setPage(tempAiSongs.nextPage);
  //   }
  // }, [tempAiSongs]);

  //초기 노래 리스트 세팅하는 함수
  const setInitSongs = async (next: TagSort = sortRef.current) => {
    const initSongs = await postRcdRefreshV2(1, initTag, next);
    if (sortRef.current !== next) {
      return;
    }
    setSongLst(initSongs.data.songs ?? []);
    setPage(initSongs.data.nextPage);
  };

  const setSort = (next: TagSort) => {
    if (next === sortRef.current) {
      return;
    }
    sortRef.current = next;
    setSortState(next);
    setSongLst(undefined); // 1쪽부터 다시
    setPage(1);
    setInitSongs(next).catch(error =>
      console.error('Error fetching songs:', error),
    );
  };

  //위로 당겨서 새로고침시 실행되는 함수
  const onRefresh = async () => {
    setRefreshing(true);
    await handleOnRefreshSongs();
    logRefresh('recommendation_up_songs');
    setRefreshing(false);
  };

  //위로 당길 시 노래 리스트 새로고침하는 함수
  const handleOnRefreshSongs = async () => {
    try {
      if (songLst && songLst.length >= 20 && songLst.length < 500) {
        // 새로운 API 호출을 비동기로 실행 (await 하지 않음)
        // console.log('on refresh!!!!!!!!!!!!!!!!!!!');
        const requested = sortRef.current;
        const songData = await postRcdRefreshV2(1, initTag, requested);
        if (sortRef.current !== requested) {
          return;
        }
        setSongLst(songData.data.songs);
        setPage(songData.data.nextPage);
        // setRefreshSongs(initTag, songData.data);
      }
    } catch (error) {
      console.error('Error fetching songs:', error);
    }
  };

  //밑으로 스크롤 시 데이터 추가로 불러오는 함수
  const handleRefreshSongs = async () => {
    if (isLoading) {
      return;
    }
    try {
      setIsLoading(true);
      //20개 이상일 경우에만 api 호출
      if (songLst && songLst.length >= 20 && songLst.length < 500) {
        // 새로운 API 호출을 비동기로 실행 (await 하지 않음)
        logRefresh('recommendation_down_songs');
        const requested = sortRef.current;
        postRcdRefreshV2(page, initTag, requested)
          .then(response => {
            if (sortRef.current !== requested) {
              setIsLoading(false);
              return;
            }
            const songData = response.data;
            // const newSongLst = updateRefreshSongs(initTag, songData);
            setSongLst(prev => [...(prev || []), ...songData.songs]);
            setPage(songData.nextPage);
            setIsLoading(false);
          })
          .catch(error => {
            console.error('Error refreshing data:', error);
            setIsLoading(false);
          });
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error fetching songs:', error);
      setIsLoading(false);
    }
  };

  const _onKeepAddPress = async (songId: number) => {
    amplitude.track('recommendation_keep_button_click');
    logButtonClick('recommendation_keep_button_click');
    // const tempKeepList = await postKeep([songId]);
    // setKeepList(tempKeepList.data);
    addKeep(songId)
      .then(result => {
        if (result !== null) {
          Toast.show({
            type: 'selectedToast',
            text1: '보관함에 추가되었습니다.',
            position: 'bottom', // 토스트 메시지가 화면 아래에 뜨도록 설정
            visibilityTime: 2000, // 토스트가 표시될 시간 (밀리초 단위, 2초로 설정)
          });
        }
      })
      .catch(error => {
        console.error('Error updating keep list:', error);
      });
  };

  const _onKeepRemovePress = async (songId: number) => {
    // await deleteKeep([songId]);
    // const tempKeepList = await deleteKeep([songId]);
    // setKeepList(tempKeepList.data);
    removeKeep(songId)
      .then(result => {
        if (result !== null) {
          Toast.show({
            type: 'selectedToast',
            text1: '보관함에서 삭제되었습니다.',
            position: 'bottom', // 토스트 메시지가 화면 아래에 뜨도록 설정
            visibilityTime: 2000, // 토스트가 표시될 시간 (밀리초 단위, 2초로 설정)
          });
        }
      })
      .catch(error => {
        console.error('Error updating keep list:', error);
      });
  };

  return {
    isLoading,
    songLst,
    setSongLst,
    handleRefreshSongs,
    // handleOnPressSong,
    refreshing,
    onRefresh,
    setInitSongs,
    sort,
    setSort,
    _onKeepAddPress,
    _onKeepRemovePress,
  };
};

export default useSong;

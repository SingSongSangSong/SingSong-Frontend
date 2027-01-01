import React, {useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import tw from 'twrnc';
import {Relatedlist} from '../../list/Relatedlist';
import {Song} from '../../../types';
import {logButtonClick, logRefresh} from '../../../utils';
import * as amplitude from '@amplitude/analytics-react-native';
import Toast from 'react-native-toast-message';
import {SectionHeader} from '../SectionHeader';
import {getSongsRelated} from '../../../api/song-api';
import {addKeep, removeKeep} from '../../../utils/keepActions';
import {t} from '../../../i18n';

type SongRelatedProps = {
  songId: number;
  onSongPress: (
    songId: number,
    songNumber: number,
    songName: string,
    singerName: string,
    album: string,
    melonLink: string,
    isMr: boolean,
    isLive: boolean,
    lyricsVideoId: string,
  ) => void;
};
const SongRelated = ({songId, onSongPress}: SongRelatedProps) => {
  // console.log('songRelated');
  const [songRelated, setSongRelated] = useState<Song[]>();
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);
  // 로딩 표시가 목록 높이를 바꿔 onEndReached가 다시 불린다. 빈 쪽이나 실패 뒤에 멈추지 않으면 끝없이 요청한다.
  const ended = useRef(false);
  const size = 10;
  // const setKeepList = useKeepListStore(state => state.setKeepList);

  const setInitSongReview = () => {
    getSongsRelated(String(songId), page, size).then(tempSongRelated => {
      setSongRelated(tempSongRelated.data.songs);
      setPage(tempSongRelated.data.nextPage);
    });
  };

  useEffect(() => {
    setInitSongReview();
  }, []);

  const handleRefreshRelatedSongs = async () => {
    if (isLoading || ended.current) {
      return;
    }
    try {
      setIsLoading(true);
      //20개 이상일 경우에만 api 호출
      if (songRelated) {
        // 새로운 API 호출을 비동기로 실행 (await 하지 않음)
        logRefresh('song_related_songs');
        getSongsRelated(String(songId), page, size)
          .then(response => {
            const newSongRelated = response.data.songs;
            ended.current = newSongRelated.length === 0;
            setPage(response.data.nextPage);
            setSongRelated(prev => [...(prev || []), ...newSongRelated]); //새로운 노래 리스트로 업데이트
            setIsLoading(false);
          })
          .catch(error => {
            console.error('Error refreshing data:', error);
            ended.current = true;
            setIsLoading(false);
          });
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error fetching new related songs:', error);
      setIsLoading(false);
    }
  };

  const handleOnKeepAddPress = async (songId: number) => {
    amplitude.track('related_song_keep_button_click');
    logButtonClick('related_song_keep_button_click');
    // const tempKeepList = await postKeep([songId]);
    // setKeepList(tempKeepList.data);
    return addKeep(songId)
      .then(result => {
        if (result !== null) {
          Toast.show({
            type: 'selectedToast',
            text1: t('보관함에 추가되었습니다.'),
            position: 'bottom', // 토스트 메시지가 화면 아래에 뜨도록 설정
            visibilityTime: 2000, // 토스트가 표시될 시간 (밀리초 단위, 2초로 설정)
          });
        }
        return result;
      })
      .catch(error => {
        console.error('Error updating keep list:', error);
        return null;
      });
  };

  const handleOnKeepRemovePress = async (songId: number) => {
    // await deleteKeep([songId]);
    // const tempKeepList = await deleteKeep([songId]);
    // setKeepList(tempKeepList.data);
    return removeKeep(songId)
      .then(result => {
        if (result !== null) {
          Toast.show({
            type: 'selectedToast',
            text1: t('보관함에서 삭제되었습니다.'),
            position: 'bottom', // 토스트 메시지가 화면 아래에 뜨도록 설정
            visibilityTime: 2000, // 토스트가 표시될 시간 (밀리초 단위, 2초로 설정)
          });
        }
        return result;
      })
      .catch(error => {
        console.error('Error updating keep list:', error);
        return null;
      });
  };

  return (
    <View style={tw`mt-7 mb-4`}>
      {songRelated && songRelated.length > 0 && (
        <>
          <View style={tw`mt-4`}>
            <SectionHeader title={t('다른 노래는 어떻송')} />
          </View>
          <View style={tw`h-full w-full`}>
            {/* {songDetailHandler.songRelated && ( */}
            <Relatedlist
              isLoading={isLoading}
              relatedlistData={songRelated}
              isShowKeepIcon={true}
              onSongPress={onSongPress}
              handleRefreshRelatedSongs={handleRefreshRelatedSongs}
              onKeepAddPress={handleOnKeepAddPress}
              onKeepRemovePress={handleOnKeepRemovePress}
            />
          </View>
        </>
      )}
    </View>
  );
};

export {SongRelated};

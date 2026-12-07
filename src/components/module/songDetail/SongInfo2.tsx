import React, {useEffect, useState} from 'react';
import {
  AppState,
  Dimensions,
  Image,
  Linking,
  TouchableOpacity,
  View,
} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../../constants';
import {CommonTag} from '../../tag/CommonTag';
import CustomText from '../../text/CustomText';
import {CustomModal} from '../..';
import WhiteLogoIcon from '../../../assets/svg/whiteLogo.svg';
import {SongInfo} from '../../../types';
import useCommentStore from '../../../store/useCommentStore';
import useKeepV2Store from '../../../store/useKeepV2Store';
import {logButtonClick, logTrack, showToast} from '../../../utils';
import YoutubePlayer from 'react-native-youtube-iframe';
import {deleteKeep, getKeepV2, postKeep} from '../../../api/keep-api';
import {getSongs} from '../../../api/song-api';

type SongInfo2Props = {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string;
  melonLink: string;
  isMr: boolean;
  isLive?: boolean;
  lyricsVideoId: string;
  handleOnPressComment: (songNumber: number, songId: number) => void;
};
const SongInfo2 = ({
  songId,
  songNumber,
  songName,
  singerName,
  album,
  melonLink,
  isMr,
  isLive = false,
  lyricsVideoId,
  handleOnPressComment,
}: SongInfo2Props) => {
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [descOpen, setDescOpen] = useState<boolean>(false);
  const [songInfo, setSongInfo] = useState<SongInfo>();
  // const setKeepList = useKeepListStore(state => state.setKeepList);
  const [loading, setLoading] = useState<boolean>(true); // 로딩 상태 추가
  const commentCount = useCommentStore(state => state.commentCount);
  const setCommentCount = useCommentStore(state => state.setCommentCount);
  const setKeepList = useKeepV2Store(state => state.setKeepList);
  const setLastCursor = useKeepV2Store(state => state.setLastCursor);
  const setIsEnded = useKeepV2Store(state => state.setIsEnded);
  const selectedFilter = useKeepV2Store(state => state.selectedFilter);
  const deviceWidth = Dimensions.get('window').width;
  const youtubeAspectRatio = 9 / 16; // 16:9 aspect ratio
  const videoHeight = deviceWidth * youtubeAspectRatio; // height based on aspect ratio
  const [playing, setPlaying] = useState<boolean>(false);
  const [appState, setAppState] = useState(AppState.currentState);
  const [currentYoutubeVideoId, setCurrentYoutubeVideoId] =
    useState<string>(lyricsVideoId);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        setPlaying(false);
      } else if (nextAppState === 'active') {
        setPlaying(false);
      }
      setAppState(nextAppState);
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );

    return () => {
      subscription.remove();
    };
  }, []);

  const setInitSongAdditionInfo = async (songId: number) => {
    // console.log('setInitSongAdditionInfo');
    try {
      const tempSongInfo = await getSongs(String(songId));
      setSongInfo(tempSongInfo.data);
      if (tempSongInfo.data.lyricsVideoId !== '' && lyricsVideoId == '') {
        setCurrentYoutubeVideoId(tempSongInfo.data.lyricsVideoId!);
      }

      // const hasLyricsLink = tempSongInfo.data.lyricsVideoId !== '';
      // const hasTJLink = tempSongInfo.data.tjVideoId !== '';

      // if (hasLyricsLink && hasTJLink) {
      //   setCurrentYoutubeVideoName('가사'); // 기본적으로 가사로 설정
      //   setCurrentYoutubeVideoId(tempSongInfo.data.lyricsVideoId);
      //   setIsToggleEnabled(true); // 둘 다 있을 경우 토글 활성화
      // } else if (hasLyricsLink) {
      //   setCurrentYoutubeVideoName('가사');
      //   setIsToggleEnabled(false); // 하나만 있을 경우 토글 비활성화
      // } else if (hasTJLink) {
      //   setCurrentYoutubeVideoName('TJ');
      //   setIsToggleEnabled(false); // 하나만 있을 경우 토글 비활성화
      // } else {
      //   setCurrentYoutubeVideoName('album');
      //   setIsToggleEnabled(false); // 둘 다 없을 경우 토글 비활성화
      // }

      setCommentCount(tempSongInfo.data.commentCount);
    } catch (error) {
      console.error('Error fetching song addition info:', error);
    } finally {
      setLoading(false); // 로딩 완료 후 로딩 상태 업데이트
    }
  };

  const handleOnPressKeep = () => {
    logTrack('song_keep_button_click');
    logButtonClick('song_keep_button_click');

    if (songInfo && songInfo.isKeep) {
      setSongInfo({
        ...songInfo!,
        isKeep: false,
        keepCount: songInfo!.keepCount - 1,
      });
      // deleteKeep([songId]).then(tempData => {
      //   setKeepList(tempData.data);
      // });
      deleteKeep([songId])
        .then(() => getKeepV2(selectedFilter, -1, 20)) // deleteKeep 후 getKeep 호출
        .then(tempData => {
          setKeepList(tempData.data.songs); // getKeep 결과로 상태 업데이트
          setLastCursor(tempData.data.lastCursor);
          setIsEnded(false);
        })
        .catch(error => {
          console.error('Error updating keep list:', error);
        });
      showToast('보관함에서 삭제되었습니다.');
    } else if (songInfo && !songInfo.isKeep) {
      setSongInfo({
        ...songInfo!,
        isKeep: true,
        keepCount: songInfo!.keepCount + 1,
      });

      postKeep([songId])
        .then(() => getKeepV2(selectedFilter, -1, 20)) // postKeep 후 getKeep 호출
        .then(tempData => {
          setKeepList(tempData.data.songs); // getKeep 결과로 상태 업데이트
          setLastCursor(tempData.data.lastCursor);
          setIsEnded(false);
        })
        .catch(error => {
          console.error('Error updating keep list:', error);
        });
      showToast('보관함에 추가되었습니다.');
    }
  };

  useEffect(() => {
    setInitSongAdditionInfo(songId);
  }, []);

  const _handleOnPressComment = () => {
    if (songNumber == 0) {
      if (songInfo && songInfo.songNumber) {
        handleOnPressComment(songInfo.songNumber, songId);
      } else {
        showToast('잠시 후 다시 시도해주세요.');
      }
    } else {
      handleOnPressComment(songNumber, songId);
    }
  };

  // const handleOnToggleSwitch = () => {
  //   if (isToggleEnabled) {
  //     // 토글이 활성화된 경우에만 작동
  //     setCurrentYoutubeVideoId(prev => (prev === '가사' ? 'TJ' : '가사'));
  //   } else {
  //     showToast(`현재 곡은 ${currentYoutubeVideoId} 유튜브만 제공합니다.`);
  //   }
  // };
  const isKept = !!songInfo?.isKeep;
  const octave = songInfo ? songInfo.octave || '없음' : '없음';

  return (
    <View>
      <View style={tw`justify-center items-center overflow-hidden`}>
        <View
          style={{height: songInfo?.lyricsVideoId?.length ? videoHeight : 170}}>
          {songInfo && (
            <>
              {songInfo.lyricsVideoId!.length > 0 ? (
                <YoutubePlayer
                  width={deviceWidth}
                  height={videoHeight}
                  play={playing}
                  videoId={currentYoutubeVideoId}
                  onChangeState={() => {}}
                />
              ) : album != '' ? (
                <TouchableOpacity
                  onPress={() => {
                    setIsModalVisible(true);
                  }}
                  style={tw`mt-5 rounded-[14px] justify-center items-center`}
                  activeOpacity={1.0}>
                  <Image
                    source={{uri: album}}
                    style={tw`w-[150px] h-[150px] rounded-[14px]`}
                    resizeMode="cover" // 이미지가 크기에 맞게 잘리도록 조정
                  />
                </TouchableOpacity>
              ) : (
                <View
                  style={tw`mt-5 w-[150px] h-[150px] bg-[${designatedColor.FIXED_BLACK}] rounded-[14px] justify-center items-center`}>
                  <WhiteLogoIcon width={108} height={76} />
                </View>
              )}
            </>
          )}
        </View>
      </View>
      <View style={tw`px-4 pt-3`}>
        <View style={tw`flex-row items-center`}>
          {isMr && <CommonTag name="MR" color={designatedColor.PURPLE} />}
          {isLive && (
            <CommonTag name="LIVE" color={designatedColor.TEXT_MUTED} />
          )}
          <CustomText
            style={tw`flex-1 text-[${designatedColor.TEXT}] text-[20px] font-bold`}
            numberOfLines={1}
            ellipsizeMode="tail">
            {songName}
          </CustomText>
        </View>

        <View style={tw`flex-row items-center mt-1`}>
          {songInfo && (
            <View
              style={tw`rounded-[10px] px-2 py-0.5 mr-2 bg-[${designatedColor.ACCENT_SOFT}]`}>
              <CustomText
                style={tw`text-[${designatedColor.ACCENT}] text-[11px] font-bold`}>
                {songInfo.songNumber}
              </CustomText>
            </View>
          )}
          <CustomText
            style={tw`flex-shrink text-[${designatedColor.TEXT_MUTED}] text-[13px]`}
            numberOfLines={1}
            ellipsizeMode="tail">
            {singerName}
          </CustomText>
        </View>

        <View style={tw`flex-row items-center mt-2`}>
          <CustomText
            style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
            ★ 보관 {songInfo ? songInfo.keepCount : 0} ·{' '}
          </CustomText>
          <TouchableOpacity onPress={_handleOnPressComment} activeOpacity={0.8}>
            <CustomText
              style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
              댓글 {commentCount}
            </CustomText>
          </TouchableOpacity>
          <CustomText
            style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
            {' '}
            · 최고 음역대 {octave}
          </CustomText>
        </View>

        <View style={tw`flex-row mt-4`}>
          <TouchableOpacity
            onPress={handleOnPressKeep}
            activeOpacity={0.8}
            style={tw`flex-1 mr-2 py-2.5 rounded-[12px] items-center bg-[${
              isKept ? designatedColor.SURFACE : designatedColor.ACCENT
            }]`}>
            <CustomText
              style={tw`text-[13px] font-bold text-[${
                isKept ? designatedColor.TEXT : designatedColor.ON_ACCENT
              }]`}>
              {isKept ? '보관함에서 빼기' : '보관함에 담기'}
            </CustomText>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            style={tw`flex-1 py-2.5 rounded-[12px] items-center bg-[${designatedColor.SURFACE}]`}
            onPress={() => {
              logTrack('song_youtube_button_click');
              if (songInfo && songInfo.album && songInfo.melonLink) {
                Linking.openURL(songInfo.melonLink);
              } else {
                showToast('곧 업데이트 될 예정입니다.');
              }
            }}>
            <CustomText style={tw`text-[13px] text-[${designatedColor.TEXT}]`}>
              멜론에서 듣기
            </CustomText>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          activeOpacity={0.8}
          style={tw`items-center py-3`}
          onPress={() => {
            logTrack('song_tj_button_click');
            if (songInfo && songInfo.tjYoutubeLink) {
              Linking.openURL(songInfo.tjYoutubeLink);
            } else {
              showToast('곧 업데이트 될 예정입니다.');
            }
          }}>
          <CustomText
            style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
            TJ 노래방 영상
          </CustomText>
        </TouchableOpacity>
        {!!songInfo?.description && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setDescOpen(open => !open)}
            style={tw`mb-3 px-3 py-2.5 rounded-[12px] bg-[${designatedColor.SURFACE}]`}>
            <CustomText
              style={tw`text-[13px] font-bold text-[${designatedColor.TEXT}]`}>
              곡 소개 {descOpen ? '▲' : '▼'}
            </CustomText>
            {descOpen && (
              <CustomText
                style={tw`mt-1.5 text-[13px] leading-5 text-[${designatedColor.TEXT_MUTED}]`}>
                {songInfo.description}
              </CustomText>
            )}
          </TouchableOpacity>
        )}
      </View>
      {album && album != '' && melonLink && (
        <CustomModal
          visible={isModalVisible}
          onClose={() => {
            setIsModalVisible(false);
          }}
          message="해당 노래에 대한 가사를 볼 수 있는 외부 링크로 이동하게 됩니다. 이동하시겠습니까?"
          onConfirm={() => {
            Linking.openURL(melonLink);
          }}
          onCancel={() => {
            setIsModalVisible(false);
          }}
          confirmText="확인"
          cancelText="취소"
        />
      )}
    </View>
  );
};

export {SongInfo2};

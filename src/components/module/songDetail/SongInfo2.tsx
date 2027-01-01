import React, {useEffect, useState} from 'react';
import {
  Alert,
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
import {logButtonClick, logTrack, showToast} from '../../../utils';
import YoutubePlayer from 'react-native-youtube-iframe';
import {addKeep, removeKeep} from '../../../utils/keepActions';
import {getSongs} from '../../../api/song-api';
import {SongNumberPill} from '../../item/SongNumberPill';
import {MyKeyButton} from '../MyKeyButton';
import useSing from '../../../hooks/useSing';
import useUnknown from '../../../hooks/useUnknown';
import {videoPlan, youtubeSearchUrl, VideoKind} from '../../../utils/video';
import {getLang, t} from '../../../i18n';
import {tServer} from '../../../i18n/server';
import useSongName from '../../../hooks/useSongName';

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
  const deviceWidth = Dimensions.get('window').width;
  const youtubeAspectRatio = 9 / 16; // 16:9 aspect ratio
  const videoHeight = deviceWidth * youtubeAspectRatio; // height based on aspect ratio
  const [playing, setPlaying] = useState<boolean>(false);
  const [appState, setAppState] = useState(AppState.currentState);
  const [picked, setPicked] = useState<VideoKind>();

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

    if (!songInfo) {
      return;
    }
    const prev = songInfo;
    const delta = prev.isKeep ? -1 : 1;
    setSongInfo({
      ...prev,
      isKeep: !prev.isKeep,
      keepCount: prev.keepCount + delta,
    });
    (prev.isKeep ? removeKeep(songId) : addKeep(songId))
      .then(kept => {
        if (kept === null) {
          setSongInfo(prev); // 시트 취소: 낙관적 변경을 되돌림
          return;
        }
        // 보관함이 여럿이면 결과(어디든 남았는지)로 맞춘다
        setSongInfo({
          ...prev,
          isKeep: kept,
          keepCount: prev.keepCount + (kept === prev.isKeep ? 0 : delta),
        });
        showToast(
          prev.isKeep
            ? t('보관함에서 삭제되었습니다.')
            : t('보관함에 추가되었습니다.'),
        );
      })
      .catch(error => {
        console.error('Error updating keep list:', error);
        setSongInfo(prev);
      });
  };

  useEffect(() => {
    setInitSongAdditionInfo(songId);
  }, []);

  const _handleOnPressComment = () => {
    if (songNumber == 0) {
      if (songInfo && songInfo.songNumber) {
        handleOnPressComment(songInfo.songNumber, songId);
      } else {
        showToast(t('잠시 후 다시 시도해주세요.'));
      }
    } else {
      handleOnPressComment(songNumber, songId);
    }
  };

  const lyricsId = songInfo?.lyricsVideoId || lyricsVideoId;
  const plan = videoPlan(lyricsId, songInfo?.tjVideoId);
  const kind = picked ?? plan.initial;
  const videoId = kind === 'tj' ? songInfo?.tjVideoId : lyricsId;
  const openYoutubeSearch = () =>
    Linking.openURL(youtubeSearchUrl(songName, singerName)).catch(() =>
      Alert.alert(t('유튜브를 열 수 없어요')),
    );
  const isKept = !!songInfo?.isKeep;
  const {title, sub, lines} = useSongName(songId, songName, singerName);
  const {sung, toggle: toggleSung} = useSing(songId, !!songInfo?.isSungToday);
  const {unknown, toggle: toggleUnknown} = useUnknown(
    songId,
    !!songInfo?.isUnknown,
  );
  const octave = songInfo ? tServer(songInfo.octave || '') || t('없음') : t('없음');

  return (
    <View>
      <View style={tw`justify-center items-center overflow-hidden`}>
        <View
          style={{height: plan.initial ? videoHeight : 170}}>
          {songInfo && (
            <>
              {plan.initial ? (
                <YoutubePlayer
                  width={deviceWidth}
                  height={videoHeight}
                  play={playing}
                  videoId={videoId}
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
            {title}
          </CustomText>
        </View>

        <View style={tw`flex-row items-center mt-1`}>
          {songInfo && (
            <View style={tw`mr-2`}>
              <SongNumberPill
                song={{
                  songId,
                  songNumber: songInfo.songNumber,
                  songName,
                  singerName,
                }}
                from="song"
              />
            </View>
          )}
          <CustomText
            style={tw`flex-shrink text-[${designatedColor.TEXT_MUTED}] text-[13px]`}
            numberOfLines={lines}
            ellipsizeMode="tail">
            {sub}
          </CustomText>
          {songInfo && (
            <View style={tw`ml-auto pl-2`}>
              <MyKeyButton
                songId={songId}
                songName={title}
                myKey={songInfo.myKey ?? null}
              />
            </View>
          )}
        </View>

        <View style={tw`flex-row items-center mt-2`}>
          <CustomText
            style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
            {t('★ 보관 {n}', {n: songInfo ? songInfo.keepCount : 0})} ·{' '}
          </CustomText>
          <TouchableOpacity onPress={_handleOnPressComment} activeOpacity={0.8}>
            <CustomText
              style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
              {t('댓글 {n}', {n: commentCount})}
            </CustomText>
          </TouchableOpacity>
          <CustomText
            style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
            {' '}
            · {t('최고 음역대 {octave}', {octave})}
          </CustomText>
        </View>

        {songInfo && (plan.canSwitch || !plan.initial) && (
          <TouchableOpacity
            onPress={() =>
              plan.canSwitch
                ? setPicked(kind === 'tj' ? 'lyrics' : 'tj')
                : openYoutubeSearch()
            }
            accessibilityRole="button"
            accessibilityLabel={
              plan.canSwitch
                ? kind === 'tj'
                  ? t('가사 영상')
                  : t('노래방 영상')
                : t('유튜브에서 찾기')
            }
            activeOpacity={0.8}
            style={tw`mt-3 py-2.5 rounded-[12px] items-center bg-[${designatedColor.SURFACE}]`}>
            <CustomText
              style={tw`text-[13px] font-bold text-[${designatedColor.TEXT}]`}>
              {plan.canSwitch
                ? kind === 'tj'
                  ? t('가사 영상')
                  : t('노래방 영상')
                : t('유튜브에서 찾기')}
            </CustomText>
          </TouchableOpacity>
        )}
        <View style={tw`flex-row mt-4`}>
          <TouchableOpacity
            onPress={handleOnPressKeep}
            activeOpacity={0.8}
            style={tw`flex-1 py-2.5 rounded-[12px] items-center bg-[${
              isKept ? designatedColor.SURFACE : designatedColor.ACCENT
            }]`}>
            <CustomText
              style={tw`text-[13px] font-bold text-[${
                isKept ? designatedColor.TEXT : designatedColor.ON_ACCENT
              }]`}>
              {isKept ? t('보관함에서 빼기') : t('보관함에 담기')}
            </CustomText>
          </TouchableOpacity>
        </View>
        <View testID="sing-unknown-row" style={tw`flex-row mt-2 mb-3`}>
          <TouchableOpacity
            onPress={toggleSung}
            accessibilityRole="button"
            accessibilityLabel={t('불렀어요')}
            activeOpacity={0.8}
            style={tw`flex-1 py-2.5 rounded-[12px] items-center bg-[${
              sung ? designatedColor.ACCENT : designatedColor.SURFACE
            }]`}>
            <CustomText
              style={tw`text-[13px] font-bold text-[${
                sung ? designatedColor.ON_ACCENT : designatedColor.TEXT
              }]`}>
              {sung ? t('불렀어요 ✓') : t('불렀어요')}
            </CustomText>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={toggleUnknown}
            accessibilityRole="button"
            accessibilityLabel={
              unknown ? t('알아요로 바꾸기') : t('몰라요로 표시')
            }
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
            activeOpacity={0.8}
            style={tw`flex-1 ml-2 py-2.5 rounded-[12px] items-center bg-[${designatedColor.SURFACE}]`}>
            <CustomText
              style={tw`text-[13px] font-bold text-[${designatedColor.TEXT_MUTED}]`}>
              {unknown ? t('알아요') : t('몰라요')}
            </CustomText>
          </TouchableOpacity>
        </View>
        {/* 곡 소개는 한국어로만 있다 */}
        {!!songInfo?.description && getLang() === 'ko' && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setDescOpen(open => !open)}
            style={tw`mb-3 px-3 py-2.5 rounded-[12px] bg-[${designatedColor.SURFACE}]`}>
            <CustomText
              style={tw`text-[13px] font-bold text-[${designatedColor.TEXT}]`}>
              {t('곡 소개')} {descOpen ? '▲' : '▼'}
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
          message={t(
            '해당 노래에 대한 가사를 볼 수 있는 외부 링크로 이동하게 됩니다. 이동하시겠습니까?',
          )}
          onConfirm={() => {
            Linking.openURL(melonLink);
          }}
          onCancel={() => {
            setIsModalVisible(false);
          }}
          confirmText={t('확인')}
          cancelText={t('취소')}
        />
      )}
    </View>
  );
};

export {SongInfo2};

import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import {captureRef} from 'react-native-view-shot';
import Share from 'react-native-share';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {ExploreSongRow} from '../../components/item/ExploreSongRow';
import {GROUP_COLOR, MbtiFigure} from '../../components/module/MbtiFigure';
import {
  designatedColor,
  mainTabNavigations,
  playgroundStackNavigations,
  searchStackNavigations,
} from '../../constants';
import {getSimilarSongs} from '../../api/song-api';
import usePreference from '../../hooks/usePreference';
import useMbtiStore, {savedCode} from '../../store/useMbtiStore';
import {ExploreSong, PlaygroundStackParamList} from '../../types';
import {
  AXIS_LABEL,
  LETTERS,
  TYPE_LINE,
  TYPE_NAME,
  groupOf,
  matchOf,
  prefOf,
} from '../../utils/mbti';
import {logTrack} from '../../utils/amplitude';
import {showToast} from '../../utils/toast';
import {t} from '../../i18n';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_MBTI_RESULT
>;

function MbtiResultScreen({navigation}: Props) {
  const code = useMbtiStore(savedCode);
  const percents = useMbtiStore(s => s.percents);
  const seeds = useMbtiStore(s => s.seeds);
  const {save} = usePreference();
  const cardRef = useRef<React.ElementRef<typeof View>>(null);
  const saving = useRef(false); // state updates too late to stop a double tap
  const [applied, setApplied] = useState(false);
  const [hidden, setHidden] = useState<number[]>([]);
  const songs = useQuery({
    queryKey: ['mbtiSongs', seeds],
    queryFn: () => getSimilarSongs(seeds, true),
    enabled: !!code,
    retry: false, // 실패는 바로 알리고 "다시"로 부른다
  });

  useEffect(() => {
    if (!code) {
      navigation.replace(playgroundStackNavigations.PLAYGROUND_MBTI);
    }
  }, [code, navigation]);
  if (!code) {
    return null;
  }

  const match = matchOf(code);
  const color = GROUP_COLOR[groupOf(code)];

  const share = async () => {
    logTrack('mbti_share', {code});
    try {
      const url = await captureRef(cardRef, {format: 'png', quality: 1});
      await Share.open({url});
    } catch (e: any) {
      // 사용자가 공유 시트를 닫은 경우는 오류가 아니다.
      if (!/did not share|cancel/i.test(String(e?.message))) {
        Alert.alert(t('공유하지 못했어요'));
      }
    }
  };

  const apply = async () => {
    if (saving.current || applied) {
      return;
    }
    saving.current = true;
    if (await save(prefOf(code))) {
      logTrack('mbti_apply_pref');
      setApplied(true);
    } else {
      showToast(t('잠시 후 다시 시도해 주세요'));
    }
    saving.current = false;
  };

  const retry = () => {
    logTrack('mbti_retry');
    navigation.replace(playgroundStackNavigations.PLAYGROUND_MBTI);
  };

  // 플레이그라운드 스택에는 곡 화면이 없어 탐색 탭의 곡 화면을 연다
  const openSong = (s: ExploreSong) => {
    logTrack('mbti_song_click');
    navigation.getParent<any>()?.navigate(mainTabNavigations.SEARCH, {
      screen: searchStackNavigations.SEARCH_SONG_DETAIL,
      initial: false,
      params: {
        songId: s.songId,
        songNumber: s.songNumber,
        songName: s.songName,
        singerName: s.singerName,
        album: s.album || '',
        melonLink: s.melonLink || '',
        isMr: s.isMr,
        isLive: s.isLive || false,
        lyricsVideoId: s.lyricsVideoId || '',
      },
    });
  };

  const button = (
    label: string,
    onPress: () => void,
    primary?: boolean,
    disabled?: boolean,
  ) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{disabled: !!disabled}}
      disabled={disabled}
      onPress={onPress}
      activeOpacity={0.8}
      style={tw`min-h-[48px] items-center justify-center rounded-[14px] px-4 mt-3 bg-[${
        primary ? color : designatedColor.SURFACE
      }]`}>
      {/* 그룹 색 위 흰 글씨는 대비가 모자라 모드와 무관하게 검정 */}
      <CustomText
        style={tw`font-bold text-[${
          primary ? designatedColor.FIXED_BLACK : designatedColor.TEXT
        }]`}>
        {label}
      </CustomText>
    </TouchableOpacity>
  );
  const heading = (text: string) => (
    <CustomText
      style={tw`text-[${designatedColor.TEXT}] text-[18px] font-bold mt-8 mb-2`}>
      {text}
    </CustomText>
  );

  let list: React.ReactNode = (
    <ActivityIndicator style={tw`my-6`} color={designatedColor.ACCENT} />
  );
  if (songs.data?.length) {
    const visible = songs.data
      .filter(s => !hidden.includes(s.songId))
      .slice(0, 5);
    // 숨긴 행도 마운트해 둬야 몰라요가 실패해 되돌아올 때 알 수 있다(null을 그린다).
    const rendered = songs.data.filter(
      s => hidden.includes(s.songId) || visible.includes(s),
    );
    list = (
      <View style={tw`-mx-4`}>
        {rendered.map(s => (
          <ExploreSongRow
            key={s.songId}
            song={s}
            onPressSong={openSong}
            onHiddenChange={(id, isHidden) =>
              setHidden(h =>
                isHidden
                  ? h.includes(id)
                    ? h
                    : [...h, id]
                  : h.filter(x => x !== id),
              )
            }
          />
        ))}
      </View>
    );
  } else if (!songs.isFetching) {
    list = (
      <>
        <CustomText
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-center mt-3`}>
          {t('불러오지 못했어요')}
        </CustomText>
        {button(t('다시'), () => songs.refetch())}
      </>
    );
  }

  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}
      contentContainerStyle={tw`px-4 pt-4 pb-10`}>
      {/* 바깥 배경까지 찍어야 공유 이미지가 투명해지지 않는다 */}
      <View
        ref={cardRef}
        collapsable={false}
        style={tw`bg-[${designatedColor.BACKGROUND}]`}>
        <View
          style={[
            tw`items-center rounded-[24px] p-6`,
            {backgroundColor: `${color}33`},
          ]}>
          <MbtiFigure code={code} size={200} />
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[34px] font-bold tracking-[6px] mt-4`}>
            {code}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-center mt-1`}>
            {AXIS_LABEL.map((pair, i) =>
              t(pair[code[i] === LETTERS[i][0] ? 0 : 1]),
            ).join(' · ')}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold text-center mt-3`}>
            {t(TYPE_NAME[code])}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-center mt-2`}>
            {t(TYPE_LINE[code])}
          </CustomText>
          <View style={tw`flex-row items-center mt-5`}>
            <View
              style={tw`w-[54px] h-[54px] rounded-[10px] bg-[${designatedColor.FIXED_BLACK}] items-center justify-center`}>
              <WhiteLogoIcon width={34} height={34} />
            </View>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] font-bold ml-2`}>
              {t('싱송생송')}
            </CustomText>
          </View>
        </View>
      </View>

      {AXIS_LABEL.map((pair, i) => (
        <View
          key={i}
          style={tw`mt-4`}
          accessible
          accessibilityLabel={`${t(pair[0])} ${percents?.[i] ?? 50}%, ${t(
            pair[1],
          )}`}>
          <View style={tw`flex-row justify-between mb-1`}>
            {([0, 1] as const).map(side => {
              const won = code[i] === LETTERS[i][side];
              return (
                <CustomText
                  key={side}
                  style={tw`text-[${
                    won ? designatedColor.TEXT : designatedColor.TEXT_MUTED
                  }] ${won ? 'font-bold' : ''}`}>
                  {`${LETTERS[i][side]} ${t(pair[side])}`}
                </CustomText>
              );
            })}
          </View>
          <View
            style={tw`h-[8px] bg-[${designatedColor.LINE}] rounded-full overflow-hidden`}>
            <View
              style={[
                tw`h-full`,
                {width: `${percents?.[i] ?? 50}%`, backgroundColor: color},
              ]}
            />
          </View>
        </View>
      ))}

      {heading(t('잘 맞는 유형'))}
      <View style={tw`flex-row items-center`}>
        <MbtiFigure code={match} size={64} />
        <View style={tw`flex-1 ml-3`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[16px] font-bold`}>
            {match}
          </CustomText>
          <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
            {t(TYPE_NAME[match])}
          </CustomText>
        </View>
      </View>

      {heading(t('이런 노래 어때요'))}
      {list}

      <View style={tw`mt-5`}>
        {button(t('카드 공유'), share, true)}
        {button(
          applied ? t('반영했어요') : t('내 취향에 반영'),
          apply,
          false,
          applied,
        )}
        <CustomText
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] text-center mt-1`}>
          {t('음역·쉬운 곡·태그 취향이 이 결과로 바뀌어요')}
        </CustomText>
        {button(t('다시 하기'), retry)}
      </View>
    </ScrollView>
  );
}

export default MbtiResultScreen;

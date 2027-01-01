import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Image,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getPick} from '../../api/pick-api';
import {postUnknown} from '../../api/unknown-api';
import queryClient from '../../api/queryClient';
import useGuestLogin from '../../hooks/useGuestLogin';
import {postSing} from '../../api/explore-api';
import {addKeep} from '../../utils/keepActions';
import {nextPick} from '../../utils/pick';
import {
  PickGender,
  PickGenre,
  PickSong,
  PlaygroundStackParamList,
} from '../../types';
import {logButtonClick, showToast} from '../../utils';
import {SongName} from '../../hooks/useSongName';
import {msg, t} from '../../i18n';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_SONG_PICK
>;

const GENRES: [string, PickGenre][] = [
  [msg('전체'), 'all'],
  [msg('듀엣'), 'duet'],
  [msg('고음'), 'high'],
  [msg('발라드'), 'ballad'],
  [msg('댄스'), 'dance'],
  [msg('힙합'), 'hiphop'],
  ['R&B', 'rnb'],
  [msg('록/인디'), 'rock'],
  [msg('트로트'), 'trot'],
  [msg('팝'), 'pop'],
  ['J-POP', 'jpop'],
];
const GENDERS: [string, PickGender][] = [
  [msg('남자'), 'male'],
  [msg('여자'), 'female'],
  [msg('상관없음'), 'any'],
];
const SPIN_MS = 1200;
// 돔 안 캡슐 [left, top, 윗칸 색]
const CAPSULES: [number, number, string][] = [
  [30, 120, '#F0997B'],
  [70, 135, '#AFA9EC'],
  [112, 128, '#5DCAA5'],
  [150, 118, '#FAC775'],
  [48, 86, '#ED93B1'],
  [92, 92, '#85B7EB'],
  [134, 82, '#97C459'],
  [72, 52, '#F09595'],
  [114, 46, '#AFA9EC'],
  [20, 150, '#FAC775'],
  [160, 150, '#ED93B1'],
];
const TICK_MS = 100;

function SongPickScreen({route}: Props) {
  const [genre, setGenre] = useState<PickGenre>(route.params?.genre ?? 'all');
  const [gender, setGender] = useState<PickGender>('any');
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [current, setCurrent] = useState<PickSong | null>(null);
  const [shuffleTitle, setShuffleTitle] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const seen = useRef(new Set<number>());
  const busyRef = useRef(false);
  const condKey = useRef(0); // 조건이 바뀌면 +1, 언마운트면 -1로 진행 중 요청의 자동 뽑기를 막는다
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  const {isGuest, goLogin} = useGuestLogin('unknown');
  const {goLogin: goLoginToSing} = useGuestLogin('sing');
  const [sungIds, setSungIds] = useState<Set<number>>(new Set());
  const singing = useRef(false);

  const {data, isLoading, isError, refetch} = useQuery({
    queryKey: ['pick', genre, gender],
    queryFn: () => getPick(genre, gender),
    staleTime: 600000,
  });
  const pool = (data ?? []).filter(p => !removed.has(p.songId));
  const spinning = shuffleTitle !== null;
  const knob = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (spinning) {
      knob.setValue(0);
      Animated.timing(knob, {
        toValue: 1,
        duration: SPIN_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
  }, [spinning]);
  useEffect(() => {
    if (current) {
      pop.setValue(0.85);
      Animated.spring(pop, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }).start();
    }
  }, [current]);

  const stopTimers = () => {
    timers.current.forEach(timer => clearInterval(timer));
    timers.current = [];
  };

  useEffect(() => {
    return () => {
      condKey.current = -1;
      stopTimers();
    };
  }, []);

  // 조건이 바뀌면 새 풀로 처음부터
  useEffect(() => {
    stopTimers();
    setShuffleTitle(null);
    setCurrent(null);
    condKey.current += 1; // removed는 비우지 않는다: 몰라요한 곡은 칩을 오가도 다시 안 나온다
    seen.current = new Set();
  }, [genre, gender]);

  const spin = (list: PickSong[] = pool) => {
    if (spinning || busyRef.current || list.length === 0) {
      return;
    }
    logButtonClick('song_pick_spin');
    setShuffleTitle(list[0].songName);
    const tick = setInterval(
      () =>
        setShuffleTitle(list[Math.floor(Math.random() * list.length)].songName),
      TICK_MS,
    );
    const stop = setInterval(() => {
      stopTimers();
      const got = nextPick(list, seen.current, Math.random);
      if (got) {
        seen.current.add(got.songId);
      }
      setCurrent(got);
      setShuffleTitle(null);
    }, SPIN_MS);
    timers.current = [tick, stop];
  };

  const unknown = async () => {
    if (!current || busyRef.current) {
      return;
    }
    if (isGuest && !(await goLogin())) {
      return;
    }
    logButtonClick('song_pick_unknown');
    const id = current.songId;
    const key = condKey.current;
    busyRef.current = true;
    setBusy(true);
    try {
      await postUnknown(id);
      [
        'explore',
        'keepListRecommend',
        'unknownSongs',
        'pick',
        'singNow',
      ].forEach(k => queryClient.invalidateQueries({queryKey: [k]}));
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
      return;
    } finally {
      busyRef.current = false;
      if (condKey.current !== -1) {
        setBusy(false);
      }
    }
    if (condKey.current === -1) {
      return;
    }
    setRemoved(prev => new Set(prev).add(id));
    if (condKey.current === key) {
      spin(pool.filter(p => p.songId !== id));
    }
  };

  // 한 방향: 불렀다고 보내기만 한다(취소 없음). 실패하면 다시 누를 수 있다.
  const sing = async () => {
    if (!current || singing.current || sungIds.has(current.songId)) {
      return;
    }
    if (isGuest && !(await goLoginToSing())) {
      return;
    }
    logButtonClick('song_pick_sing');
    const id = current.songId;
    singing.current = true;
    try {
      await postSing(id);
      setSungIds(prev => new Set(prev).add(id));
      ['explore', 'sungSongs'].forEach(k =>
        queryClient.invalidateQueries({queryKey: [k]}),
      );
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
    } finally {
      singing.current = false;
    }
  };

  const keep = async () => {
    if (!current) {
      return;
    }
    logButtonClick('song_pick_keep');
    try {
      if (await addKeep(current.songId)) {
        showToast(t('보관함에 담았어요'));
      }
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
    }
  };

  const chip = <T extends string>(
    label: string,
    key: T,
    value: T,
    set: (v: T) => void,
  ) => {
    const on = key === value;
    return (
      <TouchableOpacity
        key={key}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{selected: on}}
        onPress={() => set(key)}
        hitSlop={{top: 6, bottom: 6, left: 4, right: 4}}
        style={tw`min-h-[44px] justify-center px-4 rounded-full mr-2 ${
          on
            ? `bg-[${designatedColor.ACCENT}]`
            : `bg-[${designatedColor.SURFACE}]`
        }`}>
        <CustomText
          style={tw`text-[${
            on ? designatedColor.ON_ACCENT : designatedColor.TEXT
          }]`}>
          {label}
        </CustomText>
      </TouchableOpacity>
    );
  };

  const button = (
    label: string,
    onPress: () => void,
    primary?: boolean,
    off?: boolean,
  ) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={spinning || busy || off}
      activeOpacity={0.8}
      style={tw`min-h-[48px] items-center justify-center rounded-[14px] px-4 mt-2 ${
        primary
          ? `bg-[${designatedColor.SECONDARY}]`
          : `bg-[${designatedColor.SURFACE}]`
      }`}>
      <CustomText
        style={tw`font-bold text-[${
          primary ? designatedColor.ON_ACCENT : designatedColor.TEXT
        }]`}>
        {label}
      </CustomText>
    </TouchableOpacity>
  );

  const turn = knob.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '1080deg'],
  });

  // 캡슐 머신: 유리 돔(캡슐) + 몸통(창 + 손잡이). 돌리는 동안 창에 곡 제목이 섞여 지나간다.
  const machine = (
    <View style={tw`items-center mt-6`}>
      <View
        style={tw`w-[220px] h-[200px] rounded-t-[110px] rounded-b-[24px] overflow-hidden bg-[${designatedColor.SURFACE}] border-4 border-[${designatedColor.ACCENT}]`}>
        {CAPSULES.map(([x, y, c], i) => (
          <View
            key={i}
            style={[
              tw`absolute w-[36px] h-[36px] rounded-full overflow-hidden`,
              {left: x, top: y, transform: [{rotate: `${i * 40}deg`}]},
            ]}>
            <View style={[tw`h-1/2`, {backgroundColor: c}]} />
            <View style={tw`h-1/2 bg-white`} />
          </View>
        ))}
      </View>
      <View
        style={tw`w-[250px] rounded-[24px] -mt-2 p-4 flex-row items-center bg-[${designatedColor.ACCENT}]`}>
        <View
          style={tw`flex-1 min-h-[56px] rounded-[14px] px-3 justify-center bg-[${designatedColor.BACKGROUND}]`}>
          <CustomText
            numberOfLines={1}
            style={tw`text-[${designatedColor.TEXT}] text-[15px] font-bold text-center`}>
            {spinning
              ? shuffleTitle
              : current
              ? t('{rank}위 당첨!', {rank: current.rank})
              : '?'}
          </CustomText>
        </View>
        <Animated.View
          style={[
            tw`ml-3 w-[52px] h-[52px] rounded-full items-center justify-center bg-[${designatedColor.ON_ACCENT}]`,
            {transform: [{rotate: turn}]},
          ]}>
          <View
            style={tw`w-[36px] h-[8px] rounded-full bg-[${designatedColor.ACCENT}]`}
          />
        </Animated.View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}>
      <ScrollView contentContainerStyle={tw`px-4 pb-10`}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] text-[24px] font-bold mt-2`}>
          {t('나온 곡은 무조건 부르기!')}
        </CustomText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={tw`mt-4`}>
          {GENRES.map(([l, k]) => chip(t(l), k, genre, setGenre))}
        </ScrollView>
        <View style={tw`flex-row mt-2`}>
          {GENDERS.map(([l, k]) => chip(t(l), k, gender, setGender))}
        </View>

        {isError ? (
          <View style={tw`items-center mt-10`}>
            <CustomText style={tw`text-[${designatedColor.TEXT}] mb-3`}>
              {t('곡을 불러오지 못했어요')}
            </CustomText>
            {button(t('다시 시도'), () => refetch())}
          </View>
        ) : isLoading ? null : pool.length === 0 ? (
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-center mt-10`}>
            {t('조건에 맞는 곡이 없어요')}
          </CustomText>
        ) : (
          <>
            {current && !spinning ? (
              <Animated.View
                style={[
                  tw`mt-6 rounded-[24px] p-5 items-center bg-[${designatedColor.SURFACE}]`,
                  {transform: [{scale: pop}]},
                ]}>
                {current.album ? (
                  <Image
                    source={{uri: current.album}}
                    style={tw`w-[160px] h-[160px] rounded-[20px]`}
                  />
                ) : (
                  <CustomText style={tw`text-[64px]`}>🎤</CustomText>
                )}
                <SongName song={current}>
                  {({title, sub}) => (
                    <>
                      <CustomText
                        style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold mt-4 text-center`}>
                        {title}
                      </CustomText>
                      <CustomText
                        style={tw`text-[${designatedColor.TEXT_MUTED}] text-[15px] mt-1 text-center`}>
                        {sub}
                      </CustomText>
                    </>
                  )}
                </SongName>
                <View
                  style={tw`mt-4 px-5 py-2 rounded-full flex-row items-baseline bg-[${designatedColor.ACCENT}]`}>
                  <CustomText
                    style={tw`text-[${designatedColor.ON_ACCENT}] text-[13px] mr-2`}>
                    TJ
                  </CustomText>
                  <CustomText
                    style={tw`text-[${designatedColor.ON_ACCENT}] text-[28px] font-bold`}>
                    {current.songNumber}
                  </CustomText>
                </View>
              </Animated.View>
            ) : (
              machine
            )}
            {current && !spinning ? (
              <>
                {button(t('다시 뽑기'), () => spin(), true)}
                <View testID="sing-unknown-row" style={tw`flex-row`}>
                  <View style={tw`flex-1`}>
                    {button(
                      sungIds.has(current.songId)
                        ? t('불렀어요 ✓')
                        : t('불렀어요'),
                      sing,
                      false,
                      sungIds.has(current.songId),
                    )}
                  </View>
                  <View style={tw`flex-1 ml-2`}>
                    {button(t('몰라요'), unknown)}
                  </View>
                </View>
                {button(t('보관함에 담기'), keep)}
              </>
            ) : (
              button(t('뽑기 돌리기'), () => spin(), true)
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export default SongPickScreen;

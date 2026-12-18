import React, {useEffect, useRef, useState} from 'react';
import {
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
import {logButtonClick, logPageView, showToast} from '../../utils';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_SONG_PICK
>;

const GENRES: [string, PickGenre][] = [
  ['전체', 'all'],
  ['발라드', 'ballad'],
  ['댄스', 'dance'],
  ['힙합', 'hiphop'],
  ['R&B', 'rnb'],
  ['록/인디', 'rock'],
  ['트로트', 'trot'],
  ['팝', 'pop'],
  ['J-POP', 'jpop'],
];
const GENDERS: [string, PickGender][] = [
  ['남자', 'male'],
  ['여자', 'female'],
  ['상관없음', 'any'],
];
const SPIN_MS = 1200;
const TICK_MS = 100;

function SongPickScreen({route}: Props) {
  const [genre, setGenre] = useState<PickGenre>('all');
  const [gender, setGender] = useState<PickGender>('any');
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [current, setCurrent] = useState<PickSong | null>(null);
  const [shuffleTitle, setShuffleTitle] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const seen = useRef(new Set<number>());
  const busyRef = useRef(false);
  const condKey = useRef(0); // 조건이 바뀌면 +1, 언마운트면 -1로 진행 중 요청의 자동 뽑기를 막는다
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  const {isGuest, goLogin} = useGuestLogin();
  const [sungIds, setSungIds] = useState<Set<number>>(new Set());
  const singing = useRef(false);

  const {data, isLoading, isError, refetch} = useQuery({
    queryKey: ['pick', genre, gender],
    queryFn: () => getPick(genre, gender),
    staleTime: 600000,
  });
  const pool = (data ?? []).filter(p => !removed.has(p.songId));
  const spinning = shuffleTitle !== null;

  const stopTimers = () => {
    timers.current.forEach(t => clearInterval(t));
    timers.current = [];
  };

  useEffect(() => {
    logPageView(route.name);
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
    if (isGuest) {
      goLogin();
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
      showToast('잠시 후 다시 시도해 주세요');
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
    if (isGuest) {
      goLogin();
      return;
    }
    logButtonClick('song_pick_sing');
    const id = current.songId;
    singing.current = true;
    try {
      await postSing(id);
      setSungIds(prev => new Set(prev).add(id));
      queryClient.invalidateQueries({queryKey: ['explore']});
    } catch {
      showToast('잠시 후 다시 시도해 주세요');
    } finally {
      singing.current = false;
    }
  };

  const keep = async () => {
    if (!current) {
      return;
    }
    if (isGuest) {
      goLogin();
      return;
    }
    logButtonClick('song_pick_keep');
    try {
      if (await addKeep(current.songId)) {
        showToast('보관함에 담았어요');
      }
    } catch {
      showToast('잠시 후 다시 시도해 주세요');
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

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}>
      <ScrollView contentContainerStyle={tw`px-4 pb-8`}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] text-[24px] font-bold mt-2`}>
          나온 곡은 무조건 부르기!
        </CustomText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={tw`mt-4`}>
          {GENRES.map(([l, k]) => chip(l, k, genre, setGenre))}
        </ScrollView>
        <View style={tw`flex-row mt-2`}>
          {GENDERS.map(([l, k]) => chip(l, k, gender, setGender))}
        </View>

        {isError ? (
          <View style={tw`items-center mt-10`}>
            <CustomText style={tw`text-[${designatedColor.TEXT}] mb-3`}>
              곡을 불러오지 못했어요
            </CustomText>
            {button('다시 시도', () => refetch())}
          </View>
        ) : isLoading ? null : pool.length === 0 ? (
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-center mt-10`}>
            조건에 맞는 곡이 없어요
          </CustomText>
        ) : (
          <>
            {spinning || current ? (
              <View
                style={tw`mt-5 bg-[${designatedColor.SURFACE}] rounded-[24px] p-5 items-center border-2 border-[${designatedColor.SECONDARY}]`}>
                {spinning || !current ? (
                  <CustomText
                    style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold py-10 text-center`}>
                    {shuffleTitle}
                  </CustomText>
                ) : (
                  <>
                    <View
                      style={tw`bg-[${designatedColor.SECONDARY}] rounded-[10px] px-3 py-1`}>
                      <CustomText
                        style={tw`text-[${designatedColor.ON_ACCENT}] font-bold`}>
                        {current.rank}위 당첨
                      </CustomText>
                    </View>
                    {current.album ? (
                      <Image
                        source={{uri: current.album}}
                        style={tw`w-[150px] h-[150px] rounded-[16px] mt-4`}
                      />
                    ) : null}
                    <CustomText
                      style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold mt-3 text-center`}>
                      {current.songName}
                    </CustomText>
                    <CustomText
                      style={tw`text-[${designatedColor.TEXT_MUTED}] text-[15px]`}>
                      {current.singerName}
                    </CustomText>
                    <CustomText
                      style={tw`text-[${designatedColor.TEXT_MUTED}] mt-3`}>
                      TJ 번호
                    </CustomText>
                    <CustomText
                      style={tw`text-[${designatedColor.ACCENT}] text-[40px] font-bold`}>
                      {current.songNumber}
                    </CustomText>
                  </>
                )}
              </View>
            ) : null}
            {current && !spinning ? (
              <>
                {button('다시 뽑기', () => spin(), true)}
                <View testID="sing-unknown-row" style={tw`flex-row`}>
                  <View style={tw`flex-1`}>
                    {button(
                      sungIds.has(current.songId) ? '불렀어요 ✓' : '불렀어요',
                      sing,
                      false,
                      sungIds.has(current.songId),
                    )}
                  </View>
                  <View style={tw`flex-1 ml-2`}>
                    {button('몰라요', unknown)}
                  </View>
                </View>
                {button('보관함에 담기', keep)}
              </>
            ) : (
              button('뽑기 돌리기', () => spin(), true)
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export default SongPickScreen;

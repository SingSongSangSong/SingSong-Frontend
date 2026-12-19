import React from 'react';
import {FlatList, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {StackNavigationProp} from '@react-navigation/stack';
import CustomText from '../text/CustomText';
import {PlaylistCover} from './PlaylistCover';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getQuizToday, getWeeklyPlaylists} from '../../api/game-api';
import {PlaygroundStackParamList, WeeklyPlaylist} from '../../types';

interface Props {
  navigation: StackNavigationProp<PlaygroundStackParamList>;
  isGuest: boolean | null;
  goLogin: () => void;
}

const statusOf = (e: unknown): number | undefined =>
  (e as {response?: {status?: number}} | null)?.response?.status;

const COVER = 148;
const Sep = () => <View style={tw`w-3`} />;

const SectionTitle = ({title, sub}: {title: string; sub?: string}) => (
  <View style={tw`flex-row items-baseline justify-between px-4 mt-6 mb-3`}>
    <CustomText
      style={tw`text-[${designatedColor.TEXT}] text-[18px] font-bold`}>
      {title}
    </CustomText>
    {sub ? (
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px]`}>
        {sub}
      </CustomText>
    ) : null}
  </View>
);

// 놀이터 위쪽 세 칸: 이번 주 플리 · 노래방에서 놀기 · 자랑하기
const PlaygroundGameCards = ({navigation, isGuest, goLogin}: Props) => {
  // old servers 404 these routes; retries would only delay hiding the sections
  const quizQ = useQuery({
    queryKey: ['quizToday'],
    queryFn: getQuizToday,
    retry: false,
  });
  const listsQ = useQuery({
    queryKey: ['weeklyPlaylists'],
    queryFn: getWeeklyPlaylists,
    staleTime: 3600000, // 주 1회 바뀜
    retry: false,
  });

  const go = (name: keyof PlaygroundStackParamList, params?: object) =>
    (navigation.push as (n: string, p?: object) => void)(name, params);

  const playlists = (listsQ.data ?? []).filter(p => p.songCount > 0);
  const oldServer = statusOf(quizQ.error) === 404;
  const quiz = quizQ.data;
  const quizDown = statusOf(quizQ.error) === 503;
  const goQuiz = () =>
    go(
      quiz?.finished
        ? playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT
        : playgroundStackNavigations.PLAYGROUND_QUIZ,
    );
  // a one-off network error would otherwise leave the tile dead until pull-to-refresh
  const onQuiz = quizDown
    ? undefined
    : quizQ.isError
    ? () => quizQ.refetch()
    : goQuiz;

  const card = ({item}: {item: WeeklyPlaylist}) => (
    <TouchableOpacity
      onPress={() =>
        go(playgroundStackNavigations.PLAYGROUND_PLAYLIST, {
          playlistId: item.playlistId,
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`${item.title} 플리 보기`}
      activeOpacity={0.85}
      style={tw`w-[${COVER}px]`}>
      <PlaylistCover covers={item.covers} size={COVER} />
      <CustomText
        numberOfLines={2}
        style={tw`text-[${designatedColor.TEXT}] text-[15px] font-bold mt-2`}>
        {item.title}
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px]`}>
        {`${item.songCount}곡`}
      </CustomText>
    </TouchableOpacity>
  );

  const tile = (
    label: string,
    sub: string,
    onPress: (() => void) | undefined,
    disabled = false,
  ) => (
    <TouchableOpacity
      key={label}
      onPress={onPress}
      disabled={disabled}
      accessibilityState={disabled ? {disabled} : undefined}
      accessibilityRole="button"
      accessibilityLabel={label}
      activeOpacity={0.85}
      style={tw`flex-1 mx-1 min-h-[92px] rounded-[16px] p-3 justify-between bg-[${designatedColor.SURFACE}]`}>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-[15px] font-bold`}>
        {label}
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px]`}>
        {sub}
      </CustomText>
    </TouchableOpacity>
  );

  const guest = isGuest === true;
  const bragSub = guest
    ? '로그인하면 만들 수 있어요'
    : quiz && quiz.streak > 0
    ? `출석 ${quiz.streak}일째`
    : '내가 부른 노래로 만든 카드';

  return (
    <View>
      {playlists.length > 0 ? (
        <>
          <SectionTitle title="이번 주 플리" sub="매주 월요일 새로" />
          <FlatList
            horizontal
            data={playlists}
            keyExtractor={p => String(p.playlistId)}
            renderItem={card}
            ItemSeparatorComponent={Sep}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={tw`px-4`}
          />
        </>
      ) : null}

      {oldServer ? null : (
        <>
          <SectionTitle title="노래방에서 놀기" />
          <View style={tw`flex-row px-3`}>
            {tile('노래 뽑기', '나오면 무조건', () =>
              go(playgroundStackNavigations.PLAYGROUND_SONG_PICK),
            )}
            {tile('최애 월드컵', '둘 중 하나', () =>
              go(playgroundStackNavigations.PLAYGROUND_WORLDCUP_THEMES),
            )}
            {tile(
              '노래 퀴즈',
              quizQ.isError
                ? '잠시 후 다시'
                : quiz?.finished
                ? '순위 보기'
                : quiz
                ? `오늘 ${quiz.correct}/5`
                : ' ',
              onQuiz,
              quizDown,
            )}
          </View>

          <SectionTitle title="자랑하기" />
          <TouchableOpacity
            onPress={
              guest
                ? goLogin
                : () => go(playgroundStackNavigations.PLAYGROUND_MY_CARD)
            }
            accessibilityRole="button"
            accessibilityLabel={
              guest ? '로그인하고 내 카드 만들기' : '내 노래방 카드 공유하기'
            }
            activeOpacity={0.85}
            style={tw`mx-4 rounded-[16px] p-4 flex-row items-center bg-[${designatedColor.SURFACE}]`}>
            <View style={tw`flex-1`}>
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[15px] font-bold`}>
                내 노래방 카드
              </CustomText>
              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] mt-1`}>
                {bragSub}
              </CustomText>
            </View>
            <View
              style={tw`min-h-[36px] px-4 rounded-full items-center justify-center bg-[${designatedColor.ACCENT}]`}>
              <CustomText
                style={tw`text-[${designatedColor.ON_ACCENT}] text-[13px] font-bold`}>
                {guest ? '로그인' : '공유하기'}
              </CustomText>
            </View>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
};

export {PlaygroundGameCards};

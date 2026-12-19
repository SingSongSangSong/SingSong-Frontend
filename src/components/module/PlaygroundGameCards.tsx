import React from 'react';
import {
  FlatList,
  Image,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {StackNavigationProp} from '@react-navigation/stack';
import CustomText from '../text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getQuizToday, getWorldcupThemes} from '../../api/game-api';
import {PlaygroundStackParamList, WorldcupTheme} from '../../types';

interface Props {
  navigation: StackNavigationProp<PlaygroundStackParamList>;
  isGuest: boolean | null;
  goLogin: () => void;
}

const statusOf = (e: unknown): number | undefined =>
  (e as {response?: {status?: number}} | null)?.response?.status;

const GAP = 10;
const CARD_H = 180;
const SCRIM = 'rgba(0,0,0,0.55)';
const Sep = () => <View style={tw`w-[${GAP}px]`} />;

// 놀이터 위쪽: 출석 칩 · 월드컵 사진 캐러셀 · 뽑기 머신 · 퀴즈/카드 칸
const PlaygroundGameCards = ({navigation, isGuest, goLogin}: Props) => {
  const {width} = useWindowDimensions();
  const cardW = Math.round(width * 0.72);
  // old servers 404 these routes; retries would only delay hiding the cards
  const quizQ = useQuery({
    queryKey: ['quizToday'],
    queryFn: getQuizToday,
    retry: false,
  });
  const themesQ = useQuery({
    queryKey: ['worldcupThemes'],
    queryFn: getWorldcupThemes,
    staleTime: 3600000, // 1시간 캐시: 목록 한 번에 서버 쿼리 21개
    retry: false,
  });

  if (statusOf(quizQ.error) === 404 || statusOf(themesQ.error) === 404) {
    return null;
  }

  const quiz = quizQ.data;
  const quizDown = statusOf(quizQ.error) === 503;
  // a one-off network error would otherwise leave the tile dead until pull-to-refresh
  const goQuiz = () =>
    go(
      quiz?.finished
        ? playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT
        : playgroundStackNavigations.PLAYGROUND_QUIZ,
    );
  const onQuiz = quizDown
    ? undefined
    : quizQ.isError
    ? () => quizQ.refetch()
    : goQuiz;
  const themes = themesQ.data ?? [];
  const go = (name: keyof PlaygroundStackParamList, params?: object) =>
    (navigation.push as (n: string, p?: object) => void)(name, params);

  const chip =
    isGuest === true ? (
      <TouchableOpacity
        onPress={goLogin}
        accessibilityRole="button"
        accessibilityLabel="로그인하고 도장 받기"
        style={tw`min-h-[44px] justify-center`}>
        <CustomText
          style={tw`text-[${designatedColor.ACCENT}] text-[13px] font-bold`}>
          로그인하고 도장 받기
        </CustomText>
      </TouchableOpacity>
    ) : isGuest === false && quiz && quiz.streak > 0 ? (
      <View style={tw`min-h-[44px] justify-center`}>
        <CustomText
          style={tw`text-[${designatedColor.ACCENT}] text-[13px] font-bold`}>
          {`출석 ${quiz.streak}일째`}
        </CustomText>
      </View>
    ) : null;

  const photoCard = (t: WorldcupTheme) => (
    <TouchableOpacity
      onPress={() =>
        go(playgroundStackNavigations.PLAYGROUND_WORLDCUP, {theme: t.key})
      }
      accessibilityRole="button"
      accessibilityLabel={`${t.name} 하기`}
      activeOpacity={0.9}
      style={tw`w-[${cardW}px] h-[${CARD_H}px] rounded-[18px] overflow-hidden bg-[${designatedColor.SURFACE}]`}>
      {t.cover ? (
        <Image source={{uri: t.cover}} style={tw`absolute inset-0`} />
      ) : null}
      <View
        style={tw`absolute left-0 right-0 bottom-0 px-4 py-3 bg-[${SCRIM}]`}>
        <CustomText
          style={tw`text-[${designatedColor.FIXED_WHITE}] text-[12px] font-bold`}>
          월드컵
        </CustomText>
        <CustomText
          style={tw`text-[${designatedColor.FIXED_WHITE}] text-[18px] font-bold`}>
          {t.name.replace(/ 월드컵$/, '')}
        </CustomText>
      </View>
    </TouchableOpacity>
  );

  const fallbackCard = (
    <TouchableOpacity
      onPress={() => go(playgroundStackNavigations.PLAYGROUND_WORLDCUP_THEMES)}
      accessibilityRole="button"
      accessibilityLabel="최애 월드컵"
      activeOpacity={0.9}
      style={tw`mx-4 h-[${CARD_H}px] rounded-[18px] justify-end px-4 py-3 bg-[${designatedColor.SECONDARY}]`}>
      <CustomText
        style={tw`text-[${designatedColor.FIXED_BLACK}] text-[18px] font-bold`}>
        최애 월드컵
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.FIXED_BLACK}]`}>
        둘 중 더 좋은 쪽을 골라 1등 찾기
      </CustomText>
    </TouchableOpacity>
  );

  const balls = [
    designatedColor.ACCENT,
    designatedColor.SECONDARY,
    designatedColor.GREEN,
    designatedColor.RED,
  ];

  return (
    <View>
      <View style={tw`flex-row justify-end px-4`}>{chip}</View>

      {themesQ.isLoading ? (
        <View
          style={tw`mx-4 h-[${CARD_H}px] rounded-[18px] bg-[${designatedColor.SURFACE}]`}
        />
      ) : themes.length === 0 ? (
        fallbackCard
      ) : (
        <FlatList
          horizontal
          data={themes}
          keyExtractor={t => t.key}
          renderItem={({item}) => photoCard(item)}
          ItemSeparatorComponent={Sep}
          snapToInterval={cardW + GAP}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={tw`px-4`}
        />
      )}

      <View
        style={tw`mx-4 mt-4 rounded-[18px] p-4 flex-row items-center bg-[${designatedColor.SURFACE}]`}>
        <View
          style={tw`w-[76px] h-[76px] rounded-full border-[3px] border-[${designatedColor.TJORANGE}] bg-[${designatedColor.BG}] flex-row flex-wrap items-center justify-center p-3`}>
          {balls.map(c => (
            <View
              key={c}
              style={tw`w-[18px] h-[18px] rounded-full m-[2px] bg-[${c}]`}
            />
          ))}
        </View>
        <View style={tw`flex-1 ml-4`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[16px] font-bold`}>
            오늘 부를 노래 뽑기
          </CustomText>
          <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
            나온 곡은 무조건 부르기
          </CustomText>
          <TouchableOpacity
            onPress={() => go(playgroundStackNavigations.PLAYGROUND_SONG_PICK)}
            accessibilityRole="button"
            accessibilityLabel="레버 돌리기"
            activeOpacity={0.9}
            style={tw`mt-3 min-h-[44px] rounded-[12px] items-center justify-center bg-[${designatedColor.TJORANGE}]`}>
            <CustomText
              style={tw`text-[${designatedColor.FIXED_BLACK}] font-bold`}>
              레버 돌리기
            </CustomText>
          </TouchableOpacity>
        </View>
      </View>

      <View style={tw`flex-row mx-4 mt-3`}>
        <TouchableOpacity
          onPress={onQuiz}
          disabled={quizDown}
          accessibilityState={{disabled: quizDown}}
          accessibilityRole="button"
          accessibilityLabel="노래 퀴즈"
          activeOpacity={0.9}
          style={tw`flex-1 mr-2 min-h-[64px] rounded-[16px] p-4 bg-[${designatedColor.SURFACE}]`}>
          <CustomText
            style={tw`text-[${designatedColor.ACCENT}] text-[16px] font-bold`}>
            노래 퀴즈
          </CustomText>
          <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
            {quizQ.isError
              ? '잠시 후 다시'
              : quiz?.finished
              ? '순위 보기'
              : quiz
              ? `오늘 ${quiz.correct}/5`
              : ' '}
          </CustomText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => go(playgroundStackNavigations.PLAYGROUND_MY_CARD)}
          accessibilityRole="button"
          accessibilityLabel="내 노래방 카드 보기"
          activeOpacity={0.9}
          style={tw`flex-1 ml-2 min-h-[64px] rounded-[16px] p-4 bg-[${designatedColor.SURFACE}]`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[16px] font-bold`}>
            내 노래방 카드
          </CustomText>
          <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
            보기
          </CustomText>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export {PlaygroundGameCards};

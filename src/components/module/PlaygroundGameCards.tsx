import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {StackNavigationProp} from '@react-navigation/stack';
import CustomText from '../text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getQuizToday, getWorldcupThemes} from '../../api/game-api';
import {PlaygroundStackParamList} from '../../types';

interface Props {
  navigation: StackNavigationProp<PlaygroundStackParamList>;
}

const statusOf = (e: unknown): number | undefined =>
  (e as {response?: {status?: number}} | null)?.response?.status;

const Card = ({
  title,
  sub,
  action,
  onPress,
}: {
  title: string;
  sub: string;
  action?: string;
  onPress: () => void;
}) => (
  <View
    style={tw`flex-row items-center bg-[${designatedColor.SURFACE}] rounded-[14px] px-4 py-3 mb-2`}>
    <View style={tw`flex-1`}>
      <CustomText style={tw`text-[${designatedColor.TEXT}] font-bold`}>
        {title}
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
        {sub}
      </CustomText>
    </View>
    {action ? (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        style={tw`bg-[${designatedColor.VIOLET}] px-4 py-2 rounded-[10px]`}>
        <CustomText style={tw`text-[${designatedColor.ON_ACCENT}]`}>
          {action}
        </CustomText>
      </TouchableOpacity>
    ) : null}
  </View>
);

const PlaygroundGameCards = ({navigation}: Props) => {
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
  const unavailable = statusOf(quizQ.error) === 503;
  const themeNames = (themesQ.data ?? [])
    .slice(0, 3)
    .map(t => t.name.replace(/ 월드컵$/, ''));

  return (
    <View style={tw`px-4 pt-3 pb-1`}>
      <Card
        title={
          quiz && quiz.streak > 0
            ? `오늘의 퀴즈 🔥${quiz.streak}`
            : '오늘의 퀴즈'
        }
        sub={
          quiz?.finished
            ? `오늘 완료 ${quiz.correct}/5${
                quiz.rank > 0 ? ` · ${quiz.rank}위` : ''
              }`
            : unavailable
            ? '잠시 후 다시'
            : '5문제 · 문제당 5초'
        }
        action={unavailable ? undefined : quiz?.finished ? '순위 보기' : '시작'}
        onPress={() =>
          navigation.push(
            quiz?.finished
              ? playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT
              : playgroundStackNavigations.PLAYGROUND_QUIZ,
          )
        }
      />
      <Card
        title="월드컵"
        sub={
          themeNames.length ? `${themeNames.join(' · ')} …` : '노래·가수 월드컵'
        }
        action="하기"
        onPress={() =>
          navigation.push(playgroundStackNavigations.PLAYGROUND_WORLDCUP_THEMES)
        }
      />
    </View>
  );
};

export {PlaygroundGameCards};

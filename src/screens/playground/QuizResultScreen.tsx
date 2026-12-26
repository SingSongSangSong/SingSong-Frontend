import React, {useEffect} from 'react';
import {
  SafeAreaView,
  ScrollView,
  Share,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {maybeShowInterstitial} from '../../components/ads/interstitial';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getQuizRanking, getQuizToday} from '../../api/game-api';
import {PlaygroundStackParamList, QuizRankRow} from '../../types';
import {logButtonClick} from '../../utils';
import {quizShareText} from '../../utils/game';
import {t} from '../../i18n';
import {tName} from '../../i18n/server';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT
>;

const Row = ({row, me}: {row: QuizRankRow; me?: boolean}) => (
  <View
    style={tw`flex-row items-center py-2 ${
      me ? `bg-[${designatedColor.SURFACE}] rounded-[10px] px-2` : ''
    }`}>
    <CustomText style={tw`w-10 text-[${designatedColor.TEXT_MUTED}]`}>
      {t('{rank}위', {rank: row.rank})}
    </CustomText>
    <CustomText style={tw`flex-1 text-[${designatedColor.TEXT}]`}>
      {tName(row.nickname)}
    </CustomText>
    <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
      {t('{n}/5 · {sec}초', {
        n: row.correct,
        sec: (row.remainingMs / 1000).toFixed(1),
      })}
    </CustomText>
  </View>
);

function QuizResultScreen({navigation, route}: Props) {
  const marks = route.params?.marks;
  const todayQ = useQuery({queryKey: ['quizToday'], queryFn: getQuizToday});
  const rankQ = useQuery({queryKey: ['quizRanking'], queryFn: getQuizRanking});
  const today = todayQ.data;
  const ranking = rankQ.data;

  // 결과 화면을 떠날 때(뒤로 포함) 전면 광고
  useEffect(
    () => navigation.addListener('beforeRemove', maybeShowInterstitial),
    [navigation],
  );

  const share = () => {
    if (!today || !marks) {
      return;
    }
    logButtonClick('quiz_share');
    Share.share({message: quizShareText(today.date, marks, today.streak)});
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}>
      <ScrollView contentContainerStyle={tw`px-4 pb-6`}>
        {today ? (
          <View style={tw`items-center py-5`}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT}] font-bold text-[24px]`}>
              {`${today.correct}/5`}
            </CustomText>
            {today.streak > 0 ? (
              <CustomText style={tw`text-[${designatedColor.TEXT}] mt-1`}>
                {t('🔥{streak}일 연속', {streak: today.streak})}
              </CustomText>
            ) : null}
            {marks ? (
              <TouchableOpacity
                onPress={share}
                activeOpacity={0.9}
                style={tw`bg-[${designatedColor.VIOLET}] px-6 py-2 rounded-[10px] mt-3`}>
                <CustomText style={tw`text-[${designatedColor.ON_ACCENT}]`}>
                  {t('공유')}
                </CustomText>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
        {ranking?.me ? (
          <View style={tw`mb-3`}>
            <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mb-1`}>
              {t('내 순위')}
            </CustomText>
            <Row row={ranking.me} me />
          </View>
        ) : null}
        <CustomText style={tw`text-[${designatedColor.TEXT}] font-bold mb-1`}>
          {t('오늘의 순위')}
        </CustomText>
        {ranking?.top.map(row => (
          <Row key={row.rank} row={row} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

export default QuizResultScreen;

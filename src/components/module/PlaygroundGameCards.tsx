import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {StackNavigationProp} from '@react-navigation/stack';
import CustomText from '../text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getQuizToday, getWorldcupThemes} from '../../api/game-api';
import {PlaygroundStackParamList} from '../../types';
import {openMapChooser} from '../../utils/map';

interface Props {
  navigation: StackNavigationProp<PlaygroundStackParamList>;
  isGuest: boolean | null;
  goLogin: () => void;
}

const statusOf = (e: unknown): number | undefined =>
  (e as {response?: {status?: number}} | null)?.response?.status;

const IconTile = ({
  icon,
  label,
  a11y,
  onPress,
}: {
  icon: string;
  label: string;
  a11y: string;
  onPress: () => void;
}) => (
  <TouchableOpacity
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={a11y}
    style={tw`items-center w-[66px]`}>
    <View
      style={tw`w-[58px] h-[58px] rounded-[20px] bg-[${designatedColor.SURFACE}] items-center justify-center`}>
      <CustomText style={tw`text-[26px]`}>{icon}</CustomText>
    </View>
    <CustomText style={tw`text-[${designatedColor.TEXT}] text-[13px] mt-2`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

const TodoRow = ({
  title,
  sub,
  action,
  a11y,
  onPress,
}: {
  title: string;
  sub: string;
  action?: string;
  a11y: string;
  onPress: () => void;
}) => (
  <View style={tw`flex-row items-center py-3`}>
    <View style={tw`flex-1`}>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
        {sub}
      </CustomText>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] font-bold text-[16px]`}>
        {title}
      </CustomText>
    </View>
    {action ? (
      <TouchableOpacity
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        activeOpacity={0.9}
        style={tw`bg-[${designatedColor.VIOLET}] px-4 min-h-[44px] justify-center rounded-[12px]`}>
        <CustomText style={tw`text-[${designatedColor.ON_ACCENT}] font-bold`}>
          {action}
        </CustomText>
      </TouchableOpacity>
    ) : null}
  </View>
);

// 놀이터 허브의 위쪽 칸(배너 · 내 기록 · 아이콘 줄 · 오늘 해볼 것)
const PlaygroundGameCards = ({navigation, isGuest, goLogin}: Props) => {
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
  const theme = themesQ.data?.[0];
  const worldcupTitle = `최애 ${
    theme ? theme.name.replace(/ 월드컵$/, '') : '노래'
  } 월드컵`;
  const go = (name: keyof PlaygroundStackParamList, params?: object) =>
    (navigation.push as (n: string, p?: object) => void)(name, params);
  const goQuiz = () =>
    go(
      quiz?.finished
        ? playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT
        : playgroundStackNavigations.PLAYGROUND_QUIZ,
    );
  const goWorldcup = () =>
    go(playgroundStackNavigations.PLAYGROUND_WORLDCUP_THEMES);
  const goPick = () => go(playgroundStackNavigations.PLAYGROUND_SONG_PICK);

  return (
    <View>
      <View
        style={tw`mx-4 mt-1 bg-[${designatedColor.SURFACE}] rounded-[22px] px-5 py-6 items-center`}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] text-[20px] font-bold text-center`}>
          {theme
            ? `이번 주 최애 ${theme.name.replace(/ 월드컵$/, '')} 월드컵`
            : '오늘의 퀴즈'}
        </CustomText>
        {theme || !unavailable ? (
          <TouchableOpacity
            onPress={
              theme
                ? () =>
                    go(playgroundStackNavigations.PLAYGROUND_WORLDCUP, {
                      theme: theme.key,
                    })
                : goQuiz
            }
            accessibilityRole="button"
            accessibilityLabel={theme ? '월드컵 참가하기' : '오늘의 퀴즈 시작'}
            activeOpacity={0.9}
            style={tw`mt-4 bg-[${designatedColor.VIOLET}] px-6 min-h-[44px] justify-center rounded-[12px]`}>
            <CustomText
              style={tw`text-[${designatedColor.ON_ACCENT}] font-bold`}>
              {theme ? '참가하기' : quiz?.finished ? '순위 보기' : '시작'}
            </CustomText>
          </TouchableOpacity>
        ) : null}
      </View>

      <View
        style={tw`mx-4 mt-4 border border-[${designatedColor.LINE_STRONG}] rounded-[20px] px-4 py-3`}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] font-bold text-[16px]`}>
          내 기록
        </CustomText>
        {isGuest === null ? null : isGuest ? (
          <TouchableOpacity
            onPress={goLogin}
            accessibilityRole="button"
            accessibilityLabel="로그인하기"
            style={tw`py-3 min-h-[44px] justify-center`}>
            <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
              로그인하면 기록이 쌓여요
            </CustomText>
          </TouchableOpacity>
        ) : (
          <View style={tw`pt-2`}>
            <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
              {quizQ.isError
                ? '잠시 후 다시'
                : quiz
                ? `퀴즈 연속 ${quiz.streak}일째`
                : ' '}
            </CustomText>
            {quiz?.finished && quiz.rank > 0 ? (
              <CustomText style={tw`text-[${designatedColor.TEXT}] mt-1`}>
                {`오늘 순위 ${quiz.rank}위`}
              </CustomText>
            ) : null}
          </View>
        )}
      </View>

      <View style={tw`flex-row justify-around px-4 pt-6 pb-2`}>
        <IconTile
          icon="❓"
          label="노래 퀴즈"
          a11y="노래 퀴즈"
          onPress={goQuiz}
        />
        <IconTile
          icon="🏆"
          label="최애 월드컵"
          a11y="최애 월드컵"
          onPress={goWorldcup}
        />
        <IconTile
          icon="🎲"
          label="랜덤 노래"
          a11y="랜덤 노래"
          onPress={goPick}
        />
        <IconTile
          icon="📍"
          label="코노 지도"
          a11y="코노 지도 열기"
          onPress={openMapChooser}
        />
      </View>

      <View style={tw`bg-[${designatedColor.SURFACE}] mt-5 px-4 pt-5 pb-2`}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold mb-2`}>
          오늘 해볼 것
        </CustomText>
        <TodoRow
          title={
            quiz?.finished ? `오늘 완료 ${quiz.correct}/5` : '노래 맞히기 퀴즈'
          }
          sub={unavailable ? '잠시 후 다시' : '앨범 표지·발매연도 보고 맞히기'}
          action={
            unavailable ? undefined : quiz?.finished ? '순위 보기' : '시작'
          }
          a11y={quiz?.finished ? '퀴즈 순위 보기' : '노래 맞히기 퀴즈'}
          onPress={goQuiz}
        />
        <TodoRow
          title={worldcupTitle}
          sub="둘 중 더 좋은 쪽을 골라 1등 찾기"
          action="하기"
          a11y={worldcupTitle}
          onPress={goWorldcup}
        />
        <TodoRow
          title="나온 곡은 무조건 부르기"
          sub="뭐 부를지 모를 때"
          action="뽑기"
          a11y="나온 곡은 무조건 부르기"
          onPress={goPick}
        />
        <TodoRow
          title="근처 코인노래방"
          sub="지금 근처"
          action="지도"
          a11y="근처 코인노래방 지도 열기"
          onPress={openMapChooser}
        />
        <TodoRow
          title="내 노래방 카드"
          sub="내 노래방 카드 만들고 자랑하기"
          action="보기"
          a11y="내 노래방 카드 보기"
          onPress={() => go(playgroundStackNavigations.PLAYGROUND_MY_CARD)}
        />
      </View>
    </View>
  );
};

export {PlaygroundGameCards};

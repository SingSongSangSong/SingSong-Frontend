import React from 'react';
import {
  CardStyleInterpolators,
  createStackNavigator,
  TransitionPresets,
  TransitionSpecs,
} from '@react-navigation/stack';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {IconButton} from '../../components';
import ArrowLeftIcon from '../../assets/svg/arrowLeft.svg';
import DeleteIcon from '../../assets/svg/delete.svg';
import {Platform, View} from 'react-native';
import {PlaygroundStackParamList} from '../../types';
import PlaygroundScreen from '../../screens/playground/PlaygroundScreen';
import PostWriteScreen from '../../screens/playground/PostWriteScreen';
import PostDetailScreen from '../../screens/playground/PostDetailScreen';
import MusicIcon from '../../assets/svg/music.svg';
import CustomText from '../../components/text/CustomText';
import tw from 'twrnc';
import PostReportScreen from '../../screens/playground/PostReportScreen';
import CommentReportScreen from '../../screens/playground/CommentReportScreen';
import PostSongAdditionScreen from '../../screens/playground/PostSongAdditionScreen';
import QuizScreen from '../../screens/playground/QuizScreen';
import QuizResultScreen from '../../screens/playground/QuizResultScreen';
import WorldcupThemeScreen from '../../screens/playground/WorldcupThemeScreen';
import SongPickScreen from '../../screens/playground/SongPickScreen';
import CommunityScreen from '../../screens/playground/CommunityScreen';
import WorldcupScreen from '../../screens/playground/WorldcupScreen';
import MyCardScreen from '../../screens/playground/MyCardScreen';
import MbtiScreen from '../../screens/playground/MbtiScreen';
import MbtiResultScreen from '../../screens/playground/MbtiResultScreen';
import WorldcupResultScreen from '../../screens/playground/WorldcupResultScreen';
import PlaylistScreen from '../../screens/playground/PlaylistScreen';
import MembersScreen from '../../screens/playground/MembersScreen';
import RouletteScreen from '../../screens/playground/RouletteScreen';
import LadderScreen from '../../screens/playground/LadderScreen';
import DuetScreen from '../../screens/playground/DuetScreen';
import RoomStartScreen from '../../screens/playground/RoomStartScreen';
import RoomScreen from '../../screens/playground/RoomScreen';
import {t} from '../../i18n';

const Stack = createStackNavigator<PlaygroundStackParamList>();

// const handleOnPress = (navigation: any) => {
//   navigation.push(keepStackNavigations.KEEP_EDIT);
// };

function PlaygroundStackNavigator() {
  return (
    <Stack.Navigator
      // 화살표는 이 스택의 navigation으로 돌아가야 한다(탭의 navigation.goBack()은 React Navigation 7에서 처리되지 않음).
      screenOptions={({navigation}) => ({
        headerLeft: () => (
          <IconButton
            onPress={() => navigation.goBack()}
            Icon={ArrowLeftIcon}
            size={28}
          />
        ),
        headerStyle: {
          backgroundColor: designatedColor.BACKGROUND_BLACK, // 공통 헤더 배경색
          borderBottomWidth: 0, // 모든 플랫폼에서 경계선 제거
        },
        headerTintColor: designatedColor.TEXT, // 공통 헤더 텍스트 색상
        headerShadowVisible: false, // 헤더 아래 그림자 없음
        headerTitleAlign: 'center', // 공통 헤더 제목 가운데 정렬
        headerTitleStyle: {
          fontSize: 18, // 공통 헤더 제목 글씨 크기
        },

        gestureEnabled: true,
        ...(Platform.OS === 'ios'
          ? {...TransitionPresets.SlideFromRightIOS} // iOS 전환 설정 (이미 gestureDirection 포함)
          : {
              transitionSpec: {
                open: TransitionSpecs.TransitionIOSSpec,
                close: TransitionSpecs.TransitionIOSSpec,
              },
              cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
              gestureDirection: 'horizontal', // Android에서만 적용
            }),
      })}>
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND}
        component={PlaygroundScreen}
        options={({navigation}) => ({
          headerTitle: () => (
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <CustomText
                style={tw`text-[${designatedColor.VIOLET3}] font-bold text-[18px]`}>
                PLAY
              </CustomText>
              <MusicIcon width={20} height={20} style={{marginHorizontal: 5}} />
              <CustomText
                style={tw`text-[${designatedColor.WHITE}] font-bold text-[18px]`}>
                GROUND
              </CustomText>
            </View>
          ),
          headerTitleAlign: 'left',
          headerLeft: () => null,
        })}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_POST_WRITE}
        component={PostWriteScreen}
        options={() => ({
          headerTitle: t('글쓰기'), // 헤더 제목을 비움
        })}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_POST_REPORT}
        component={PostReportScreen}
        options={() => ({
          headerTitle: t('신고'), // 헤더 제목을 비움
        })}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_COMMENT_REPORT}
        component={CommentReportScreen}
        options={() => ({
          headerTitle: t('신고'), // 헤더 제목을 비움
        })}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_POST_DETAIL}
        component={PostDetailScreen}
        options={({navigation}) => ({
          headerTitle: '', // 헤더 제목을 비움
          //   headerRight: () => (
          //     <NavButton
          //       onPress={() => handleOnPress(navigation)}
          //       title={'편집'}
          //     />
          //   ), // EditButton 컴포넌트를 전달
          // headerLeft: () => null,
        })}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_POST_SONG_ADDITION}
        component={PostSongAdditionScreen}
        options={({navigation}) => ({
          headerTitle: t('곡 추가'), // 헤더 제목을 비움
          // headerLeft: ()null,
        })}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_QUIZ}
        component={QuizScreen}
        options={{headerTitle: t('오늘의 퀴즈')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT}
        component={QuizResultScreen}
        options={{headerTitle: t('오늘의 퀴즈')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_WORLDCUP_THEMES}
        component={WorldcupThemeScreen}
        options={{headerTitle: t('최애 월드컵')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_WORLDCUP}
        component={WorldcupScreen}
        options={{headerTitle: t('최애 월드컵')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_WORLDCUP_RESULT}
        component={WorldcupResultScreen}
        options={{headerTitle: t('최애 월드컵')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_SONG_PICK}
        component={SongPickScreen}
        options={{headerTitle: t('노래 뽑기')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_MY_CARD}
        component={MyCardScreen}
        options={{headerTitle: t('내 노래방 카드')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_MBTI}
        component={MbtiScreen}
        options={{headerTitle: t('노래방 MBTI')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_MBTI_RESULT}
        component={MbtiResultScreen}
        options={{headerTitle: t('노래방 MBTI')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_PLAYLIST}
        component={PlaylistScreen}
        options={{headerTitle: t('이번 주 플리')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_MEMBERS}
        component={MembersScreen}
        options={{headerTitle: t('오늘 멤버')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_ROULETTE}
        component={RouletteScreen}
        options={{headerTitle: ''}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_LADDER}
        component={LadderScreen}
        options={{headerTitle: t('사다리')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_DUET}
        component={DuetScreen}
        options={{headerTitle: t('듀엣 짝꿍')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_COMMUNITY}
        component={CommunityScreen}
        options={{headerTitle: t('커뮤니티')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_ROOM_START}
        component={RoomStartScreen}
        options={{headerTitle: t('코노 방')}}
      />
      <Stack.Screen
        name={playgroundStackNavigations.PLAYGROUND_ROOM}
        component={RoomScreen}
        options={{headerTitle: t('코노 방')}}
      />
    </Stack.Navigator>
  );
}

export default PlaygroundStackNavigator;

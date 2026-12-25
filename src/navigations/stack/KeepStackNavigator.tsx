import React from 'react';
import {
  CardStyleInterpolators,
  createStackNavigator,
  TransitionPresets,
  TransitionSpecs,
} from '@react-navigation/stack';
import {designatedColor, keepStackNavigations} from '../../constants';
import {KeepStackParamList} from '../../types';
import KeepScreen from '../../screens/keep/KeepScreen';
import KeepEditScreen from '../../screens/keep/KeepEditScreen';
import {IconButton, NavButton} from '../../components';
import SongScreen from '../../screens/song/SongScreen';
import ArrowLeftIcon from '../../assets/svg/arrowLeft.svg';
import CommentScreen from '../../screens/song/CommentScreen';
import RecommentScreen from '../../screens/song/RecommentScreen';
import DeleteIcon from '../../assets/svg/delete.svg';
import ReportScreen from '../../screens/song/ReportScreen';
import {Platform} from 'react-native';
import RcdRecommendationScreen from '../../screens/recommendation/RcdRecommendationScreen';
import UnknownSongsScreen from '../../screens/keep/UnknownSongsScreen';
import SungAdditionScreen from '../../screens/keep/SungAdditionScreen';
import PublicKeepListScreen from '../../screens/keep/PublicKeepListScreen';
import KeepSongAdditionScreen from '../../screens/keep/KeepAdditionScreen';
import {t} from '../../i18n';

const Stack = createStackNavigator<KeepStackParamList>();

const handleOnPress = (navigation: any) => {
  navigation.push(keepStackNavigations.KEEP_EDIT);
};

function KeepStackNavigator() {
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
        name={keepStackNavigations.KEEP}
        component={KeepScreen}
        options={({navigation, route}) => ({
          headerTitle: t('보관함'), // 헤더 제목을 비움
          // 내 보관함 탭에서만 편집을 보여준다
          headerRight: route.params?.hideEdit
            ? () => null
            : () => (
                <NavButton
                  onPress={() => handleOnPress(navigation)}
                  title={t('편집')}
                />
              ),
          headerLeft: () => null,
        })}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_SONG_DETAIL}
        component={SongScreen}
        options={({navigation}) => ({
          headerTitle: '', //route.params.tag, // 헤더 제목을 tag로 설정
          headerLeft: () => (
            <IconButton
              onPress={() => {
                navigation.goBack();
              }}
              Icon={ArrowLeftIcon}
              size={28}
            />
          ),
        })}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_COMMENT}
        component={CommentScreen}
        options={({navigation}) => ({
          animationEnabled: false,
          headerTitle: t('댓글'), // 헤더 제목을 비움
          headerStyle: {
            backgroundColor: designatedColor.BG, // 헤더 배경색을 검정색으로 설정
          },
          headerTintColor: designatedColor.TEXT, // 헤더 텍스트 색상을 흰색으로 설정
          headerLeft: () => (
            <IconButton
              onPress={() => navigation.goBack()}
              Icon={ArrowLeftIcon}
              size={28}
            />
          ),
        })}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_SONG_ADDITION}
        component={KeepSongAdditionScreen}
        options={() => ({
          headerTitle: t('곡 추가'), // 헤더 제목을 비움
          // headerLeft: ()null,
        })}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_UNKNOWN}
        component={UnknownSongsScreen}
        options={{headerTitle: t('몰라요')}}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_SUNG_ADDITION}
        component={SungAdditionScreen}
        options={{headerTitle: t('부른 곡 적기')}}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_RECOMMENT}
        component={RecommentScreen}
        options={({navigation}) => ({
          animationEnabled: false,
          headerTitle: t('답글'), // 헤더 제목을 비움
          headerTitleAlign: 'center', // 헤더 제목을 중간으로 정렬
          headerTitleStyle: {
            fontSize: 18, // 헤더 글씨 크기를 줄임
          },
          headerLeft: () => null,
          headerRight: () => (
            <IconButton
              onPress={() => navigation.goBack()}
              Icon={DeleteIcon}
              size={24}
            />
          ),
          headerStyle: {
            backgroundColor: designatedColor.BG, // 헤더 배경색을 검정색으로 설정
          },
        })}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_AI_RECOMMENDATION}
        component={RcdRecommendationScreen}
        options={({navigation}) => ({
          headerShown: true,
          headerTitle: "AI's PICK",
          headerLeft: () => (
            <IconButton
              onPress={() => {
                navigation.goBack();
              }}
              Icon={ArrowLeftIcon}
              size={28}
            />
          ),
        })}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_REPORT}
        component={ReportScreen}
        options={({navigation}) => ({
          animationEnabled: false,
          headerTitle: t('신고'), // 헤더 제목을 비움
          headerLeft: () => null,
          headerRight: () => (
            <IconButton
              onPress={() => navigation.goBack()}
              Icon={DeleteIcon}
              size={24}
            />
          ),
          headerStyle: {
            backgroundColor: designatedColor.BG, // 헤더 배경색을 검정색으로 설정
          },
        })}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_PUBLIC_LIST}
        component={PublicKeepListScreen}
        options={{headerTitle: t('공개 보관함')}}
      />
      <Stack.Screen
        name={keepStackNavigations.KEEP_EDIT}
        component={KeepEditScreen}
        options={({navigation}) => ({
          animationEnabled: false,
          headerTitle: t('보관함 편집'), // 헤더 제목을 비움s
          headerTintColor: designatedColor.TEXT, // 헤더 텍스트 색상을 흰색으로 설정
          headerLeft: () => (
            <IconButton
              onPress={() => navigation.goBack()}
              Icon={ArrowLeftIcon}
              size={28}
            />
          ),
          headerRight: () => (
            <NavButton onPress={() => navigation.goBack()} title={t('완료')} />
          ),
        })}
      />
    </Stack.Navigator>
  );
}

export default KeepStackNavigator;

import React from 'react';
import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import {
  homeStackNavigations,
  keepStackNavigations,
  mainTabNavigations,
  playgroundStackNavigations,
  searchStackNavigations,
} from '../../constants';
import {MainTabParamList} from '../../types';
import HomeStackNavigator from '../stack/HomeStackNavigator';
import HomeIcon from '../../assets/svg/tabHome.svg';
import PlaygroundIcon from '../../assets/svg/tabPlay.svg';
import KeepIcon from '../../assets/svg/tabKeep.svg';
import {SvgProps} from 'react-native-svg';
import KeepStackNavigator from '../stack/KeepStackNavigator';
import {getFocusedRouteNameFromRoute} from '@react-navigation/native';
import PlaygroundStackNavigator from '../stack/PlaygroundStackNavigator';
import SearchIcon from '../../assets/svg/tabSearch.svg';
import FloatingTabBar from '../../components/navigation/FloatingTabBar';
import SearchStackNavigator from '../stack/SearchStackNavigator';
import KonoStackNavigator from '../stack/KonoStackNavigator';
import KonoIcon from '../../assets/svg/tabKono.svg';
import useReminderRefresh from '../../hooks/useReminderRefresh';
import {t} from '../../i18n';

const Tab = createBottomTabNavigator<MainTabParamList>();

const getTabBarIcon = (routeName: string): React.FC<SvgProps> | undefined => {
  switch (routeName) {
    case mainTabNavigations.PLAYGROUND:
      return PlaygroundIcon;
    case mainTabNavigations.HOME:
      return HomeIcon;
    case mainTabNavigations.KEEP:
      return KeepIcon;
    case mainTabNavigations.SEARCH:
      return SearchIcon;
    case mainTabNavigations.KONO:
      return KonoIcon;
    default:
      return undefined;
  }
};

const renderTabBar = (props: BottomTabBarProps) => (
  <FloatingTabBar {...props} />
);

const MainTabNavigator = () => {
  useReminderRefresh();
  return (
    <Tab.Navigator
      tabBar={renderTabBar}
      initialRouteName={mainTabNavigations.HOME}
      backBehavior="none"
      screenOptions={({route}) => {
        const routeName = getFocusedRouteNameFromRoute(route) ?? route.name;

        const shouldHideTabBar = () => {
          if (
            routeName === keepStackNavigations.KEEP_COMMENT ||
            routeName === homeStackNavigations.COMMENT ||
            routeName === homeStackNavigations.RECOMMENT ||
            routeName === keepStackNavigations.KEEP_RECOMMENT ||
            routeName === homeStackNavigations.REPORT ||
            routeName === keepStackNavigations.KEEP_REPORT ||
            routeName === homeStackNavigations.RCD_DETAIL ||
            routeName === homeStackNavigations.SONG_DETAIL ||
            routeName === homeStackNavigations.SETTING ||
            routeName === homeStackNavigations.BLACKLIST ||
            routeName === homeStackNavigations.RELEASE_NOTES ||
            routeName === keepStackNavigations.KEEP_SONG_DETAIL ||
            routeName === homeStackNavigations.TAG_DETAIL ||
            // routeName === homeStackNavigations.AI_RECOMMENDATION ||
            routeName === homeStackNavigations.NICKNAME_CHANGE ||
            routeName === homeStackNavigations.AI_LLM ||
            routeName === homeStackNavigations.SIMILAR_SONGS ||
            routeName === searchStackNavigations.SEARCH_SIMILAR_SONGS ||
            routeName === homeStackNavigations.AI_LLM_RESULT ||
            routeName === playgroundStackNavigations.PLAYGROUND_POST_WRITE ||
            routeName === playgroundStackNavigations.PLAYGROUND_POST_DETAIL ||
            routeName === playgroundStackNavigations.PLAYGROUND_POST_REPORT ||
            routeName ===
              playgroundStackNavigations.PLAYGROUND_COMMENT_REPORT ||
            routeName ===
              playgroundStackNavigations.PLAYGROUND_POST_SONG_ADDITION ||
            routeName === playgroundStackNavigations.PLAYGROUND_ROOM ||
            routeName === homeStackNavigations.NEW_SONG ||
            routeName === keepStackNavigations.KEEP_AI_RECOMMENDATION ||
            routeName === searchStackNavigations.SEARCH_SONG_DETAIL ||
            routeName === searchStackNavigations.SEARCH_COMMENT ||
            routeName === searchStackNavigations.SEARCH_RECOMMENT ||
            routeName === searchStackNavigations.SEARCH_REPORT ||
            routeName === searchStackNavigations.SEARCH_FOCUSED ||
            routeName === searchStackNavigations.SEARCH_AI_LLM ||
            routeName === searchStackNavigations.SEARCH_AI_LLM_RESULT ||
            routeName === searchStackNavigations.SEARCH_RCD_DETAIL ||
            routeName === homeStackNavigations.AI_LLM_INFO ||
            routeName === searchStackNavigations.SEARCH_AI_LLM_INFO ||
            routeName === keepStackNavigations.KEEP_SONG_ADDITION ||
            routeName === keepStackNavigations.KEEP_SUNG_ADDITION
          ) {
            return true;
          }
          return false;
        };

        return {
          // 선택된 탭은 아이콘을 옅게 채운다 — 같은 선 아이콘 한 세트로 두 상태를 그린다.
          tabBarIcon: ({color, size, focused}) => {
            const IconComponent = getTabBarIcon(route.name);
            return IconComponent ? (
              <IconComponent
                width={size}
                height={size}
                color={color}
                fill={focused ? color : 'none'}
                fillOpacity={focused ? 0.2 : 0}
                strokeWidth={focused ? 2.2 : 1.8}
              />
            ) : null;
          },
          headerShown: false,
          // FloatingTabBar가 display:'none'을 보고 숨는다.
          tabBarStyle: shouldHideTabBar() ? {display: 'none'} : undefined,
        };
      }}>
      <Tab.Screen
        name={mainTabNavigations.HOME}
        options={{title: t('홈')}}
        component={HomeStackNavigator}
      />

      <Tab.Screen
        name={mainTabNavigations.SEARCH}
        options={{title: t('탐색')}}
        // component={HomeStackNavigator}
        component={SearchStackNavigator}
      />
      <Tab.Screen
        name={mainTabNavigations.KONO}
        options={{title: t('코노지도')}}
        component={KonoStackNavigator}
      />
      <Tab.Screen
        name={mainTabNavigations.KEEP}
        options={{title: t('보관함')}}
        component={KeepStackNavigator}
      />
      <Tab.Screen
        name={mainTabNavigations.PLAYGROUND}
        options={{title: t('놀이터')}}
        component={PlaygroundStackNavigator}
      />
    </Tab.Navigator>
  );
};

export default MainTabNavigator;

import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {appStackNavigations} from '../../constants';
import SplashScreen from '../../screens/splash/SplashScreen';
import MainTabNavigator from '../tab/MainTabNavigator';
import {AppStackParamList} from '../../types';
import LoginScreen from '../../screens/auth/LoginScreen';
import EmailLoginScreen from '../../screens/auth/EmailLoginScreen';
import TermsScreen from '../../screens/auth/TermsScreen';
import OnboardingScreen from '../../screens/auth/OnboardingScreen';

const Stack = createStackNavigator<AppStackParamList>();

function AppStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        // ...TransitionPresets.FadeFromBottomAndroid, // iOS 스타일의 슬라이드 애니메이션
        animation: 'none',
      }}>
      <Stack.Screen
        name={appStackNavigations.SPLASH}
        component={SplashScreen}
      />
      <Stack.Screen
        name={appStackNavigations.MAIN}
        component={MainTabNavigator}
      />
      {/* 머리줄과 닫기·뒤로는 TermsScreen이 단계에 맞춰 그린다. */}
      <Stack.Screen name={appStackNavigations.TERMS} component={TermsScreen} />
      <Stack.Screen
        name={appStackNavigations.ONBOARDING}
        component={OnboardingScreen}
      />
      <Stack.Screen name={appStackNavigations.LOGIN} component={LoginScreen} />
      <Stack.Screen
        name={appStackNavigations.EMAIL_LOGIN}
        component={EmailLoginScreen}
      />
    </Stack.Navigator>
  );
}

export default AppStackNavigator;

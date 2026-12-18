import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {konoStackNavigations} from '../../constants';
import {KonoStackParamList} from '../../types';
import KonoMapScreen from '../../screens/kono/KonoMapScreen';

const Stack = createStackNavigator<KonoStackParamList>();

function KonoStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen
        name={konoStackNavigations.KONO_MAP}
        component={KonoMapScreen}
      />
    </Stack.Navigator>
  );
}

export default KonoStackNavigator;

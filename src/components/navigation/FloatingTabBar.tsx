import React, {useEffect, useState} from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';

const HEIGHT = 64;
// 색은 렌더할 때 읽는다 — 화면 모드를 바꾸면 designatedColor 값이 바뀌고 앱이 다시 그려진다.

// 바닥에서 떠 있는 캡슐 탭바(스톡독 FloatingTabBar 참고). 화면 위에 겹치지 않고 자리를 차지해서
// 탭 화면마다 아래 여백을 따로 둘 필요가 없다.
const FloatingTabBar = ({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();
  const keyboardOpen = useAndroidKeyboardOpen();
  const focusedKey = state.routes[state.index]?.key;
  const focusedStyle = StyleSheet.flatten(
    descriptors[focusedKey]?.options.tabBarStyle,
  ) as {display?: string} | undefined;

  // 댓글·상세 같은 화면은 MainTabNavigator가 tabBarStyle.display='none'으로 숨긴다.
  if (focusedStyle?.display === 'none' || keyboardOpen) {
    return null;
  }

  return (
    <View
      style={[
        styles.wrap,
        {backgroundColor: designatedColor.BG, paddingBottom: insets.bottom + 8},
      ]}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: designatedColor.SURFACE,
            borderColor: designatedColor.LINE_STRONG,
          },
        ]}
        accessibilityRole="tablist">
        {state.routes.map(route => {
          const {options} = descriptors[route.key];
          const focused = route.key === focusedKey;
          const color = focused
            ? designatedColor.ACCENT
            : designatedColor.TEXT_MUTED;
          const label =
            typeof options.title === 'string' ? options.title : route.name;
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={() =>
                navigation.emit({type: 'tabLongPress', target: route.key})
              }
              accessibilityRole="tab"
              accessibilityState={{selected: focused}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              style={[
                styles.tab,
                focused && {backgroundColor: `${designatedColor.ACCENT}26`},
              ]}>
              {options.tabBarIcon?.({focused, color, size: 22})}
              <Text
                style={[styles.label, {color}, focused && styles.labelSelected]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

// 안드로이드는 키보드가 바를 밀어 올려 입력창을 가린다 — 기존 tabBarHideOnKeyboard와 같게 숨긴다.
const useAndroidKeyboardOpen = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'ios') {
      return;
    }
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
};

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  bar: {
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 6},
    elevation: 10,
  },
  tab: {
    flex: 1,
    height: HEIGHT - 14,
    marginHorizontal: 2,
    borderRadius: (HEIGHT - 14) / 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: {fontSize: 11, fontWeight: '500'},
  labelSelected: {fontWeight: '700'},
});

export default FloatingTabBar;

import React from 'react';
import {Animated, View} from 'react-native';
import Svg, {Circle, G, Path, Text as SvgText} from 'react-native-svg';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {wheelLabel, wheelTextWidth} from '../../utils/party';
import {getLang} from '../../i18n';

// 밝은 조각 + 진한 글자: 라이트·다크 어디서나 같은 대비
export const SLICES = [
  '#AFA9EC',
  '#F0997B',
  '#5DCAA5',
  '#FAC775',
  '#ED93B1',
  '#85B7EB',
  '#97C459',
  '#F09595',
];
export const INK = '#1A1A1A';

const point = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
};

// 조각 i는 위에서 시계 방향 [i·seg, (i+1)·seg). rotation(도)은 바깥에서 굴린다.
export const Wheel = ({
  items,
  rotation,
  size,
}: {
  items: string[];
  rotation: Animated.Value;
  size: number;
}) => {
  const seg = 360 / Math.max(items.length, 1);
  const spin = rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });
  return (
    <View style={tw`items-center`}>
      <Animated.View
        style={{width: size, height: size, transform: [{rotate: spin}]}}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          {items.length === 1 ? (
            <Circle cx={100} cy={100} r={96} fill={SLICES[0]} />
          ) : (
            items.map((it, i) => {
              const [x1, y1] = point(96, i * seg);
              const [x2, y2] = point(96, (i + 1) * seg);
              const large = seg > 180 ? 1 : 0;
              return (
                <Path
                  key={`${it}-${i}`}
                  d={`M100 100 L${x1} ${y1} A96 96 0 ${large} 1 ${x2} ${y2} Z`}
                  fill={SLICES[i % SLICES.length]}
                  // 9칸 이상이면 같은 색이 이웃하므로 경계선으로 나눈다
                  stroke={designatedColor.BACKGROUND}
                  strokeWidth={1.5}
                />
              );
            })
          )}
          {items.map((it, i) => {
            const mid = i * seg + seg / 2;
            const [x, y] = point(57, mid);
            const lines = wheelLabel(it);
            const longest = Math.max(...lines.map(wheelTextWidth));
            // 반지름 방향 길이(약 70)와 칸 너비(현) 둘 다에 들어가는 크기
            const chord =
              2 * 57 * Math.sin((Math.min(seg, 180) * Math.PI) / 360);
            const fs = Math.min(
              getLang() === 'ko' ? 13 : 10.5, // 줄이 길면 칸이 좁은 안쪽에서 선에 걸린다
              70 / longest,
              chord / (lines.length * 1.25),
            );
            // 글자는 반지름을 따라 눕히고, 왼쪽 절반은 뒤집어 거꾸로 읽히지 않게
            const turn = mid - 90 + (mid > 180 ? 180 : 0);
            return (
              <G key={`t-${it}-${i}`} rotation={turn} origin={`${x}, ${y}`}>
                {lines.map((l, k) => (
                  <SvgText
                    key={l}
                    x={x}
                    y={y + fs * 0.35 + (k - (lines.length - 1) / 2) * fs * 1.2}
                    fill={INK}
                    fontSize={fs}
                    fontWeight="bold"
                    textAnchor="middle">
                    {l}
                  </SvgText>
                ))}
              </G>
            );
          })}
          <Circle cx={100} cy={100} r={14} fill={designatedColor.SURFACE} />
        </Svg>
      </Animated.View>
      <View
        style={[
          tw`absolute top-[-6px] w-0 h-0`,
          {
            borderLeftWidth: 12,
            borderRightWidth: 12,
            borderTopWidth: 22,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderTopColor: designatedColor.TEXT,
          },
        ]}
      />
    </View>
  );
};

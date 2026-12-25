import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ScrollView,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {Line, Polyline} from 'react-native-svg';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {maybeShowInterstitial} from '../../components/ads/interstitial';
import {NeedMembers, PartyButton} from '../../components/module/PartyButton';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import usePartyStore from '../../store/usePartyStore';
import {ladderPath, ladderRungs} from '../../utils/party';
import {logButtonClick} from '../../utils';
import {PlaygroundStackParamList} from '../../types';
import {t} from '../../i18n';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_LADDER
>;

const ROWS = 10;
const H = 300;
const PATHS = [
  '#E24B4A',
  '#378ADD',
  '#1D9E75',
  '#BA7517',
  '#D4537E',
  '#7F77DD',
];

function LadderScreen({navigation, route}: Props) {
  const members = usePartyStore(s => s.members);
  const {width} = useWindowDimensions();
  const [seed, setSeed] = useState(0);
  const [shown, setShown] = useState<string[]>([]);

  // 멤버나 seed가 바뀌면 새 사다리 + 당첨 칸
  const {rungs, win} = useMemo(
    () => ({
      rungs: ladderRungs(members.length, ROWS, Math.random),
      win: Math.min(
        Math.floor(Math.random() * members.length),
        members.length - 1,
      ),
    }),
    [members, seed],
  );
  useEffect(() => setShown([]), [rungs]);
  const hasShown = useRef(false);
  hasShown.current = shown.length > 0;
  // 결과를 연 뒤 화면을 떠날 때만 전면 광고
  useEffect(
    () =>
      navigation.addListener('beforeRemove', () => {
        if (hasShown.current) {
          maybeShowInterstitial();
        }
      }),
    [navigation],
  );

  if (members.length < 2) {
    return (
      <View style={tw`flex-1 px-4 bg-[${designatedColor.BACKGROUND}]`}>
        <NeedMembers
          onAdd={() =>
            navigation.push(playgroundStackNavigations.PLAYGROUND_MEMBERS)
          }
        />
      </View>
    );
  }

  const w = Math.min(width - 32, 420);
  const gap = w / members.length;
  const x = (c: number) => gap * c + gap / 2;
  const y = (r: number) => ((r + 1) * H) / (ROWS + 1);
  const label = (end: number) => (end === win ? t('당첨') : t('통과'));
  const result = (m: string) =>
    label(ladderPath(rungs, members.indexOf(m)).end);
  const points = (start: number) => {
    const {cols} = ladderPath(rungs, start);
    const p = [`${x(start)},0`];
    rungs.forEach((_, k) =>
      p.push(`${x(cols[k])},${y(k)}`, `${x(cols[k + 1])},${y(k)}`),
    );
    p.push(`${x(cols[cols.length - 1])},${H}`);
    return p.join(' ');
  };
  const reveal = (m: string) => {
    logButtonClick('ladder_reveal');
    setShown(s => (s.includes(m) ? s : [...s, m]));
  };

  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}
      contentContainerStyle={tw`px-4 pb-12`}>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-[24px] font-bold mt-4`}>
        {t('사다리')}
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
        {t('이름을 누르면 길이 내려가요. 당첨은 한 명!')}
      </CustomText>

      <View style={[tw`mt-6 self-center`, {width: w}]}>
        <View style={tw`flex-row`}>
          {members.map((m, i) => (
            <TouchableOpacity
              key={m}
              onPress={() => reveal(m)}
              accessibilityRole="button"
              accessibilityLabel={t('{m} 결과 보기', {m})}
              style={[tw`items-center`, {width: gap}]}>
              <View
                style={tw`min-h-[36px] px-2 rounded-full justify-center bg-[${
                  shown.includes(m)
                    ? PATHS[i % PATHS.length]
                    : designatedColor.SURFACE
                }]`}>
                <CustomText
                  numberOfLines={1}
                  style={tw`text-[13px] font-bold text-[${
                    shown.includes(m) ? '#FFFFFF' : designatedColor.TEXT
                  }]`}>
                  {m}
                </CustomText>
              </View>
            </TouchableOpacity>
          ))}
        </View>
        <Svg width={w} height={H} style={tw`mt-2`}>
          {members.map((m, i) => (
            <Line
              key={m}
              x1={x(i)}
              y1={0}
              x2={x(i)}
              y2={H}
              stroke={designatedColor.TEXT_MUTED}
              strokeWidth={3}
            />
          ))}
          {rungs.flatMap((row, k) =>
            row.map((on, i) =>
              on ? (
                <Line
                  key={`${k}-${i}`}
                  x1={x(i)}
                  y1={y(k)}
                  x2={x(i + 1)}
                  y2={y(k)}
                  stroke={designatedColor.TEXT_MUTED}
                  strokeWidth={3}
                />
              ) : null,
            ),
          )}
          {shown.map(m => {
            const i = members.indexOf(m);
            return (
              <Polyline
                key={`p-${m}`}
                points={points(i)}
                fill="none"
                stroke={PATHS[i % PATHS.length]}
                strokeWidth={5}
                strokeLinejoin="round"
              />
            );
          })}
        </Svg>
        <View style={tw`flex-row mt-2`}>
          {members.map((m, c) => {
            const open = shown.some(
              s => ladderPath(rungs, members.indexOf(s)).end === c,
            );
            return (
              <View key={m} style={[tw`items-center`, {width: gap}]}>
                <View
                  style={tw`min-h-[36px] px-2 rounded-[10px] justify-center bg-[${
                    open && c === win
                      ? designatedColor.ACCENT
                      : designatedColor.SURFACE
                  }]`}>
                  <CustomText
                    style={tw`text-[13px] font-bold text-[${
                      open && c === win
                        ? designatedColor.ON_ACCENT
                        : designatedColor.TEXT_MUTED
                    }]`}>
                    {open ? label(c) : '?'}
                  </CustomText>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {shown.length > 0 ? (
        <View
          style={tw`mt-6 rounded-[16px] p-4 bg-[${designatedColor.SURFACE}]`}>
          {shown.map(m => (
            <CustomText
              key={m}
              style={tw`text-[${designatedColor.TEXT}] text-[16px] py-1`}>
              {`${m} → ${result(m)}`}
            </CustomText>
          ))}
        </View>
      ) : null}

      <PartyButton
        label={t('전체 결과')}
        onPress={() => setShown(members)}
        primary
      />
      <PartyButton label={t('새 사다리')} onPress={() => setSeed(s => s + 1)} />
    </ScrollView>
  );
}

export default LadderScreen;

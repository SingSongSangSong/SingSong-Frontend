import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {maybeShowInterstitial} from '../../components/ads/interstitial';
import {Wheel} from '../../components/module/Wheel';
import {NeedMembers, PartyButton} from '../../components/module/PartyButton';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import usePartyStore from '../../store/usePartyStore';
import {PENALTIES, TOPICS, maxItemLen, wheelTurn} from '../../utils/party';
import {logButtonClick} from '../../utils';
import {PickGenre, PlaygroundStackParamList} from '../../types';
import {msg, t} from '../../i18n';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_ROULETTE
>;

const SPIN_MS = 3200;
const TITLES = {
  order: [
    msg('누가 먼저 부를래?'),
    msg('한 번 나온 사람은 빠지고, 오늘 순서가 완성돼요'),
  ],
  penalty: [msg('벌칙 룰렛'), msg('점수 꼴찌는 돌리기')],
  topic: [msg('다음 곡 주제'), msg('나온 주제로 다 같이 한 곡씩')],
} as const;
// 주제 → 노래 뽑기 장르 (없는 주제는 버튼을 안 보여줌)
const TOPIC_GENRE: Record<string, PickGenre> = {
  발라드: 'ballad',
  '신나는 댄스': 'dance',
  듀엣곡: 'duet',
  '고음 도전': 'high',
  '랩 있는 곡': 'hiphop',
  트로트: 'trot',
};

function RouletteScreen({navigation, route}: Props) {
  const {mode} = route.params;
  const members = usePartyStore(s => s.members);
  const {width} = useWindowDimensions();
  const [custom, setCustom] = useState<string[]>(
    mode === 'penalty' ? PENALTIES : TOPICS,
  );
  const [order, setOrder] = useState<string[]>([]);
  const [result, setResult] = useState<string | null>(null);
  const hadResult = useRef(false);
  if (result) {
    hadResult.current = true;
  }
  const [spinning, setSpinning] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  // 결과를 본 뒤 화면을 떠날 때만 전면 광고(다시 돌리기는 떠나는 게 아님)
  useEffect(
    () =>
      navigation.addListener('beforeRemove', () => {
        if (hadResult.current) {
          maybeShowInterstitial();
        }
      }),
    [navigation],
  );
  const rotation = useRef(new Animated.Value(0)).current;
  const angle = useRef(0);

  // 멤버가 게임 중에 바뀌어도 순서가 막히지 않게, 지금 멤버 기준으로 매번 다시 계산한다
  const chosen = order.filter(m => members.includes(m));
  const rest = members.filter(m => !chosen.includes(m));
  const lineup =
    chosen.length && rest.length === 1 ? [...chosen, rest[0]] : chosen;
  const items = mode === 'order' ? rest : custom;
  const [title, sub] = TITLES[mode];
  // 항목은 한국어 그대로 들고 있고(장르를 찾는 열쇠) 보일 때만 옮긴다. 사람 이름은 옮기지 않는다
  const show = (item: string) => (mode === 'order' ? item : t(item));

  const spin = () => {
    if (spinning || items.length < (mode === 'order' ? 2 : 1)) {
      return;
    }
    logButtonClick(`roulette_${mode}`);
    const win = Math.min(
      Math.floor(Math.random() * items.length),
      items.length - 1,
    );
    const picked = items[win];
    angle.current = wheelTurn(items.length, win, angle.current);
    setSpinning(true);
    setResult(null);
    Animated.timing(rotation, {
      toValue: angle.current,
      duration: SPIN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setSpinning(false);
      setResult(picked);
      if (mode === 'order') {
        setOrder(o => [...o, picked]);
      }
    });
  };

  const reset = () => {
    setOrder([]);
    setResult(null);
  };

  const addCustom = () => {
    const n = draft.trim();
    if (!spinning && n && !custom.includes(n) && custom.length < 12) {
      setCustom([...custom, n]);
      setDraft('');
      inputRef.current?.clear(); // iOS 한글 입력은 state만 비우면 글자가 남는다
    }
  };

  const done = mode === 'order' && chosen.length > 0 && rest.length < 2;
  // 결과가 보이는 동안은 방금 뽑힌 사람도 원판에 남겨 포인터가 그 칸을 가리키게 한다
  const wheelItems =
    mode === 'order' && result
      ? members.filter(m => !chosen.includes(m) || m === result)
      : items;

  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}
      contentContainerStyle={tw`px-4 pb-12`}
      keyboardShouldPersistTaps="handled">
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-[24px] font-bold mt-4`}>
        {t(title)}
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
        {t(sub)}
      </CustomText>

      {mode === 'order' && members.length < 2 ? (
        <NeedMembers
          onAdd={() =>
            navigation.push(playgroundStackNavigations.PLAYGROUND_MEMBERS)
          }
        />
      ) : (
        <>
          <View style={tw`mt-8`}>
            <Wheel
              items={wheelItems.map(show)}
              rotation={rotation}
              size={Math.min(width - 64, 320)}
            />
          </View>

          <View style={tw`min-h-[72px] items-center justify-center mt-4`}>
            {result && !spinning ? (
              <CustomText
                style={tw`text-[${designatedColor.ACCENT}] text-[28px] font-bold text-center`}>
                {mode === 'order'
                  ? t('{n}번 {name}', {
                      n: lineup.indexOf(result) + 1,
                      name: result,
                    })
                  : show(result)}
              </CustomText>
            ) : null}
          </View>

          {mode === 'order' && lineup.length > 0 ? (
            <View
              style={tw`rounded-[16px] p-4 bg-[${designatedColor.SURFACE}]`}>
              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mb-1`}>
                {t('오늘 순서')}
              </CustomText>
              {lineup.map((m, i) => (
                <CustomText
                  key={m}
                  style={tw`text-[${designatedColor.TEXT}] text-[16px] py-1`}>
                  {t('{n}번 {name}', {n: i + 1, name: m})}
                </CustomText>
              ))}
            </View>
          ) : null}

          {done ? (
            <PartyButton label={t('처음부터')} onPress={reset} primary />
          ) : (
            <PartyButton
              label={spinning ? t('돌아가는 중…') : t('돌리기')}
              onPress={spin}
              primary
              disabled={spinning}
            />
          )}

          {mode === 'topic' && result && !spinning && TOPIC_GENRE[result] ? (
            <PartyButton
              label={t('이 주제로 노래 뽑기')}
              onPress={() =>
                navigation.push(
                  playgroundStackNavigations.PLAYGROUND_SONG_PICK,
                  {
                    genre: TOPIC_GENRE[result],
                  },
                )
              }
            />
          ) : null}

          {mode === 'order' ? (
            <PartyButton
              label={t('멤버 바꾸기')}
              disabled={spinning}
              onPress={() =>
                navigation.push(playgroundStackNavigations.PLAYGROUND_MEMBERS)
              }
            />
          ) : (
            <View style={tw`mt-6`}>
              <View style={tw`flex-row items-center`}>
                <TextInput
                  ref={inputRef}
                  value={draft}
                  blurOnSubmit={false}
                  onChangeText={setDraft}
                  onSubmitEditing={addCustom}
                  placeholder={
                    mode === 'penalty' ? t('우리만의 벌칙') : t('우리만의 주제')
                  }
                  placeholderTextColor={designatedColor.TEXT_MUTED}
                  maxLength={maxItemLen()}
                  accessibilityLabel={t('항목')}
                  style={tw`flex-1 min-h-[44px] rounded-[12px] px-4 text-[${designatedColor.TEXT}] bg-[${designatedColor.SURFACE}]`}
                />
                <TouchableOpacity
                  onPress={addCustom}
                  accessibilityRole="button"
                  accessibilityLabel={t('추가')}
                  style={tw`ml-2 min-h-[44px] px-4 rounded-[12px] items-center justify-center bg-[${designatedColor.SURFACE}]`}>
                  <CustomText
                    style={tw`text-[${designatedColor.TEXT}] font-bold`}>
                    {t('추가')}
                  </CustomText>
                </TouchableOpacity>
              </View>
              <View style={tw`flex-row flex-wrap mt-3`}>
                {custom.map(c => (
                  <TouchableOpacity
                    key={c}
                    onPress={() =>
                      !spinning &&
                      custom.length > 2 &&
                      setCustom(custom.filter(x => x !== c))
                    }
                    accessibilityRole="button"
                    accessibilityLabel={t('{name} 빼기', {name: show(c)})}
                    style={tw`min-h-[36px] justify-center px-3 rounded-full mr-2 mb-2 bg-[${designatedColor.SURFACE}]`}>
                    <CustomText
                      style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
                      {`${show(c)}  ✕`}
                    </CustomText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

export default RouletteScreen;

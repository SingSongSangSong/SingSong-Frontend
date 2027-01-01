import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import tw from 'twrnc';
import ArrowLeftIcon from '../../assets/svg/arrowLeft.svg';
import DeleteIcon from '../../assets/svg/delete.svg';
import ChoiceChip from '../../components/button/ChoiceChip';
import KindChips from '../../components/module/KindChips';
import CustomText from '../../components/text/CustomText';
import {
  appStackNavigations,
  designatedColor,
  mainTabNavigations,
  searchStackNavigations,
  SongKind,
  TASTE_TAGS,
} from '../../constants';
import useFirstSongs from '../../hooks/useFirstSongs';
import usePreference from '../../hooks/usePreference';
import {useSongKinds, useSongKindsStore} from '../../store/useSongKindsStore';
import {AppStackParamList} from '../../types';
import type {SingGender} from '../../types/userInfo';
import {addFirstSongs} from '../../utils/keepActions';
import {showToast} from '../../utils/toast';
import {getLang, msg, t} from '../../i18n';
import {SongName} from '../../hooks/useSongName';

type Props = StackScreenProps<
  AppStackParamList,
  typeof appStackNavigations.ONBOARDING
>;

const MAX_TAGS = 3;
const GENDERS: {key: SingGender; label: string}[] = [
  {key: 'male', label: msg('남자 노래')},
  {key: 'female', label: msg('여자 노래')},
  {key: 'any', label: msg('상관없음')},
];
// 처음 온 사람이 바로 고를 만한 것만. 전체는 홈 "취향 바꾸기"에 있다.
const FIRST_TAGS = [
  'ballads',
  'dance',
  'breakup',
  'hiphop',
  'rnb',
  'band',
  'classics',
  'ssum',
  'pop',
  'jpop',
].flatMap(key => TASTE_TAGS.filter(tag => tag.key === key));

const GOALS = [
  {
    key: 'kono',
    label: msg('코노예요'),
    hint: msg('부를 노래 번호 보기'),
    tab: mainTabNavigations.HOME,
  },
  {
    key: 'friends',
    label: msg('친구랑 있어요'),
    hint: msg('같이 곡 고르고 게임하기'),
    tab: mainTabNavigations.PLAYGROUND,
  },
  {
    key: 'map',
    label: msg('코노 찾는 중이에요'),
    hint: msg('근처 코노 지도 열기'),
    tab: mainTabNavigations.KONO,
  },
  {
    key: 'browse',
    label: msg('그냥 둘러볼게요'),
    hint: msg('홈부터 보기'),
    tab: mainTabNavigations.HOME,
  },
];

const TITLES: Record<number, [string, string]> = {
  1: [msg('어떤 노래 자주 불러요?'), msg('고르면 부를 노래를 골라 드려요')],
  2: [
    msg('부를 줄 아는 노래를 골라요'),
    msg('보관함에 담아 두면 코노에서 번호를 바로 볼 수 있어요'),
  ],
  3: [msg('지금 뭐 할까요?'), msg('고르면 바로 열어 드려요')],
};

// 한국어가 아니면 취향 대신 부르고 싶은 노래 종류를 묻는다
const KIND_TITLE: [string, string] = [
  msg('무슨 노래를 부르고 싶어요?'),
  msg('여러 개 골라도 돼요'),
];

// 처음 들어온 사람: 취향 → 첫 곡 담기 → 지금 할 일. 홈 카드에서 열면 곡 담기만 한다.
function OnboardingScreen({navigation, route}: Props) {
  const {from} = route.params;
  const fromHome = from === 'home';
  const foreign = getLang() !== 'ko';
  const insets = useSafeAreaInsets();
  const {save} = usePreference();
  const [step, setStep] = useState(fromHome ? 2 : 1);
  const [gender, setGender] = useState<SingGender>();
  const [tags, setTags] = useState<string[]>([]);
  const savedKinds = useSongKinds();
  const [kinds, setKinds] = useState(savedKinds);
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false); // 다시 그려지기 전에 두 번 눌러도 한 번만
  const {songs, loading, more} = useFirstSongs(step === 2);
  const noSongs = !loading && songs.length === 0 && picked.length === 0;

  const track = (action: string, extra?: object) =>
    amplitude.track('onboarding_step', {from, step, action, ...extra});

  const next = () => (fromHome ? navigation.goBack() : setStep(step + 1));

  const openMain = (
    screen: (typeof mainTabNavigations)[keyof typeof mainTabNavigations],
  ) => navigation.replace(appStackNavigations.MAIN, {screen});

  const openSearch = () =>
    navigation.replace(appStackNavigations.MAIN, {
      screen: mainTabNavigations.SEARCH,
      params: {
        screen: searchStackNavigations.SEARCH_FOCUSED,
        initial: false, // 뒤로가기가 검색 탭으로 돌아오게
        params: {keyword: ''},
      },
    });

  // 취향은 답한 것으로만 남긴다. 안 그러면 홈과 AI가 취향을 다시 묻는다
  const saveKinds = async (chosen: SongKind[]) => {
    await Promise.all([
      useSongKindsStore.getState().setKinds(chosen),
      save({vocalRange: null, preferEasy: null}),
    ]);
  };

  const once = async (work: () => Promise<void>) => {
    if (saving.current) {
      return;
    }
    saving.current = true;
    setBusy(true);
    try {
      await work();
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const saveTaste = () =>
    once(async () => {
      if (foreign) {
        track('next', {kinds});
        await saveKinds(kinds);
        next();
        return;
      }
      track('next', {tags});
      // 저장이 안 돼도 곡은 인기차트로 고를 수 있어 넘어간다
      await save({
        vocalRange: null,
        preferEasy: null,
        tags,
        singGender: gender,
      });
      next();
    });

  const saveSongs = () =>
    once(async () => {
      const count = picked.length;
      if (count > 0) {
        try {
          if (!(await addFirstSongs(picked))) {
            return; // 로그인 창을 닫았다: 고른 곡 그대로 둔다
          }
          track('next', {count});
        } catch {
          track('next', {count});
          if (fromHome) {
            showToast(t('담지 못했어요. 잠시 후 다시 시도해 주세요'));
            return;
          }
          setPicked([]);
          showToast(t('담지 못했어요. 홈에서 다시 담을 수 있어요'));
          next();
          return;
        }
        showToast(t('보관함에 {n}곡 담았어요', {n: count}));
      } else {
        track('next', {count});
      }
      next();
    });

  const skip = () => {
    if (!saving.current) {
      track('skip');
      if (step === 2) {
        setPicked([]); // 고르기만 하고 안 담은 곡
      } else if (foreign) {
        setKinds(savedKinds);
        saveKinds(savedKinds);
      }
      next();
    }
  };

  useEffect(() => {
    if (fromHome || step === 1) {
      return; // 기본 동작: 홈으로 돌아가기, 첫 단계는 앱 나가기
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!navigation.isFocused()) {
        return false; // 위에 뜬 로그인 창이 닫히게
      }
      if (saving.current) {
        return true;
      }
      if (step === 2) {
        setStep(1);
      } else {
        openMain(mainTabNavigations.HOME);
      }
      return true;
    });
    return () => sub.remove();
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps -- 단계가 바뀔 때만 다시 단다

  const [title, subtitle] = foreign && step === 1 ? KIND_TITLE : TITLES[step];
  const ctaDisabled =
    busy ||
    (step === 1
      ? foreign
        ? kinds.length === 0
        : !gender && tags.length === 0
      : picked.length === 0 && !noSongs);
  const ctaLabel =
    step === 1
      ? t('다음')
      : picked.length > 0
      ? t('{n}곡 담기', {n: picked.length})
      : noSongs
      ? fromHome
        ? t('닫기')
        : t('다음')
      : t('노래를 골라 주세요');

  return (
    <View
      style={[tw`flex-1 bg-[${designatedColor.BG}]`, {paddingTop: insets.top}]}>
      <View style={tw`h-[52px] px-3 flex-row items-center justify-between`}>
        {step === 2 ? (
          <TouchableOpacity
            style={tw`p-2`}
            accessibilityRole="button"
            accessibilityLabel={
              fromHome ? t('닫기') : t('취향 고르기로 돌아가기')
            }
            disabled={busy}
            onPress={fromHome ? skip : () => setStep(1)}>
            {fromHome ? (
              <DeleteIcon color={designatedColor.TEXT} />
            ) : (
              <ArrowLeftIcon color={designatedColor.TEXT} />
            )}
          </TouchableOpacity>
        ) : (
          <View />
        )}
        {!fromHome && step < 3 && (
          <TouchableOpacity
            style={tw`p-2`}
            accessibilityRole="button"
            accessibilityLabel={t('건너뛰기')}
            disabled={busy}
            onPress={skip}>
            <CustomText
              style={tw`text-[15px] text-[${designatedColor.TEXT_MUTED}]`}>
              {t('건너뛰기')}
            </CustomText>
          </TouchableOpacity>
        )}
      </View>
      {!fromHome && (
        <View
          style={tw`flex-row px-6 gap-1.5`}
          accessible
          accessibilityLabel={t('3단계 중 {step}단계', {step})}>
          {[1, 2, 3].map(n => (
            <View
              key={n}
              style={tw`flex-1 h-1 rounded-full bg-[${
                n <= step ? designatedColor.ACCENT : designatedColor.LINE
              }]`}
            />
          ))}
        </View>
      )}

      <ScrollView
        key={step}
        style={tw`flex-1`}
        contentContainerStyle={tw`px-6 pt-8 pb-6`}>
        <CustomText
          accessibilityRole="header"
          style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold`}>
          {t(title)}
        </CustomText>
        <CustomText
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[14px] mt-2`}>
          {t(subtitle)}
        </CustomText>

        {step === 1 && foreign && (
          <View style={tw`mt-8`}>
            <KindChips selected={kinds} onChange={setKinds} />
          </View>
        )}

        {step === 1 && !foreign && (
          <>
            <View style={tw`flex-row flex-wrap gap-2 mt-8`}>
              {GENDERS.map(({key, label}) => (
                <ChoiceChip
                  key={key}
                  label={t(label)}
                  selected={gender === key}
                  onPress={() => setGender(gender === key ? undefined : key)}
                />
              ))}
            </View>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-8 mb-3`}>
              {t('좋아하는 분위기 (3개까지)')}
            </CustomText>
            <View style={tw`flex-row flex-wrap gap-2`}>
              {FIRST_TAGS.map(({key, label}) => (
                <ChoiceChip
                  key={key}
                  label={t(label)}
                  selected={tags.includes(key)}
                  onPress={() =>
                    setTags(cur =>
                      cur.includes(key)
                        ? cur.filter(k => k !== key)
                        : cur.length < MAX_TAGS
                        ? [...cur, key]
                        : cur,
                    )
                  }
                />
              ))}
            </View>
          </>
        )}

        {step === 2 && (
          <View style={tw`mt-5`}>
            {loading ? (
              <ActivityIndicator
                style={tw`my-16`}
                size="large"
                color={designatedColor.ACCENT}
              />
            ) : songs.length === 0 ? (
              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[15px] text-center my-16`}>
                {t('노래를 불러오지 못했어요')}
              </CustomText>
            ) : (
              songs.map(song => {
                const selected = picked.includes(song.songId);
                return (
                  <SongName key={song.songId} song={song}>
                    {({title, sub, lines}) => (
                      <TouchableOpacity
                        accessibilityRole="checkbox"
                        accessibilityLabel={`${title} ${sub}`}
                        accessibilityState={{checked: selected}}
                        activeOpacity={0.8}
                        onPress={() =>
                          setPicked(cur =>
                            cur.includes(song.songId)
                              ? cur.filter(id => id !== song.songId)
                              : [...cur, song.songId],
                          )
                        }
                        style={tw`flex-row items-center py-2`}>
                        {song.album ? (
                          <Image
                            source={{uri: song.album}}
                            style={tw`w-[48px] h-[48px] rounded-[10px]`}
                          />
                        ) : (
                          <View
                            style={tw`w-[48px] h-[48px] rounded-[10px] bg-[${designatedColor.SURFACE}]`}
                          />
                        )}
                        <View style={tw`flex-1 min-w-0 mx-3`}>
                          <CustomText
                            numberOfLines={1}
                            style={tw`text-[16px] font-bold text-[${designatedColor.TEXT}]`}>
                            {title}
                          </CustomText>
                          <CustomText
                            numberOfLines={lines}
                            style={tw`mt-0.5 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
                            {sub}
                          </CustomText>
                        </View>
                        <View
                          style={tw`w-[28px] h-[28px] rounded-full items-center justify-center ${
                            selected
                              ? `bg-[${designatedColor.ACCENT}]`
                              : `border-[1.5px] border-[${designatedColor.LINE_STRONG}]`
                          }`}>
                          {selected && (
                            <CustomText
                              style={tw`text-[15px] font-bold text-[${designatedColor.ON_ACCENT}]`}>
                              ✓
                            </CustomText>
                          )}
                        </View>
                      </TouchableOpacity>
                    )}
                  </SongName>
                );
              })
            )}
            {!loading && songs.length > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('다른 곡 보기')}
                onPress={more}
                style={tw`self-center min-h-[44px] px-4 mt-2 justify-center`}>
                <CustomText
                  style={tw`text-[15px] text-[${designatedColor.ACCENT}]`}>
                  {t('다른 곡 보기')}
                </CustomText>
              </TouchableOpacity>
            )}
          </View>
        )}

        {step === 3 && (
          <View style={tw`mt-8 gap-3`}>
            {GOALS.map(({key, label, hint, tab}) => (
              <TouchableOpacity
                key={key}
                accessibilityRole="button"
                accessibilityLabel={t(label)}
                accessibilityHint={t(hint)}
                activeOpacity={0.8}
                onPress={() => {
                  track(key);
                  if (foreign && key === 'kono' && picked.length === 0) {
                    openSearch();
                    return;
                  }
                  // 방금 담은 곡 번호가 바로 보이게
                  openMain(
                    key === 'kono' && picked.length > 0
                      ? mainTabNavigations.KEEP
                      : tab,
                  );
                }}
                style={tw`px-5 py-4 rounded-[16px] bg-[${designatedColor.SURFACE}]`}>
                <CustomText
                  style={tw`text-[17px] font-bold text-[${designatedColor.TEXT}]`}>
                  {t(label)}
                </CustomText>
                <CustomText
                  style={tw`mt-1 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
                  {t(hint)}
                </CustomText>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {step < 3 && (
        <View style={[tw`px-6 pt-3`, {paddingBottom: insets.bottom + 16}]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            accessibilityState={{disabled: ctaDisabled, busy}}
            disabled={ctaDisabled}
            onPress={step === 1 ? saveTaste : saveSongs}
            style={tw`h-[52px] rounded-[12px] items-center justify-center bg-[${
              ctaDisabled ? designatedColor.SURFACE : designatedColor.ACCENT
            }]`}>
            <CustomText
              style={tw`text-[16px] font-bold text-[${
                ctaDisabled
                  ? designatedColor.TEXT_MUTED
                  : designatedColor.ON_ACCENT
              }]`}>
              {ctaLabel}
            </CustomText>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default OnboardingScreen;

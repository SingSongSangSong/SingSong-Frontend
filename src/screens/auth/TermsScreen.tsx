import React, {useEffect, useRef} from 'react';
import {
  View,
  TouchableOpacity,
  TextInput,
  Keyboard,
  TouchableWithoutFeedback,
  Linking,
  ActivityIndicator,
  Pressable,
  Animated,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppStackParamList} from '../../types';
import {appStackNavigations, designatedColor} from '../../constants';
import {leaveLogin} from '../../navigations/leaveLogin';
import tw from 'twrnc';
import Wordmark from '../../components/text/Wordmark';
import ArrowRightIcon from '../../assets/svg/arrowRight.svg';
import ArrowLeftIcon from '../../assets/svg/arrowLeft.svg';
import DeleteIcon from '../../assets/svg/delete.svg';
import CheckIcon from '../../assets/svg/CheckFilled2.svg';
import {useThemeStore} from '../../store/useThemeStore';
import useTerms from '../../hooks/useTerms';
import CustomText from '../../components/text/CustomText';
import {t} from '../../i18n';

// 아이콘 글꼴은 iOS에 등록돼 있지 않아 "?"로 보인다 → 글꼴 없이 그린다.
const CheckBox = ({
  value,
  onValueChange,
}: {
  value: boolean;
  onValueChange: (newValue: boolean) => void;
}) => (
  <Pressable
    onPress={() => onValueChange(!value)}
    hitSlop={8}
    accessibilityRole="checkbox"
    accessibilityState={{checked: value}}
    style={tw`w-[22px] h-[22px] rounded-[6px] items-center justify-center ${
      value
        ? `bg-[${designatedColor.ACCENT}]`
        : `border-[1.5px] border-[${designatedColor.LINE_STRONG}]`
    }`}>
    {value && (
      <CheckIcon width={12} height={10} color={designatedColor.ON_ACCENT} />
    )}
  </Pressable>
);

type TermsScreenProps = StackScreenProps<
  AppStackParamList,
  typeof appStackNavigations.TERMS
>;

function TermsScreen(props: TermsScreenProps) {
  const termsHandler = useTerms({
    // provider: props.route.params.provider,
    // idToken: props.route.params.idToken,
    navigation: props.navigation,
  });
  const insets = useSafeAreaInsets();
  const mode = useThemeStore(state => state.mode);
  const {isNextStep, setIsNextStep} = termsHandler;


  // 단계가 바뀔 때 내용만 부드럽게 바꾼다(다음 단계는 오른쪽에서 들어온다).
  const appear = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    appear.setValue(0);
    Animated.timing(appear, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [isNextStep, appear]);

  // 안드로이드 뒤로 가기: 2단계에서는 앱을 끄지 않고 약관 단계로 돌아간다.
  useEffect(() => {
    if (!isNextStep) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setIsNextStep(false);
      return true;
    });
    return () => sub.remove();
  }, [isNextStep, setIsNextStep]);

  const requiredAgreed =
    termsHandler.terms.termsOfService && termsHandler.terms.personalInfo;
  const profileFilled = !!termsHandler.gender && !!termsHandler.birthYear;
  // 2단계 버튼은 비어 있어도 눌러서 안내 메시지를 볼 수 있게 둔다(기존 동작).
  const ctaActive = isNextStep ? profileFilled : requiredAgreed;

  return (
    <KeyboardAvoidingView
      // 안드로이드는 App.tsx가 이미 키보드만큼 올려 준다.
      behavior="padding"
      enabled={Platform.OS === 'ios'}
      style={[tw`flex-1 bg-[${designatedColor.BG}]`, {paddingTop: insets.top}]}>
      {/* 두 단계가 같은 머리줄과 진행 막대를 쓴다. */}
      <View style={tw`h-[52px] px-3 flex-row items-center justify-between`}>
        <TouchableOpacity
          style={tw`p-2`}
          accessibilityRole="button"
          accessibilityLabel={isNextStep ? t('약관 동의로 돌아가기') : t('닫기')}
          onPress={() =>
            isNextStep
              ? setIsNextStep(false)
              : leaveLogin(props.navigation, false)
          }>
          {isNextStep ? (
            <ArrowLeftIcon color={designatedColor.TEXT} />
          ) : (
            <DeleteIcon color={designatedColor.TEXT} />
          )}
        </TouchableOpacity>
        {isNextStep && (
          <TouchableOpacity
            style={tw`p-2`}
            accessibilityRole="button"
            disabled={termsHandler.isLoggedProcess}
            onPress={termsHandler.handleSkip}>
            <CustomText
              style={tw`text-[15px] text-[${designatedColor.TEXT_MUTED}]`}>
              {t('건너뛰기')}
            </CustomText>
          </TouchableOpacity>
        )}
      </View>
      <View style={tw`flex-row px-6 gap-1.5`}>
        <View
          style={tw`flex-1 h-1 rounded-full bg-[${designatedColor.ACCENT}]`}
        />
        <View
          style={tw`flex-1 h-1 rounded-full bg-[${
            isNextStep ? designatedColor.ACCENT : designatedColor.LINE
          }]`}
        />
      </View>

      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <Animated.View
          style={[
            tw`flex-1 px-6 pt-8`,
            {
              opacity: appear,
              transform: [
                {
                  translateX: appear.interpolate({
                    inputRange: [0, 1],
                    outputRange: [isNextStep ? 24 : 0, 0],
                  }),
                },
              ],
            },
          ]}>
          {!isNextStep ? (
            <>
              <Wordmark width={98} height={48} />
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold mt-4`}>
                {t('싱송생송에 오신 걸 환영해요')}
              </CustomText>
              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[14px] mt-2`}>
                {t('시작하기 전에 약관에 동의해 주세요')}
              </CustomText>

              <View
                style={tw`flex-row items-center bg-[${designatedColor.SURFACE}] rounded-[14px] px-4 py-4 mt-8`}>
                <CheckBox
                  value={termsHandler.isAllChecked}
                  onValueChange={termsHandler.handleAllChecked}
                />
                <CustomText
                  style={tw`text-[15px] font-bold text-[${designatedColor.TEXT}] ml-3`}>
                  {t('약관 전체 동의')}
                </CustomText>
              </View>

              {termsHandler.termsList.map((item, index) => (
                <View
                  key={index}
                  style={tw`flex-row justify-between items-center px-4 mt-4`}>
                  <View style={tw`flex-row items-center`}>
                    <CheckBox
                      value={termsHandler.terms[item.value]}
                      onValueChange={newValue =>
                        termsHandler.handleCheck(item.value, newValue)
                      }
                    />
                    <CustomText
                      style={tw`text-[14px] text-[${designatedColor.TEXT}] ml-3`}>
                      {item.label}
                    </CustomText>
                  </View>
                  <TouchableOpacity
                    style={tw`p-1`}
                    accessibilityRole="link"
                    accessibilityLabel={t('{label} 보기', {label: item.label})}
                    onPress={() => {
                      Linking.openURL(item.url);
                    }}>
                    <ArrowRightIcon color={designatedColor.TEXT_MUTED} />
                  </TouchableOpacity>
                </View>
              ))}

              {props.route.params.publicKeep && (
                <CustomText
                  style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] leading-5 px-4 mt-8`}>
                  {
                    t('보관함은 공개로 시작해요.\n3곡부터 닉네임과 함께 다른 사람에게 보여요.\n보관함 ⋯ 메뉴에서 언제든 비공개로 바꿀 수 있어요.')
                  }
                </CustomText>
              )}
            </>
          ) : (
            <>
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold`}>
                {t('출생연도와 성별을 알려주세요')}
              </CustomText>
              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[14px] mt-2`}>
                {t('선택 사항이에요. 알려 주시면 또래가 많이 부르는 노래를 골라 드려요')}
              </CustomText>

              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-8 mb-2`}>
                {t('출생연도')}
              </CustomText>
              <TextInput
                style={tw`h-[52px] px-4 rounded-[12px] bg-[${designatedColor.SURFACE}] text-[${designatedColor.TEXT}] text-[17px]`}
                placeholderTextColor={designatedColor.TEXT_MUTED}
                cursorColor={designatedColor.ACCENT}
                selectionColor={designatedColor.ACCENT}
                placeholder={t('예) 1998')}
                keyboardType="number-pad"
                keyboardAppearance={mode}
                value={termsHandler.birthYear}
                onChangeText={termsHandler.setBirthYear}
                maxLength={4}
                autoFocus={true}
                accessibilityLabel={t('출생연도')}
              />

              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-6 mb-2`}>
                {t('성별')}
              </CustomText>
              <View style={tw`flex-row gap-2`}>
                {termsHandler.radioButtons.map(button => {
                  const selected = termsHandler.selectedId === button.id;
                  return (
                    <TouchableOpacity
                      key={button.id}
                      accessibilityRole="radio"
                      accessibilityState={{selected}}
                      style={tw`flex-1 h-[52px] items-center justify-center rounded-[12px] border bg-[${
                        selected
                          ? designatedColor.ACCENT_SOFT
                          : designatedColor.SURFACE
                      }] border-[${
                        selected
                          ? designatedColor.ACCENT
                          : designatedColor.SURFACE
                      }]`}
                      onPress={() =>
                        termsHandler.handleOnPressRadioButton(button.id)
                      }>
                      <CustomText
                        style={tw`text-[15px] text-[${
                          selected
                            ? designatedColor.ACCENT
                            : designatedColor.TEXT
                        }]${selected ? ' font-bold' : ''}`}>
                        {button.label}
                      </CustomText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}
        </Animated.View>
      </TouchableWithoutFeedback>

      {/* 두 단계 모두 같은 자리의 같은 버튼 */}
      <View style={[tw`px-6 pt-3`, {paddingBottom: insets.bottom + 16}]}>
        <TouchableOpacity
          accessibilityRole="button"
          style={tw`h-[52px] rounded-[12px] items-center justify-center bg-[${
            ctaActive ? designatedColor.ACCENT : designatedColor.SURFACE
          }]`}
          disabled={!isNextStep && !requiredAgreed}
          onPress={() =>
            isNextStep
              ? termsHandler.handleOnPressSubmission()
              : setIsNextStep(true)
          }>
          <CustomText
            style={tw`text-[16px] font-bold text-[${
              ctaActive ? designatedColor.ON_ACCENT : designatedColor.TEXT_MUTED
            }]`}>
            {isNextStep ? t('시작하기') : t('다음')}
          </CustomText>
        </TouchableOpacity>
      </View>

      {termsHandler.isLoggedProcess && (
        <View
          style={tw`absolute top-0 left-0 right-0 bottom-0 justify-center items-center`}>
          <ActivityIndicator size="large" color={designatedColor.ACCENT} />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export default TermsScreen;

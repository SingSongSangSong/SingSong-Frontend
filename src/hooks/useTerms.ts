import {useEffect, useState} from 'react';
import {appStackNavigations, designatedColor} from '../constants';
import {leaveLogin} from '../navigations/leaveLogin';
import Toast from 'react-native-toast-message';
// import PermissionStore from '../store/PermissionStore';
import {StackNavigationProp} from '@react-navigation/stack';
import {AppStackParamList, TermItem} from '../types';
import {RadioButtonProps} from 'react-native-radio-buttons-group';
import {Keyboard} from 'react-native';
import {t} from '../i18n';
import {policyUrl} from '../utils/link';
import {finishMemberLogin, saveProfile} from '../utils/login';

type UseTermsProps = {
  // provider: string;
  // idToken: string;
  navigation: StackNavigationProp<
    AppStackParamList,
    typeof appStackNavigations.TERMS
  >;
};

type TermsState = {
  [key: string]: boolean;
  termsOfService: boolean;
  personalInfo: boolean;
  thirdPartyInfo: boolean;
  marketingInfo: boolean;
  locationInfo: boolean;
};

const useTerms = ({navigation}: UseTermsProps) => {
  const [isLoggedProcess, setIsLoggedProcess] = useState<boolean>(false);
  const [isAllChecked, setIsAllChecked] = useState<boolean>(false);
  const [isNextStep, setIsNextStep] = useState<boolean>(false);
  const [birthYear, setBirthYear] = useState<string>('');
  const [gender, setGender] = useState<string>('');
  const [terms, setTerms] = useState<TermsState>({
    termsOfService: false,
    personalInfo: false,
    thirdPartyInfo: false,
    marketingInfo: false,
    locationInfo: false,
  });

  const [radioButtons, setRadioButtons] = useState<RadioButtonProps[]>([
    {
      id: '1', // unique id for each button
      label: t('남성'),
      value: 'MALE',
      color: designatedColor.ACCENT, // 라디오 버튼 색상
      labelStyle: {color: designatedColor.TEXT},
      selected: false,
    },
    {
      id: '2',
      label: t('여성'),
      value: 'FEMALE',
      color: designatedColor.ACCENT,
      labelStyle: {color: designatedColor.TEXT},
      selected: false,
    },
  ]);

  const termsList: TermItem[] = [
    {
      label: t('[필수] 이용약관 동의'),
      value: 'termsOfService',
      url: policyUrl('terms'),
    },
    {
      label: t('[필수] 개인정보 수집 및 이용 동의'),
      value: 'personalInfo',
      url: policyUrl('privacy'),
    },
    // {label: '[선택] 제 3자 정보 제공 동의', value: 'thirdPartyInfo'},
    // {label: '[선택] 마케팅 정보 수신 동의', value: 'marketingInfo'},
    // {label: '[선택] 광고성 정보 수신 동의', value: 'locationInfo'},
  ];

  const [selectedId, setSelectedId] = useState<string | undefined>();

  useEffect(() => {
    setRadioButtons(prevButtons =>
      prevButtons.map(button => ({
        ...button,
        borderColor:
          button.id === selectedId
            ? designatedColor.BLACK
            : designatedColor.GRAY3,
      })),
    );
  }, [selectedId]);

  const handleOnPressRadioButton = (selectedId: string) => {
    Keyboard.dismiss();
    const selectedButton = radioButtons.find(
      button => button.id === selectedId,
    );
    setSelectedId(selectedId);

    if (selectedButton && selectedButton.value) {
      setGender(selectedButton.value);
    }
  };

  // 전체 동의 체크박스 눌렀을 때
  const handleAllChecked = (newValue: boolean) => {
    setIsAllChecked(newValue);
    setTerms({
      termsOfService: newValue,
      personalInfo: newValue,
      thirdPartyInfo: newValue,
      marketingInfo: newValue,
      locationInfo: newValue,
    });
  };

  // 개별 체크박스 변경 시
  const handleCheck = (key: string, newValue: boolean) => {
    setTerms({...terms, [key]: newValue});

    const allSelected = Object.keys(terms).every(k =>
      k === key ? newValue : terms[k as keyof typeof terms],
    );
    setIsAllChecked(allSelected);
  };

  const notify = (message: string) =>
    Toast.show({type: 'selectedToast', text1: message, position: 'bottom'});

  // 약관을 마쳐야 로그인이 끝난다. 출생연도·성별은 선택이라 건너뛰어도 같은 길로 간다(App Store 5.1.1(v)).
  const finish = async (profile?: () => Promise<void>) => {
    setIsLoggedProcess(true);
    try {
      await profile?.();
      await finishMemberLogin();
      if (navigation.isFocused()) {
        leaveLogin(navigation, true);
      }
    } catch (e) {
      console.warn('가입 마무리 실패:', e);
      notify(t('저장하지 못했어요. 잠시 후 다시 시도해 주세요.'));
    } finally {
      setIsLoggedProcess(false);
    }
  };

  const handleOnPressSubmission = async () => {
    if (birthYear !== '' && gender !== '' && birthYear.length === 4) {
      await finish(() => saveProfile(birthYear, gender));
    } else {
      let message = t('모두 입력하거나 건너뛰기를 눌러 주세요.');
      if (gender !== '' && birthYear !== '' && birthYear.length !== 4) {
        message = t('태어난 년도를 정확히 입력해주세요.');
      }
      notify(message);
    }
  };

  return {
    termsList,
    isLoggedProcess,
    isAllChecked,
    isNextStep,
    birthYear,
    radioButtons,
    setBirthYear,
    gender,
    setGender,
    setIsNextStep,
    selectedId,
    terms,
    handleAllChecked,
    handleCheck,
    handleOnPressSubmission,
    handleSkip: () => finish(),
    // handleGenderToggle,
    handleOnPressRadioButton,
  };
};

export default useTerms;

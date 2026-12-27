import {useEffect, useRef, useState} from 'react';
import {postAiBonus, postRcdRecommendationLlm} from '../api/song-api';
import {
  onceAtATime,
  runRewardedBonus,
  showRewarded,
} from '../components/ads/rewarded';
import {HomeStackParamList, SearchStackParamList} from '../types';
import {StackNavigationProp, StackScreenProps} from '@react-navigation/stack';
import {homeStackNavigations, searchStackNavigations} from '../constants';
import {logTrack} from '../utils';
import {useMutation} from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import {Keyboard, Platform} from 'react-native';
import type {TextInputInstance} from 'react-native';
import type {VocalRange} from '../types/userInfo';
import {createSearchFlow, saveThenResume} from './searchFlow';
import usePreference from './usePreference';
import {t} from '../i18n';

type UseAiLlmProps = {
  navigation:
    | StackNavigationProp<
        HomeStackParamList,
        typeof homeStackNavigations.AI_LLM
      >
    | StackNavigationProp<
        SearchStackParamList,
        typeof searchStackNavigations.SEARCH_AI_LLM
      >;
  routeName: string;
};

const useAiLlm = ({navigation, routeName}: UseAiLlmProps) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  //   const [searchResult, setSearchResult] = useState<Song[]>();
  const [sampleText, setSampleText] = useState<string>('');
  const [selectedGif, setSelectedGif] = useState<number>(0);
  const inputRef = useRef<TextInputInstance>(null);

  const [sheetVisible, setSheetVisible] = useState<boolean>(false);
  const {preference, shouldAsk, save, skip} = usePreference();
  // 한도 시트: 막힌 문장을 보관했다가 보너스를 받으면 그 문장으로 다시 검색한다
  const [limitSheet, setLimitSheet] = useState<{
    canWatchAd: boolean;
    message?: string;
  } | null>(null);
  const [remaining, setRemaining] = useState<number>();
  const limitedSentenceRef = useRef('');
  const runSearchRef = useRef<(text: string) => void>(() => {});
  const flowRef = useRef(createSearchFlow(text => runSearchRef.current(text)));

  const [isKeyboardVisible, setIsKeyboardVisible] = useState<boolean>(false);

  useEffect(() => {
    const keyboardShowEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const keyboardHideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const keyboardDidShowListener = Keyboard.addListener(
      keyboardShowEvent,
      () => {
        setIsKeyboardVisible(true);
      },
    );

    const keyboardDidHideListener = Keyboard.addListener(
      keyboardHideEvent,
      () => {
        setIsKeyboardVisible(false);
      },
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  const handleOnPressSearch = async (sentence: string) => {
    if (sentence.trim() === '') {
      Toast.show({
        type: 'selectedToast',
        text1: t('내용을 입력해주세요.'),
        position: 'bottom',
        visibilityTime: 2000,
      });
      return;
    }
    flowRef.current.start(sentence, shouldAsk, () => setSheetVisible(true));

    // setSearchResult(tempData.data.songs);
    // setIsLoading(false);
  };

  runSearchRef.current = (sentence: string) => {
    setIsLoading(true);
    logTrack('ai_llm_search_button_click');
    mutateAsync(sentence).catch(() => {}); // onError already toasts
  };

  // close: no PUT. save/skip: hide the sheet, show the loading overlay, and search only after the PUT settles
  const handleSheetClose = () => {
    setSheetVisible(false);
    flowRef.current.resume();
  };
  const saveAndSearch = (doSave: () => Promise<unknown>) => {
    setSheetVisible(false);
    setIsLoading(true);
    saveThenResume(doSave, () => flowRef.current.resume());
  };
  const handleSheetSave = (p: {
    vocalRange: VocalRange | null;
    preferEasy: boolean;
    tags?: string[];
  }) => saveAndSearch(() => save(p));
  const handleSheetSkip = () => saveAndSearch(skip);

  const {mutateAsync} = useMutation({
    mutationFn: async (sentence: string) => {
      return postRcdRecommendationLlm(sentence);
    },
    onError: (error: Error) => {
      setIsLoading(false);
      Toast.show({
        type: 'selectedToast',
        // text1: '에러가 발생했습니다.',
        text1: error.message || t('잠시 후 다시 시도해주세요.'),
        position: 'bottom',
        visibilityTime: 2000,
      });
    },
    onSuccess: (tempData, sentence) => {
      setIsLoading(false);
      setRemaining(
        tempData.data.remaining ?? (tempData.data.limited ? 0 : undefined),
      );
      if (tempData.data.limited) {
        limitedSentenceRef.current = sentence;
        setLimitSheet({
          canWatchAd: !!tempData.data.canWatchAd,
          message: tempData.data.message,
        });
        return;
      }
      if ('navigate' in navigation) {
        if (routeName === searchStackNavigations.SEARCH_AI_LLM) {
          (
            navigation as StackScreenProps<SearchStackParamList>['navigation']
          ).navigate(searchStackNavigations.SEARCH_AI_LLM_RESULT, {
            resultSong: tempData.data.songs || [],
            character: selectedGif === 0 ? 'singsong' : 'sangsong',
            resultMessage: tempData.data.message,
            query: sentence,
            logId: tempData.data.logId,
          });
        } else if (routeName === homeStackNavigations.AI_LLM) {
          (
            navigation as StackScreenProps<HomeStackParamList>['navigation']
          ).navigate(homeStackNavigations.AI_LLM_RESULT, {
            resultSong: tempData.data.songs || [],
            character: selectedGif === 0 ? 'singsong' : 'sangsong',
            resultMessage: tempData.data.message,
            query: sentence,
            logId: tempData.data.logId,
          });
        }
      }
    },
  });

  const handleLimitWatch = useRef(
    onceAtATime(async () => {
      // iOS에서 Modal이 떠 있는 채로 전면 광고를 띄우면 present 실패 위험이 있어 먼저 닫는다
      setLimitSheet(null);
      setIsLoading(true); // 광고 로드(최대 5초) 동안 입력을 막고 진행 중임을 보여준다
      let r;
      try {
        r = await runRewardedBonus(showRewarded, postAiBonus);
      } catch {
        Toast.show({
          type: 'selectedToast',
          text1: t('잠시 후 다시 시도해주세요.'),
          position: 'bottom',
          visibilityTime: 2000,
        });
        return;
      } finally {
        setIsLoading(false);
      }
      if (r === 'refused') {
        setLimitSheet({canWatchAd: false});
      } else if (r === 'retry') {
        runSearchRef.current(limitedSentenceRef.current);
      }
    }),
  ).current;

  const handleOnPressRecentKeyword = (recentKeyword: string) => {
    // console.log('press recent keyword');
    // console.log('isKeyboardVisible:', isKeyboardVisible);
    setSampleText(recentKeyword);
    inputRef.current?.focus();
    // if (!isKeyboardVisible) {
    //   setSampleText(recentKeyword);
    //   inputRef.current?.focus();
    // } else {
    //   Keyboard.dismiss();
    // }
  };

  const handleOnPressRcdKeyword = (rcdKeyword: string) => {
    // console.log('press rcd keyword');
    // console.log('isKeyboardVisible:', isKeyboardVisible);
    setSampleText(rcdKeyword);
    inputRef.current?.focus();

    // if (!isKeyboardVisible) {
    //   setSampleText(rcdKeyword);
    //   inputRef.current?.focus();
    // } else {
    //   Keyboard.dismiss();
    // }
  };

  const handleOnPressInfo = () => {
    if ('navigate' in navigation) {
      if (routeName === searchStackNavigations.SEARCH_AI_LLM) {
        (
          navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).navigate(searchStackNavigations.SEARCH_AI_LLM_INFO);
      } else if (routeName === homeStackNavigations.AI_LLM) {
        (
          navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).navigate(homeStackNavigations.AI_LLM_INFO);
      }
    }
  };

  return {
    isLoading,
    handleOnPressSearch,
    sampleText,
    setSampleText,
    selectedGif,
    setSelectedGif,
    handleOnPressRecentKeyword,
    inputRef,
    handleOnPressInfo,
    handleOnPressRcdKeyword,
    sheetVisible,
    preference,
    handleSheetSave,
    handleSheetSkip,
    handleSheetClose,
    limitSheet,
    remaining,
    handleLimitWatch,
    handleLimitClose: () => setLimitSheet(null),
  };
};

export default useAiLlm;

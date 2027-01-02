import React, {useEffect, useLayoutEffect, useState} from 'react';
import {ScrollView, TouchableOpacity, View} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {MbtiFigure} from '../../components/module/MbtiFigure';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {PlaygroundStackParamList} from '../../types';
import useMbtiStore from '../../store/useMbtiStore';
import {CODES, Choice, QUESTIONS} from '../../utils/mbti';
import {logTrack} from '../../utils/amplitude';
import {SongName} from '../../hooks/useSongName';
import {t} from '../../i18n';
import SingsongIcon from '../../assets/svg/singsong.svg';
import SangsongIcon from '../../assets/svg/sangsong.svg';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_MBTI
>;

const LOCK_MS = 350;

// 곡 제목·가수는 고유 이름이라 번역하지 않는다
const SONGS: Record<number, [string, string]> = {
  68424: ['작은 것들을 위한 시', '방탄소년단'],
  67864: ['어떻게 이별까지 사랑하겠어, 널 사랑하는 거지', 'AKMU'],
  66508: ['사건의 지평선', '윤하'],
  70692: ['스토커', '10CM'],
  62920: ['REDRED', 'CORTIS'],
  71598: ['벚꽃 엔딩', '버스커버스커'],
};

function MbtiScreen({navigation}: Props) {
  const save = useMbtiStore(s => s.save);
  const [answers, setAnswers] = useState<Choice[] | null>(null); // null = 시작 상태
  const [picked, setPicked] = useState<Choice | null>(null);

  useEffect(() => {
    if (!answers || picked === null) {
      return;
    }
    const id = setTimeout(() => {
      const next = [...answers, picked];
      if (next.length < QUESTIONS.length) {
        setPicked(null);
        setAnswers(next);
        return;
      }
      const code = save(next);
      logTrack('mbti_complete', {code});
      navigation.replace(playgroundStackNavigations.PLAYGROUND_MBTI_RESULT);
    }, LOCK_MS);
    return () => clearTimeout(id);
  }, [answers, picked, navigation, save]);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', e => {
        // 결과 화면으로 바꾸는 REPLACE는 막지 않는다
        if (!answers || !['GO_BACK', 'POP'].includes(e.data.action.type)) {
          return;
        }
        e.preventDefault();
        setPicked(null);
        setAnswers(answers.length ? answers.slice(0, -1) : null);
      }),
    [navigation, answers],
  );

  // iOS 밀어서 뒤로는 막아도 카드가 밀렸다 돌아오므로 푸는 중에는 끈다
  useLayoutEffect(() => {
    navigation.setOptions({gestureEnabled: !answers});
  }, [navigation, answers]);

  const start = () => {
    logTrack('mbti_start');
    setAnswers([]);
  };

  const pick = (choice: Choice) => {
    logTrack('mbti_answer', {no: answers!.length + 1});
    setPicked(choice);
  };

  const option = (i: Choice, children: React.ReactNode) => (
    <TouchableOpacity
      key={i}
      accessibilityRole="button"
      disabled={picked !== null}
      onPress={() => pick(i)}
      activeOpacity={0.8}
      style={tw`bg-[${
        picked === i ? designatedColor.VIOLET : designatedColor.SURFACE
      }] rounded-[12px] px-4 py-6 mb-3 items-center`}>
      {children}
    </TouchableOpacity>
  );
  const textColor = (i: Choice) =>
    picked === i ? designatedColor.ON_ACCENT : designatedColor.TEXT;

  const question = answers && QUESTIONS[answers.length];

  return (
    <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}>
      {answers && question ? (
        <View style={tw`flex-1 px-4`}>
          <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-2`}>
            {`${answers.length + 1} / ${QUESTIONS.length}`}
          </CustomText>
          <View
            style={tw`h-[6px] bg-[${designatedColor.LINE}] rounded-full mt-2 overflow-hidden`}>
            <View
              style={[
                tw`h-full bg-[${designatedColor.ACCENT}]`,
                {width: `${((answers.length + 1) / QUESTIONS.length) * 100}%`},
              ]}
            />
          </View>
          <ScrollView key={answers.length}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT}] font-bold text-[20px] text-center my-8`}>
              {t(question.text)}
            </CustomText>
            {([0, 1] as const).map(i => {
              if (!question.songs) {
                return option(
                  i,
                  <CustomText
                    style={tw`text-[${textColor(i)}] text-center text-[16px]`}>
                    {t(question.options[i])}
                  </CustomText>,
                );
              }
              const songId = question.songs[i];
              const [songName, singerName] = SONGS[songId];
              return option(
                i,
                <SongName song={{songId, songName, singerName}}>
                  {({title, sub}) => (
                    <>
                      <CustomText
                        style={tw`text-[${textColor(
                          i,
                        )}] font-bold text-center text-[16px]`}>
                        {title}
                      </CustomText>
                      <CustomText
                        style={tw`text-[${
                          picked === i
                            ? designatedColor.ON_ACCENT
                            : designatedColor.TEXT_MUTED
                        }] text-center mt-1`}>
                        {sub}
                      </CustomText>
                    </>
                  )}
                </SongName>,
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <ScrollView contentContainerStyle={tw`px-4 pb-8 items-center`}>
          <View style={tw`flex-row mt-6`}>
            <SingsongIcon width={96} height={96} />
            <SangsongIcon width={96} height={96} />
          </View>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] font-bold text-[22px] text-center mt-4`}>
            {t('나는 노래방에서 어떤 타입?')}
          </CustomText>
          <View style={tw`flex-row mt-3`}>
            {[t('12문제'), t('1분')].map(chip => (
              <View
                key={chip}
                style={tw`bg-[${designatedColor.SURFACE}] rounded-full px-3 py-1 mx-1`}>
                <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
                  {chip}
                </CustomText>
              </View>
            ))}
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={start}
            activeOpacity={0.9}
            style={tw`self-stretch items-center bg-[${designatedColor.VIOLET}] py-3 mt-5 rounded-[10px]`}>
            <CustomText
              style={tw`text-[${designatedColor.ON_ACCENT}] font-bold text-[16px]`}>
              {t('시작')}
            </CustomText>
          </TouchableOpacity>
          <View style={tw`flex-row flex-wrap self-stretch mt-6`}>
            {CODES.map(code => (
              <View key={code} style={tw`w-1/4 items-center mb-3`}>
                <MbtiFigure code={code} size={56} />
                <CustomText
                  style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] mt-1`}>
                  {code}
                </CustomText>
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

export default MbtiScreen;

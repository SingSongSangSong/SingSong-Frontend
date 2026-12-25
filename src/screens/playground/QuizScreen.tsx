import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQueryClient} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {
  answerQuizQuestion,
  getQuizToday,
  openQuizQuestion,
} from '../../api/game-api';
import {PlaygroundStackParamList, QuizAnswer, QuizQuestion} from '../../types';
import {logButtonClick} from '../../utils';
import {msg, t} from '../../i18n';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_QUIZ
>;

const TOTAL = 5;
const LIMIT_MS = 5000;
const RESULT_MS = 800;

const PROMPT = {
  cover: msg('이 노래는?'),
  year: msg('몇 년에 나왔을까?'),
  desc: msg('어떤 노래 설명일까?'),
} as const;

const isConflict = (e: unknown) =>
  (e as {response?: {status?: number}} | null)?.response?.status === 409;

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

function QuizScreen({navigation, route}: Props) {
  const queryClient = useQueryClient();
  // 5초 안에 골라야 하니 짧은 화면에서는 앨범을 줄여 보기 네 개가 한눈에 들어오게 한다
  const cover = useWindowDimensions().height < 700 ? 96 : 200;
  const [q, setQ] = useState<QuizQuestion | null>(null);
  const [started, setStarted] = useState(false); // timer runs only after the question is viewable
  const [left, setLeft] = useState(LIMIT_MS);
  const [picked, setPicked] = useState<number | null>(null);
  const [answer, setAnswer] = useState<QuizAnswer | null>(null);
  const locked = useRef(false); // one answer per question, whichever of press/timeout comes first
  const mounted = useRef(true);
  const startNo = useRef(1);
  const openedAt = useRef(0); // when the open response arrived: the server's clock starts here
  const restarts = useRef(0);
  const restart = useRef<() => void>(() => {});
  const marks = useRef<boolean[]>([]);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState<(() => void) | null>(null);

  const begin = useCallback((no: number) => {
    locked.current = false;
    setPicked(null);
    setAnswer(null);
    setFailed(false);
    setStarted(false);
    setRetry(null);
    return openQuizQuestion(no).then(
      next => {
        if (!mounted.current) {
          return;
        }
        restarts.current = 0;
        openedAt.current = Date.now();
        setQ(next);
        setLeft(next.remainingMs);
        // a cover waits for Image onLoad/onError; without a cover URL nothing would fire
        setStarted(next.kind !== 'cover' || !next.album);
      },
      e => {
        if (!mounted.current) {
          return;
        }
        // 409: the day rolled over past KST midnight; re-read today instead of looping on a dead question
        if (isConflict(e) && restarts.current++ < 2) {
          restart.current();
        } else {
          setRetry(() => () => begin(no));
        }
      },
    );
  }, []);

  const finish = useCallback(async () => {
    logButtonClick('quiz_finish');
    await queryClient.invalidateQueries({queryKey: ['quizToday']});
    await queryClient.invalidateQueries({queryKey: ['quizRanking']});
    if (!mounted.current) {
      return;
    }
    navigation.replace(
      playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT,
      marks.current.length === TOTAL ? {marks: marks.current} : undefined,
    );
  }, [navigation, queryClient]);

  const submit = useCallback(
    async (no: number, choice: number) => {
      if (locked.current) {
        return;
      }
      locked.current = true;
      setStarted(false);
      setPicked(choice);
      let res: QuizAnswer | null = null;
      try {
        res = await answerQuizQuestion(no, choice);
      } catch (e) {
        // network failure: count as wrong so the player is not stuck
        if (isConflict(e) && mounted.current && restarts.current++ < 2) {
          restart.current();
          return;
        }
      }
      if (!mounted.current) {
        return;
      }
      setAnswer(
        res ?? {correct: false, answer: -1, elapsedMs: 0, remainingMs: 0},
      );
      setFailed(!res);
      // no mark on a failed answer: the server's tally is unknown, so no share text
      if (res) {
        marks.current.push(res.correct);
      }
      await sleep(RESULT_MS);
      if (!mounted.current) {
        return;
      }
      if (no >= TOTAL) {
        await finish();
      } else {
        await begin(no + 1);
      }
    },
    [begin, finish],
  );

  useEffect(() => {
    mounted.current = true;
    const init = async () => {
      setRetry(null);
      let today;
      try {
        today = await getQuizToday();
      } catch {
        if (mounted.current) {
          setRetry(() => init);
        }
        return;
      }
      if (!mounted.current) {
        return;
      }
      if (today.finished || today.opened >= TOTAL) {
        navigation.replace(playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT);
        return;
      }
      // an opened-but-unanswered question has likely timed out; the server counts it
      startNo.current = today.opened + 1;
      logButtonClick('quiz_start');
      await begin(startNo.current);
    };
    restart.current = init;
    init();
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!started || !q) {
      return;
    }
    // the server's clock started at the open response; image load time must not stretch ours past it
    const deadline = Math.min(
      Date.now() + q.remainingMs,
      openedAt.current + q.remainingMs + 1500,
    );
    const id = setInterval(() => {
      const rest = Math.max(0, deadline - Date.now());
      setLeft(rest);
      if (rest === 0) {
        clearInterval(id);
        submit(q.no, -1);
      }
    }, 100);
    return () => clearInterval(id);
  }, [started, q, submit]);

  const optionColor = (i: number) => {
    if (!answer) {
      return designatedColor.SURFACE;
    }
    if (i === answer.answer) {
      return designatedColor.GREEN;
    }
    return i === picked ? designatedColor.RED : designatedColor.SURFACE;
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}>
      {retry ? (
        <View style={tw`flex-1 items-center justify-center`}>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mb-3`}>
            {t('연결에 문제가 있어요')}
          </CustomText>
          <TouchableOpacity
            onPress={retry}
            activeOpacity={0.9}
            style={tw`bg-[${designatedColor.VIOLET}] px-6 py-2 rounded-[10px]`}>
            <CustomText style={tw`text-[${designatedColor.ON_ACCENT}]`}>
              {t('다시 시도')}
            </CustomText>
          </TouchableOpacity>
        </View>
      ) : q ? (
        <View style={tw`flex-1 px-4`}>
          <View style={tw`flex-row justify-between items-center mt-2`}>
            <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
              {`${q.no} / ${TOTAL}`}
            </CustomText>
            <CustomText style={tw`text-[${designatedColor.TEXT}] font-bold`}>
              {`⏱ ${Math.ceil(left / 1000)}`}
            </CustomText>
          </View>
          <View
            style={tw`h-[6px] bg-[${designatedColor.LINE}] rounded-full mt-2 overflow-hidden`}>
            <View
              testID="quiz-timer-bar"
              style={[
                tw`h-full bg-[${designatedColor.ACCENT}]`,
                {width: `${Math.min(100, (left / LIMIT_MS) * 100)}%`},
              ]}
            />
          </View>
          {/* 설명·보기가 길면 넘친다. 다음 문제는 맨 위에서 시작한다 */}
          <ScrollView key={q.no}>
            <View style={tw`items-center mt-5`}>
              {q.album ? (
                <Image
                  source={{uri: q.album}}
                  style={tw`w-[${cover}px] h-[${cover}px] rounded-[12px]`}
                  onLoad={() => setStarted(true)}
                  onError={() => setStarted(true)}
                />
              ) : null}
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] font-bold text-[18px] mt-4`}>
                {t(PROMPT[q.kind])}
              </CustomText>
              {q.kind === 'year' ? (
                <CustomText style={tw`text-[${designatedColor.TEXT}] mt-1`}>
                  {`${q.title} - ${q.artist}`}
                </CustomText>
              ) : null}
              {q.kind === 'desc' ? (
                <CustomText
                  style={tw`text-[${designatedColor.TEXT_MUTED}] mt-2 text-center`}>
                  {q.description}
                </CustomText>
              ) : null}
            </View>
            <View style={tw`mt-5`}>
              {q.options.map((opt, i) => (
                <TouchableOpacity
                  key={i}
                  disabled={!started || picked !== null}
                  onPress={() => submit(q.no, i)}
                  activeOpacity={0.8}
                  style={tw`bg-[${optionColor(
                    i,
                  )}] rounded-[12px] px-4 py-3 mb-2`}>
                  <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                    {opt}
                  </CustomText>
                </TouchableOpacity>
              ))}
            </View>
            {answer ? (
              <CustomText
                style={tw`text-center text-[${designatedColor.TEXT}] font-bold mt-2`}>
                {failed
                  ? t('연결 오류')
                  : picked === -1
                  ? t('시간 초과')
                  : answer.correct
                  ? t('정답!')
                  : t('오답')}
              </CustomText>
            ) : null}
          </ScrollView>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export default QuizScreen;

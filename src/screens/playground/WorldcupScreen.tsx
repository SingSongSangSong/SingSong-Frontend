import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Image, SafeAreaView, TouchableOpacity, View} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {finishWorldcup, startWorldcup} from '../../api/game-api';
import {
  PlaygroundStackParamList,
  WorldcupEntry,
  WorldcupPlay,
} from '../../types';
import {logButtonClick, logPageView} from '../../utils';
import {bracketState} from '../../utils/game';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_WORLDCUP
>;

function WorldcupScreen({navigation, route}: Props) {
  const {theme} = route.params;
  const isArtist = theme === 'artist';
  const [play, setPlay] = useState<WorldcupPlay | null>(null);
  const [winners, setWinners] = useState<number[]>([]);
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const locked = useRef(false); // one pick per match, released once the next match renders
  const mounted = useRef(true);

  const start = useCallback(async () => {
    setRetry(null);
    try {
      const p = await startWorldcup(theme);
      if (!mounted.current) {
        return;
      }
      logButtonClick('worldcup_start');
      setPlay(p);
    } catch {
      if (mounted.current) {
        setRetry(() => start);
      }
    }
  }, [theme]);

  const finish = useCallback(
    async (p: WorldcupPlay, w: number[]) => {
      setRetry(null);
      try {
        const result = await finishWorldcup(p.playId, w);
        if (!mounted.current) {
          return;
        }
        logButtonClick('worldcup_finish');
        navigation.replace(
          playgroundStackNavigations.PLAYGROUND_WORLDCUP_RESULT,
          {
            result,
            theme,
            name: p.name,
          },
        );
      } catch (e) {
        if (!mounted.current) {
          return;
        }
        // 409: the first finish committed but its response was lost; retrying can never succeed
        if (
          (e as {response?: {status?: number}} | null)?.response?.status === 409
        ) {
          navigation.goBack();
          return;
        }
        setRetry(() => () => finish(p, w));
      }
    },
    [navigation, theme],
  );

  useEffect(() => {
    logPageView(route.name);
    mounted.current = true;
    start();
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    locked.current = false;
  }, [winners.length]);

  const pick = (idx: number) => {
    if (!play || locked.current) {
      return;
    }
    locked.current = true;
    const next = [...winners, idx];
    setWinners(next);
    if (next.length === play.entries.length - 1) {
      finish(play, next);
    }
  };

  const state = play ? bracketState(play.entries.length, winners) : null;

  const card = (idx: number, id: string) => {
    const e: WorldcupEntry = play!.entries[idx];
    return (
      <TouchableOpacity
        testID={id}
        onPress={() => pick(idx)}
        activeOpacity={0.8}
        style={tw`flex-1 bg-[${designatedColor.SURFACE}] rounded-[12px] p-2 items-center`}>
        {e.album ? (
          <Image
            source={{uri: e.album}}
            style={tw`w-full aspect-square rounded-[10px]`}
          />
        ) : null}
        <CustomText
          numberOfLines={2}
          style={tw`text-[${designatedColor.TEXT}] font-bold ${
            isArtist ? 'text-[18px]' : ''
          } mt-2 text-center`}>
          {isArtist ? e.artist : e.title}
        </CustomText>
        <CustomText
          numberOfLines={1}
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] text-center`}>
          {isArtist ? e.title : e.artist}
        </CustomText>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND}] px-4`}>
      {retry ? (
        <View style={tw`flex-1 items-center justify-center`}>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mb-3`}>
            연결에 문제가 있어요
          </CustomText>
          <TouchableOpacity
            onPress={retry}
            activeOpacity={0.9}
            style={tw`bg-[${designatedColor.VIOLET}] px-6 py-2 rounded-[10px]`}>
            <CustomText style={tw`text-[${designatedColor.ON_ACCENT}]`}>
              다시 시도
            </CustomText>
          </TouchableOpacity>
        </View>
      ) : play && state?.pair ? (
        <View style={tw`flex-1`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] font-bold text-center mt-3`}>
            {`${play.name} · ${state.round} ${state.match}/${state.matches}`}
          </CustomText>
          <View style={tw`flex-row items-center mt-6`}>
            {card(state.pair[0], 'worldcup-left')}
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] font-bold mx-2`}>
              VS
            </CustomText>
            {card(state.pair[1], 'worldcup-right')}
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export default WorldcupScreen;

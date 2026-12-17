import React, {useEffect, useRef, useState} from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  Share,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getKeepV2, postKeep} from '../../api/keep-api';
import useKeepV2Store from '../../store/useKeepV2Store';
import {PlaygroundStackParamList} from '../../types';
import {logButtonClick, logPageView} from '../../utils';
import {worldcupShareText} from '../../utils/game';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_WORLDCUP_RESULT
>;

function WorldcupResultScreen({navigation, route}: Props) {
  const {result, theme, name} = route.params;
  const {winner} = result;
  const isArtist = theme === 'artist';
  const setKeepList = useKeepV2Store(state => state.setKeepList);
  const setLastCursor = useKeepV2Store(state => state.setLastCursor);
  const setIsEnded = useKeepV2Store(state => state.setIsEnded);
  const selectedFilter = useKeepV2Store(state => state.selectedFilter);
  const [keep, setKeep] = useState<'idle' | 'done' | 'error'>('idle');
  const busy = useRef(false);

  useEffect(() => {
    logPageView(route.name);
  }, []);

  const keepWinner = async () => {
    if (busy.current || keep === 'done') {
      return;
    }
    busy.current = true;
    logButtonClick('worldcup_keep');
    try {
      await postKeep([winner.songNumber]);
      setKeep('done');
      // a failed refresh must not turn a successful keep into an error
      getKeepV2(selectedFilter, -1, 20)
        .then(d => {
          setKeepList(d.data.songs);
          setLastCursor(d.data.lastCursor);
          setIsEnded(false);
        })
        .catch(() => {});
    } catch {
      setKeep('error');
    } finally {
      busy.current = false;
    }
  };

  const share = () => {
    logButtonClick('worldcup_share');
    Share.share({message: worldcupShareText(name, winner, isArtist)}).catch(
      () => {},
    );
  };

  const button = (label: string, onPress: () => void, muted?: boolean) => (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={tw`bg-[${
        muted ? designatedColor.SURFACE : designatedColor.VIOLET
      }] px-5 py-2 rounded-[10px] mx-1`}>
      <CustomText
        style={tw`text-[${
          muted ? designatedColor.TEXT : designatedColor.ON_ACCENT
        }]`}>
        {label}
      </CustomText>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}>
      <ScrollView contentContainerStyle={tw`px-4 pb-6`}>
        <View style={tw`items-center py-5`}>
          <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
            {`🏆 ${name} 우승`}
          </CustomText>
          {winner.album ? (
            <Image
              source={{uri: winner.album}}
              style={tw`w-[220px] h-[220px] rounded-[12px] mt-3`}
            />
          ) : null}
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] font-bold text-[22px] mt-3 text-center`}>
            {isArtist ? winner.artist : winner.title}
          </CustomText>
          <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
            {isArtist ? winner.title : winner.artist}
          </CustomText>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mt-3`}>
            {result.firstWin
              ? '첫 우승!'
              : `지금까지 우승률 ${Math.round(result.winRate * 100)}%`}
          </CustomText>
          <View style={tw`flex-row mt-4`}>
            <TouchableOpacity
              disabled={keep === 'done'}
              onPress={keepWinner}
              activeOpacity={0.9}
              style={tw`bg-[${
                keep === 'done'
                  ? designatedColor.SURFACE
                  : designatedColor.VIOLET
              }] px-5 py-2 rounded-[10px] mx-1`}>
              <CustomText
                style={tw`text-[${
                  keep === 'done'
                    ? designatedColor.TEXT_MUTED
                    : designatedColor.ON_ACCENT
                }]`}>
                {keep === 'done' ? '담았어요' : '보관함에 담기'}
              </CustomText>
            </TouchableOpacity>
            {button('공유', share)}
          </View>
          {keep === 'error' ? (
            <CustomText style={tw`text-[${designatedColor.RED}] mt-2`}>
              담지 못했어요. 다시 시도해 주세요
            </CustomText>
          ) : null}
          <View style={tw`flex-row mt-3`}>
            {button(
              '다시 하기',
              () =>
                navigation.replace(
                  playgroundStackNavigations.PLAYGROUND_WORLDCUP,
                  {theme},
                ),
              true,
            )}
          </View>
        </View>
        <CustomText style={tw`text-[${designatedColor.TEXT}] font-bold mb-1`}>
          우승 순위
        </CustomText>
        {result.top.map((row, i) => (
          <View key={row.key} style={tw`flex-row items-center py-2`}>
            <CustomText style={tw`w-10 text-[${designatedColor.TEXT_MUTED}]`}>
              {`${i + 1}위`}
            </CustomText>
            <CustomText
              numberOfLines={1}
              style={tw`flex-1 text-[${designatedColor.TEXT}]`}>
              {isArtist ? row.artist : `${row.title} - ${row.artist}`}
            </CustomText>
            <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
              {`${row.wins}회`}
            </CustomText>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

export default WorldcupResultScreen;

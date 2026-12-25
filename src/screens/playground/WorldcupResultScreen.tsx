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
import {maybeShowInterstitial} from '../../components/ads/interstitial';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {addKeep} from '../../utils/keepActions';
import {PlaygroundStackParamList, WorldcupEntry} from '../../types';
import {logButtonClick} from '../../utils';
import {worldcupShareText} from '../../utils/game';
import {SongName} from '../../hooks/useSongName';
import {t} from '../../i18n';
import {tServer} from '../../i18n/server';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_WORLDCUP_RESULT
>;

const asSong = ({songId, title, artist}: WorldcupEntry) => ({
  songId,
  songName: title,
  singerName: artist,
});

function WorldcupResultScreen({navigation, route}: Props) {
  const {result, theme} = route.params;
  const name = tServer(route.params.name);
  const {winner} = result;
  const isArtist = theme === 'artist';
  const [keep, setKeep] = useState<'idle' | 'done' | 'error'>('idle');
  const busy = useRef(false);

  // 결과 화면을 떠날 때(뒤로 포함) 전면 광고
  useEffect(
    () => navigation.addListener('beforeRemove', maybeShowInterstitial),
    [navigation],
  );

  const keepWinner = async () => {
    if (busy.current || keep === 'done') {
      return;
    }
    busy.current = true;
    logButtonClick('worldcup_keep');
    try {
      const kept = await addKeep(winner.songId);
      if (kept) {
        setKeep('done'); // 시트 취소(null)면 그대로 둔다
      }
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
            {t('🏆 {name} 우승', {name})}
          </CustomText>
          {winner.album ? (
            <Image
              source={{uri: winner.album}}
              style={tw`w-[220px] h-[220px] rounded-[12px] mt-3`}
            />
          ) : null}
          <SongName song={asSong(winner)}>
            {({title, sub, singer}) => (
              <>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] font-bold text-[22px] mt-3 text-center`}>
                  {isArtist ? singer : title}
                </CustomText>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1 text-center`}>
                  {isArtist ? title : sub}
                </CustomText>
              </>
            )}
          </SongName>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mt-3`}>
            {result.firstWin
              ? t('첫 우승!')
              : t('지금까지 우승률 {n}%', {
                  n: Math.round(result.winRate * 100),
                })}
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
                {keep === 'done' ? t('담았어요') : t('보관함에 담기')}
              </CustomText>
            </TouchableOpacity>
            {button(t('공유'), share)}
          </View>
          {keep === 'error' ? (
            <CustomText style={tw`text-[${designatedColor.RED}] mt-2`}>
              {t('담지 못했어요. 다시 시도해 주세요')}
            </CustomText>
          ) : null}
          <View style={tw`flex-row mt-3`}>
            {button(
              t('다시 하기'),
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
          {t('우승 순위')}
        </CustomText>
        {result.top.map((row, i) => (
          <View key={row.key} style={tw`flex-row items-center py-2`}>
            <CustomText style={tw`w-10 text-[${designatedColor.TEXT_MUTED}]`}>
              {t('{rank}위', {rank: i + 1})}
            </CustomText>
            <SongName song={asSong(row)}>
              {({title, singer}) => (
                <CustomText
                  numberOfLines={1}
                  style={tw`flex-1 text-[${designatedColor.TEXT}]`}>
                  {isArtist ? singer : `${title} - ${singer}`}
                </CustomText>
              )}
            </SongName>
            <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
              {t('{wins}회', {wins: row.wins})}
            </CustomText>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

export default WorldcupResultScreen;

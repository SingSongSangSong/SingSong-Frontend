import React, {useRef, useState} from 'react';
import {Modal, Pressable, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as amplitude from '@amplitude/analytics-react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {SongName} from '../../hooks/useSongName';
import {t} from '../../i18n';
import type {Song} from '../../types';
import {nextPicks} from '../../utils/pick';
import CustomText from '../text/CustomText';

const COUNT = 3;

type SheetProps = {
  picks: Song[];
  onPressSong: (song: Song) => void;
  onAgain: () => void;
  onClose: () => void;
};

const Sheet = ({picks, onPressSong, onAgain, onClose}: SheetProps) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <Pressable
        accessible={false}
        style={tw`flex-1 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
        onPress={onClose}
      />
      <View
        style={[
          tw`bg-[${designatedColor.SURFACE}] px-4 pt-6`,
          {paddingBottom: insets.bottom + 16},
        ]}>
        <CustomText
          style={tw`mb-2 text-[18px] font-bold text-[${designatedColor.TEXT}]`}>
          {t('이 노래 어때요?')}
        </CustomText>
        {picks.map(song => (
          <TouchableOpacity
            key={song.songId}
            testID={`genre-pick-${song.songId}`}
            accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => onPressSong(song)}
            style={tw`min-h-[64px] py-2 flex-row items-center`}>
            <SongName song={song}>
              {({title, sub, lines}) => (
                <View style={tw`flex-1 min-w-0 mr-3`}>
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
              )}
            </SongName>
            <CustomText
              style={tw`text-[26px] font-bold text-[${designatedColor.ACCENT}]`}>
              {song.songNumber}
            </CustomText>
          </TouchableOpacity>
        ))}
        <View style={tw`mt-4 flex-row`}>
          <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.8}
            onPress={onClose}
            style={tw`mr-2 h-[52px] px-6 rounded-[12px] border items-center justify-center border-[${designatedColor.LINE_STRONG}]`}>
            <CustomText style={tw`text-[16px] text-[${designatedColor.TEXT}]`}>
              {t('닫기')}
            </CustomText>
          </TouchableOpacity>
          <TouchableOpacity
            testID="genre-pick-again"
            accessibilityRole="button"
            activeOpacity={0.8}
            onPress={onAgain}
            style={tw`flex-1 h-[52px] rounded-[12px] items-center justify-center bg-[${designatedColor.ACCENT}]`}>
            <CustomText
              style={tw`text-[16px] font-bold text-[${designatedColor.ON_ACCENT}]`}>
              {t('다시 뽑기')}
            </CustomText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

type Props = {
  songs: Song[];
  onPressSong: (song: Song) => void;
  onMore: () => void; // 안 나온 곡이 모자랄 때 목록을 더 받는다
};

// 장르 목록에서 못 고르는 사람에게 지금 보이는 목록(정렬·필터 그대로)에서 3곡을 뽑아 준다.
const GenrePick = ({songs, onPressSong, onMore}: Props) => {
  const [picks, setPicks] = useState<Song[] | null>(null);
  const seen = useRef(new Set<number>()).current;
  if (songs.length < COUNT) {
    return null;
  }
  const draw = () => {
    amplitude.track('genre_pick', {again: picks !== null});
    setPicks(nextPicks(songs, seen, COUNT, Math.random));
    if (songs.filter(s => !seen.has(s.songId)).length < COUNT) {
      onMore();
    }
  };
  return (
    <>
      <TouchableOpacity
        testID="genre-pick-open"
        accessibilityRole="button"
        activeOpacity={0.8}
        onPress={draw}
        style={tw`mx-4 mb-2 min-h-[44px] py-2 rounded-[12px] items-center justify-center bg-[${designatedColor.ACCENT_SOFT}]`}>
        <CustomText
          style={tw`text-[15px] font-bold text-[${designatedColor.ACCENT}]`}>
          {t('뭐 부르지? 3곡 뽑아 보기')}
        </CustomText>
      </TouchableOpacity>
      {picks && (
        <Sheet
          picks={picks}
          onAgain={draw}
          onClose={() => setPicks(null)}
          onPressSong={song => {
            amplitude.track('genre_pick_song');
            setPicks(null);
            onPressSong(song);
          }}
        />
      )}
    </>
  );
};

export {GenrePick};

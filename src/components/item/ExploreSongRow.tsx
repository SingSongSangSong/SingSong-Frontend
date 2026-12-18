import React, {useEffect} from 'react';
import {Image, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';
import useSing from '../../hooks/useSing';
import useUnknown from '../../hooks/useUnknown';
import type {ExploreSong} from '../../types';

const Chip = ({
  label,
  a11y,
  on,
  onPress,
  testID,
}: {
  label: string;
  a11y: string;
  on?: boolean;
  onPress: () => void;
  testID?: string;
}) => (
  <TouchableOpacity
    testID={testID}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={a11y}
    accessibilityState={{selected: !!on}}
    hitSlop={{top: 5, bottom: 5, left: 5, right: 5}}
    activeOpacity={0.8}
    style={tw`ml-2 w-[34px] h-[34px] rounded-full border items-center justify-center ${
      on
        ? `bg-[${designatedColor.ACCENT}] border-[${designatedColor.ACCENT}]`
        : `border-[${designatedColor.LINE_STRONG}]`
    }`}>
    <CustomText
      style={tw`text-[15px] text-[${
        on ? designatedColor.ON_ACCENT : designatedColor.TEXT_MUTED
      }]`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

// 탐색 목록형 한 줄. 몰라요를 켜면 바로 숨긴다(서버는 다음 새로고침부터 뺀다).
const ExploreSongRow = ({
  song,
  onPressSong,
  onHiddenChange,
}: {
  song: ExploreSong;
  onPressSong: (song: ExploreSong) => void;
  onHiddenChange?: (songId: number, hidden: boolean) => void; // 부모가 숨긴 곡을 빼고 3줄을 채우게
}) => {
  const {sung, toggle} = useSing(song.songId, song.isSungToday);
  const {unknown, toggle: toggleUnknown} = useUnknown(song.songId, false);
  useEffect(() => {
    onHiddenChange?.(song.songId, unknown);
  }, [unknown]); // eslint-disable-line react-hooks/exhaustive-deps -- 콜백/곡은 unknown이 바뀔 때만 필요
  if (unknown) {
    return null;
  }
  const reason = song.reasons?.[0] ?? (song.isKeep ? '보관한 곡' : '');
  return (
    <TouchableOpacity
      onPress={() => onPressSong(song)}
      activeOpacity={0.8}
      style={tw`flex-row items-center px-4 py-[9px]`}>
      {song.album ? (
        <Image
          source={{uri: song.album}}
          style={tw`w-[54px] h-[54px] rounded-[10px]`}
        />
      ) : (
        <View
          style={tw`w-[54px] h-[54px] rounded-[10px] bg-[${designatedColor.FIXED_BLACK}] items-center justify-center`}>
          <WhiteLogoIcon width={34} height={34} />
        </View>
      )}
      <View style={tw`flex-1 min-w-0 mx-3`}>
        <CustomText
          numberOfLines={1}
          style={tw`text-[16px] font-bold text-[${designatedColor.TEXT}]`}>
          {song.songName}
        </CustomText>
        <CustomText
          numberOfLines={1}
          style={tw`mt-0.5 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
          {song.singerName}
          {reason ? (
            <CustomText
              style={tw`text-[13px] text-[${designatedColor.SECONDARY}]`}>
              {` · ${reason}`}
            </CustomText>
          ) : null}
        </CustomText>
      </View>
      <View
        style={tw`px-[9px] py-1 rounded-[10px] bg-[${designatedColor.ACCENT_SOFT}]`}>
        <CustomText
          style={tw`text-[17px] font-extrabold text-[${designatedColor.ACCENT}]`}>
          {song.songNumber}
        </CustomText>
      </View>
      <Chip label="✓" a11y="불렀어요" on={sung} onPress={toggle} />
      <Chip
        label="?"
        a11y="몰라요"
        onPress={toggleUnknown}
        testID={`unknown-${song.songId}`}
      />
    </TouchableOpacity>
  );
};

export {ExploreSongRow};

import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {getLang, t} from '../../i18n';
import {
  BigNumberFrom,
  BigNumberSong,
  openBigNumber,
} from '../../store/useBigNumberStore';
import CustomText from '../text/CustomText';

type Props = {
  song: BigNumberSong;
  from?: BigNumberFrom; // 주면 외국어 화면에서 눌러 크게 볼 수 있다
};

const SongNumberPill = ({song, from}: Props) => {
  const pill = (
    <View
      style={tw`px-2 py-0.5 rounded-[10px] bg-[${designatedColor.ACCENT_SOFT}]`}>
      <CustomText
        style={tw`text-[11px] font-bold text-[${designatedColor.ACCENT}]`}>
        {song.songNumber}
      </CustomText>
    </View>
  );
  if (!from || getLang() === 'ko') {
    return pill;
  }
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${song.songNumber} ${t('번호 크게 보기')}`}
      hitSlop={{top: 14, bottom: 14, left: 10, right: 6}}
      onPress={() => openBigNumber(song, from)}>
      {pill}
    </TouchableOpacity>
  );
};

export {SongNumberPill};

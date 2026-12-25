import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {PlaylistCover} from '../module/PlaylistCover';
import {t} from '../../i18n';

type Props = {
  title: string;
  subtitle: string; // "by 닉네임" 또는 "이번 주 플리"
  covers: string[];
  songCount: number;
  likes?: number;
  size: number;
  onPress: () => void;
};

const PublicKeepListCard = ({
  title,
  subtitle,
  covers,
  songCount,
  likes,
  size,
  onPress,
}: Props) => (
  <TouchableOpacity
    activeOpacity={0.8}
    accessibilityRole="button"
    accessibilityLabel={`${title}, ${subtitle}`}
    onPress={onPress}
    style={{width: size}}>
    <PlaylistCover covers={covers} size={size} />
    <CustomText
      numberOfLines={1}
      style={tw`mt-2 text-[14px] font-bold text-[${designatedColor.TEXT}]`}>
      {title}
    </CustomText>
    <View>
      <CustomText style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
        {likes === undefined
          ? t('{n}곡', {n: songCount})
          : t('{n}곡 ♥{likes}', {n: songCount, likes})}
      </CustomText>
      <CustomText
        numberOfLines={1}
        style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
        {subtitle}
      </CustomText>
    </View>
  </TouchableOpacity>
);

export {PublicKeepListCard};

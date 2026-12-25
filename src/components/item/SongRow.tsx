import React from 'react';
import {View, Image, TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {CommonTag} from '../tag/CommonTag';
import CustomText from '../text/CustomText';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';
import {tServer} from '../../i18n/server';
import useSongName from '../../hooks/useSongName';

type SongRowProps = {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album?: string;
  rank?: number;
  isMr?: boolean;
  isLive?: boolean;
  isNew?: boolean;
  info?: string;
  reasons?: string[];
  trailing?: React.ReactNode;
  onPress?: () => void;
  testID?: string;
};

// 모든 목록이 쓰는 곡 한 줄: [순위] 표지 · 제목/가수 · 번호 알약 · trailing
const SongRow = ({
  songId,
  songNumber,
  songName,
  singerName,
  album,
  rank,
  isMr,
  isLive,
  isNew,
  info,
  reasons,
  trailing,
  onPress,
  testID,
}: SongRowProps) => {
  const {title, sub, lines} = useSongName(songId, songName, singerName);
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      activeOpacity={0.8}
      style={tw`flex-row items-center px-4 py-2`}>
      {rank !== undefined && (
        <CustomText
          style={tw`w-5 text-center text-[15px] font-bold text-[${designatedColor.ACCENT}] mr-2`}>
          {rank}
        </CustomText>
      )}
      {album ? (
        <Image source={{uri: album}} style={tw`w-11 h-11 rounded-lg`} />
      ) : (
        <View
          style={tw`w-11 h-11 rounded-lg bg-[${designatedColor.FIXED_BLACK}] items-center justify-center`}>
          <WhiteLogoIcon width={28} height={28} />
        </View>
      )}
      <View style={tw`flex-1 min-w-0 mx-3`}>
        <View style={tw`flex-row items-center`}>
          {isNew && <CommonTag name="NEW" color={designatedColor.SECONDARY} />}
          {isMr && <CommonTag name="MR" color={designatedColor.ACCENT} />}
          {isLive && <CommonTag name="LIVE" color={designatedColor.ACCENT} />}
          <CustomText
            style={tw`flex-1 text-sm font-bold text-[${designatedColor.TEXT}]`}
            numberOfLines={1}>
            {title}
          </CustomText>
        </View>
        <View style={tw`flex-row items-center mt-0.5`}>
          <CustomText
            style={tw`flex-shrink text-xs text-[${designatedColor.TEXT_MUTED}]`}
            numberOfLines={lines}>
            {sub}
          </CustomText>
          {info ? (
            <CustomText
              style={tw`ml-2 text-[11px] text-[${designatedColor.TEXT_MUTED}]`}
              numberOfLines={1}>
              {info}
            </CustomText>
          ) : null}
        </View>
        {reasons && reasons.length > 0 && (
          <View style={tw`flex-row items-center mt-1 overflow-hidden`}>
            {reasons.slice(0, 3).map(reason => (
              <View
                key={reason}
                testID="reason-chip"
                style={tw`flex-shrink mr-1 px-1.5 py-0.5 rounded-[8px] bg-[${designatedColor.ACCENT_SOFT}]`}>
                <CustomText
                  style={tw`text-[10px] text-[${designatedColor.ACCENT}]`}
                  numberOfLines={1}>
                  {tServer(reason)}
                </CustomText>
              </View>
            ))}
          </View>
        )}
      </View>
      <View
        style={tw`px-2 py-0.5 rounded-[10px] bg-[${designatedColor.ACCENT_SOFT}]`}>
        <CustomText
          style={tw`text-[11px] font-bold text-[${designatedColor.ACCENT}]`}>
          {songNumber}
        </CustomText>
      </View>
      {trailing}
    </TouchableOpacity>
  );
};

export {SongRow};

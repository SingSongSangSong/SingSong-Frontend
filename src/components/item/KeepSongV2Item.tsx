import React from 'react';
import {Image, TouchableOpacity, View} from 'react-native';
import {designatedColor} from '../../constants';
import tw from 'twrnc';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';
import CustomText from '../text/CustomText';
import {CommonTag} from '..';

interface KeepSongV2ItemProps {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string;
  melonLink: string;
  isMr: boolean;
  isLive: boolean;
  onSongPress: () => void;
}

const KeepSongV2Item = ({
  songId,
  songNumber,
  songName,
  singerName,
  album,
  melonLink,
  isMr,
  isLive,
  onSongPress,
}: KeepSongV2ItemProps) => {
  return (
    <>
      <TouchableOpacity onPress={onSongPress} activeOpacity={0.9}>
        <View
          style={tw`flex-row items-center justify-between py-2.5 px-2 mx-2`}>
          <View style={tw`flex-row flex-1`}>
            <View style={tw`items-center justify-center w-[12] h-[12]`}>
              {album == '' ? (
                // <View
                //   style={[
                //     {
                //       backgroundColor: 'rgba(0, 0, 0, 1)',
                //       width: 54,
                //       height: 54,
                //     },
                //     tw`m-1 rounded-lg justify-center items-center border border-[${designatedColor.GRAY3}]`,
                //   ]}>
                //   <MusicIcon width={16} height={16} />
                // </View>
                <View
                  style={tw`flex-1 w-full h-full bg-[${designatedColor.FIXED_BLACK}] rounded-lg justify-center items-center`}>
                  <WhiteLogoIcon width={43.2} height={30.4} />
                </View>
              ) : (
                <View style={tw`w-[12] h-[12]`}>
                  <Image
                    source={{uri: album}}
                    style={tw`w-full h-full rounded-lg`}
                  />
                </View>
              )}
            </View>

            <View style={tw`flex-1 h-full ml-4 mr-2`}>
              <View style={tw`flex-row items-center`}>
                {isMr && <CommonTag name="MR" color={designatedColor.PURPLE} />}
                {isLive && (
                  <CommonTag name="LIVE" color={designatedColor.TEXT_MUTED} />
                )}
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] text-sm font-bold flex-1`}
                  numberOfLines={1}
                  ellipsizeMode="tail">
                  {songName}
                </CustomText>
                <View
                  style={tw`ml-2 px-2 py-0.5 rounded-[10px] bg-[${designatedColor.SURFACE}]`}>
                  <CustomText
                    style={tw`text-xs text-[${designatedColor.ACCENT}]`}>
                    {songNumber}
                  </CustomText>
                </View>
              </View>
              <CustomText
                style={tw`text-sm mt-1 flex-1 text-[${designatedColor.TEXT_MUTED}]`}
                numberOfLines={1}
                ellipsizeMode="tail">
                {singerName}
              </CustomText>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </>
  );
};

export {KeepSongV2Item};

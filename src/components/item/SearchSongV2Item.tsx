import React, {useState, useCallback} from 'react';
import {View, Text, TouchableOpacity, Image, Linking} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import KeepIcon from '../../assets/svg/keepIcon.svg';
import KeepFilledIcon from '../../assets/svg/keepFilledIcon.svg';
import MusicIcon from '../../assets/svg/music.svg';
import {useFocusEffect} from '@react-navigation/native';
import {CommonTag} from '../tag/CommonTag';
import CustomText from '../text/CustomText';
import {CustomModal} from '../message/CustomModal';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';

interface SearchSongV2ItemProps {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string | undefined;
  isKeep: boolean | undefined;
  isMr?: boolean;
  isLive?: boolean;
  isShowKeepIcon: boolean;
  melonLink?: string;
  onSongPress: () => void;
  onKeepAddPress?: () => void | undefined;
  onKeepRemovePress?: () => void | undefined;
}

const SearchSongV2Item = ({
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  melonLink,
  isKeep = true,
  isShowKeepIcon,
  isMr = false,
  isLive = false,
  onSongPress,
  onKeepAddPress = () => {},
  onKeepRemovePress = () => {},
}: SearchSongV2ItemProps) => {
  const [isKeepPressed, setIsKeepPressed] = useState(isKeep);
  const [isPressed, setIsPressed] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);

  // 포커스가 돌아올 때마다 isPressed 초기화
  useFocusEffect(
    useCallback(() => {
      setIsPressed(false);
    }, []),
  );

  const handleOnKeepPress = () => {
    if (isKeepPressed) {
      onKeepRemovePress();
      setIsKeepPressed(!isKeepPressed);
    } else {
      onKeepAddPress();
      setIsKeepPressed(!isKeepPressed);
    }
  };

  const handleOnPress = () => {
    if (!isPressed) {
      setIsPressed(true);
      onSongPress();
    }
  };

  return (
    <>
      <TouchableOpacity onPress={handleOnPress} activeOpacity={0.9}>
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
                <TouchableOpacity
                  onPress={() => {
                    setIsModalVisible(true);
                  }}
                  style={tw`w-[12] h-[12]`}
                  activeOpacity={1.0}>
                  <Image
                    source={{uri: album}}
                    style={tw`w-full h-full rounded-lg`}
                  />
                </TouchableOpacity>
              )}
              {/* <View
                style={[
                  {
                    backgroundColor: 'rgba(0, 0, 0, 1)',
                    width: 54,
                    height: 54,
                  },
                  tw`m-1 rounded-lg justify-center items-center border border-[${designatedColor.GRAY5}]`,
                ]}>
                <WhiteLogoIcon width={54} height={38} />
              </View> */}
              {/* <View
                style={[
                  {
                    backgroundColor: 'rgba(0, 0, 0, 1)',
                    width: 54,
                    height: 54,
                  },
                  tw`m-1 rounded-lg justify-center items-center border border-[${designatedColor.GRAY5}]`,
                ]}>
                <WhiteLogoIcon width={54} height={38} />
              </View> */}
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
          <View>
            {isShowKeepIcon && (
              <TouchableOpacity
                onPress={handleOnKeepPress}
                activeOpacity={0.8}
                style={tw`p-2`}>
                {isKeepPressed ? (
                  <KeepFilledIcon
                    color={designatedColor.ACCENT}
                    width={20}
                    height={20}
                  />
                ) : (
                  <KeepIcon width={20} height={20} />
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </TouchableOpacity>
      {album && album != '' && melonLink && (
        <CustomModal
          visible={isModalVisible}
          onClose={() => {
            setIsModalVisible(false);
          }}
          message="해당 노래에 대한 가사를 볼 수 있는 외부 링크로 이동하게 됩니다. 이동하시겠습니까?"
          onConfirm={() => {
            Linking.openURL(melonLink);
          }}
          onCancel={() => {
            setIsModalVisible(false);
          }}
          confirmText="확인"
          cancelText="취소"
        />
      )}
    </>
  );
};

export {SearchSongV2Item};

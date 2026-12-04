import React, {useEffect, useState} from 'react';
import {View, Image, TouchableOpacity, Linking} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {CircleButton, CommonTag, CustomModal} from '..';
// import MusicIcon from '../../assets/svg/music.svg';
import CustomText from '../text/CustomText';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';

interface SonglistEditItemProps {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string | undefined;
  melonLink?: string;
  onPressIn: (songNumber: number) => void;
  onPressOut: (songNumber: number) => void;
  isAllSelected: boolean;
  isAllDeleted: boolean;
  isMr?: boolean;
  isLive?: boolean;
}

const SonglistEditItem = ({
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  onPressIn,
  onPressOut,
  isAllSelected,
  isAllDeleted,
  melonLink,
  isMr = false,
  isLive = false,
}: SonglistEditItemProps) => {
  const [isSelected, setIsSelected] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);

  useEffect(() => {
    if (isAllSelected) {
      setIsSelected(true);
    }
    if (isAllDeleted) {
      setIsSelected(false);
    }
  }, [isAllSelected, isAllDeleted]);

  const handleOnPress = () => {
    if (!isSelected) {
      setIsSelected(true);
      onPressIn(songId);
    } else {
      setIsSelected(false);
      onPressOut(songId);
    }
  };

  const handleOnPressIn = () => {
    setIsSelected(true);
    onPressIn(songId);
  };

  const handleOnPressOut = () => {
    setIsSelected(false);
    onPressOut(songId);
  };

  return (
    <>
      <TouchableOpacity onPress={() => handleOnPress()} activeOpacity={0.8}>
        <View style={tw`flex-row items-center py-2.5 px-2 mx-2`}>
          <View style={tw`mr-4 justify-center items-center`}>
            <CircleButton
              onPressIn={() => handleOnPressIn()}
              onPressOut={() => handleOnPressOut()}
              isSelected={isSelected}
              isDeleted={!isSelected}
            />
          </View>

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
                activeOpacity={1.0}
                style={tw`w-[12] h-[12]`}>
                <Image
                  source={{uri: album}}
                  style={tw`w-full h-full rounded-lg`}
                />
              </TouchableOpacity>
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

export {SonglistEditItem};

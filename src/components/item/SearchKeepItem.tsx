import React, {useEffect, useState} from 'react';
import {View, TouchableOpacity, Image} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {CommonTag} from '../tag/CommonTag';
import CustomText from '../text/CustomText';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';
import CheckCircleIcon from '../../assets/svg/checkCircle.svg';
import PlusCircleIcon from '../../assets/svg/plusCircle.svg';
import usePostSongStore from '../../store/usePostSongStore';
import {Song} from '../../types';
import {logTrack, showToast} from '../../utils';

interface SearchKeepItemProps {
  song: Song;
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string;
  melonLink: string;
  isMr: boolean;
  isLive: boolean;
  // onSongAddPress: () => void;
}

const SearchKeepItem = ({
  song,
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  melonLink,
  isMr = false,
  isLive = false,
}: // onSongAddPress,
SearchKeepItemProps) => {
  const [isPressed, setIsPressed] = useState(false);
  const postSong = usePostSongStore(state => state.postSong);
  const addPostSong = usePostSongStore(state => state.addPostSong);
  const removePostSong = usePostSongStore(state => state.removePostSong);

  const _handleOnPressKeepAdd = () => {
    // console.log('KeepAdd');
    logTrack('post_song_keep_add_button_click');
    addPostSong(song);
  };

  const _handleOnPressKeepRemove = () => {
    // console.log('KeepRemove');
    logTrack('post_song_keep_remove_button_click');
    removePostSong(songId);
  };

  const handleOnPressKeep = () => {
    if (isPressed) {
      setIsPressed(!isPressed);
      _handleOnPressKeepRemove();
    } else {
      if (postSong.length >= 10) {
        showToast('곡은 최대 10곡까지 추가할 수 있어요.');
        return;
      }
      setIsPressed(!isPressed);
      _handleOnPressKeepAdd();
    }

    // onSongAddPress();
  };
  useEffect(() => {
    const isSongInPost = postSong.some(song => song.songId === songId);
    setIsPressed(isSongInPost);
  }, [postSong, songId]);

  return (
    <View
      style={tw`w-full flex-row items-center justify-between py-2.5 px-2 mx-2`}>
      <View style={tw`flex-row flex-1`}>
        <View style={tw`items-center justify-center w-[12] h-[12]`}>
          {album == '' ? (
            <View
              style={tw`flex-1 w-full h-full bg-[${designatedColor.FIXED_BLACK}] rounded-lg justify-center items-center`}>
              <WhiteLogoIcon width={43.2} height={30.4} />
            </View>
          ) : (
            <TouchableOpacity
              // onPress={() => {
              //   setIsModalVisible(true);
              // }}
              style={tw`w-[12] h-[12]`}
              activeOpacity={1.0}>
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
              <CustomText style={tw`text-xs text-[${designatedColor.ACCENT}]`}>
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
        <View style={tw`items-center justify-center`}>
          <TouchableOpacity style={tw`p-2 mr-1`} onPress={handleOnPressKeep}>
            {isPressed ? (
              <CheckCircleIcon
                color={designatedColor.ACCENT}
                width={30}
                height={30}
              />
            ) : (
              <PlusCircleIcon
                color={designatedColor.TEXT_MUTED}
                width={30}
                height={30}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export {SearchKeepItem};

import React, {useEffect, useState} from 'react';
import {View, TouchableOpacity, Image} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {CommonTag} from '../tag/CommonTag';
import CustomText from '../text/CustomText';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';
import {Song} from '../../types';
import CheckCircleIcon from '../../assets/svg/checkCircle.svg';
import PlusCircleIcon from '../../assets/svg/plusCircle.svg';
import {logTrack} from '../../utils';
import useKeepAdditionSongStore from '../../store/useKeepAdditionSongStore';

interface KeepAdditionSongItemProps {
  song: Song;
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string | undefined;
  isKeep: boolean | undefined;
  isMr: boolean;
  isLive: boolean;
  melonLink?: string;
}

const KeepAdditionSongItem = ({
  song,
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  melonLink,
  isMr = false,
  isLive = false,
}: KeepAdditionSongItemProps) => {
  const [isPressed, setIsPressed] = useState(false);
  const keepAdditionSong = useKeepAdditionSongStore(
    state => state.keepAdditionSong,
  );
  const addKeepAdditionSong = useKeepAdditionSongStore(
    state => state.addKeepAdditionSong,
  );
  const removeKeepAdditionSong = useKeepAdditionSongStore(
    state => state.removeKeepAdditionSong,
  );

  const _handleOnPressSearchSongAdd = () => {
    // console.log('SearchSongAdd');
    logTrack('keep_addition_song_search_add_button_click');
    addKeepAdditionSong(song);
    // console.log('addKeepAdditionSong:', song);
  };

  const _handleOnPressSearchSongRemove = () => {
    // console.log('SearchSongRemove');
    logTrack('post_song_search_remove_button_click');
    removeKeepAdditionSong(songId);
    // console.log('removeKeepAdditionSong:', songId);
  };

  const handleOnPressSearchSong = () => {
    if (isPressed) {
      setIsPressed(!isPressed);
      _handleOnPressSearchSongRemove();
    } else {
      // if (keepAdditionSong.length >= 10) {
      //   showToast('노래는 최대 10곡까지만 추가할 수 있어요.');
      //   return;
      // }
      setIsPressed(!isPressed);
      _handleOnPressSearchSongAdd();
    }
  };

  useEffect(() => {
    const isSongInPost = keepAdditionSong.some(song => song.songId === songId);
    setIsPressed(isSongInPost);
  }, [keepAdditionSong, songId]);

  return (
    <View style={tw`flex-row items-center justify-between py-2.5 px-2 mx-2`}>
      <View style={tw`flex-row flex-1`}>
        <View style={tw`items-center justify-center w-[12] h-[12]`}>
          {album == '' ? (
            <View
              style={tw`flex-1 w-full h-full bg-[${designatedColor.FIXED_BLACK}] rounded-lg justify-center items-center`}>
              <WhiteLogoIcon width={43.2} height={30.4} />
            </View>
          ) : (
            <TouchableOpacity style={tw`w-[12] h-[12]`} activeOpacity={1.0}>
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
          <TouchableOpacity
            style={tw`p-2 mr-1`}
            onPress={handleOnPressSearchSong}>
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

export {KeepAdditionSongItem};

import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../../constants';
import CustomText from '../../text/CustomText';
import {PostInSongsList} from '../..';
import usePostSongStore from '../../../store/usePostSongStore';
import PlusIcon from '../../../assets/svg/plusViolet.svg';
import {t} from '../../../i18n';

interface PostSongListModuleProps {
  onPressSongAddition: () => void;
}

const PostSongListModule = ({onPressSongAddition}: PostSongListModuleProps) => {
  const postSong = usePostSongStore(state => state.postSong);
  const removeAllPostSong = usePostSongStore(state => state.removeAllPostSong);

  const handleOnPressTotalRemove = () => {
    removeAllPostSong();
  };

  return (
    <View style={tw`w-full justify-center items-center`}>
      {postSong.length != 0 && (
        <View style={tw`w-full mb-8`}>
          <View
            style={tw`w-full flex-row items-center justify-between pb-2 mb-2 bg-[${designatedColor.SURFACE}] py-2 px-2 rounded-[10px]`}>
            <CustomText style={tw`text-[${designatedColor.WHITE}]`}>
              {t('플레이리스트')}
            </CustomText>
            <TouchableOpacity
              style={tw`px-3 py-2 rounded-[10px] bg-[${designatedColor.BG}]`}
              onPress={handleOnPressTotalRemove}>
              <CustomText
                style={tw`text-[${designatedColor.WHITE}] text-[10px]`}>
                {t('전체 삭제')}
              </CustomText>
            </TouchableOpacity>
          </View>
          <View>
            <TouchableOpacity onPress={onPressSongAddition} activeOpacity={0.9}>
              <View style={tw`flex-row items-center py-2`}>
                <PlusIcon color={designatedColor.TEXT} width={20} height={20} />
                <CustomText
                  style={tw`text-[${designatedColor.VIOLET3}] text-[15px]`}>
                  {t('곡 추가')}
                </CustomText>
              </View>
            </TouchableOpacity>
          </View>
          <PostInSongsList songData={postSong} />
        </View>
      )}
    </View>
  );
};

export {PostSongListModule};

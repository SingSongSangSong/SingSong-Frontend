import React from 'react';
import {Modal, Pressable, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {SongName} from '../../hooks/useSongName';
import {t} from '../../i18n';
import useBigNumberStore from '../../store/useBigNumberStore';
import CustomText from '../text/CustomText';

// 리모컨 앞에서 보는 번호. 노래방 화면에 뜨는 원래 제목이 맨 위다.
const BigNumberSheet = () => {
  const song = useBigNumberStore(state => state.song);
  const close = useBigNumberStore(state => state.close);
  const insets = useSafeAreaInsets();
  if (!song) {
    return null;
  }
  return (
    <Modal transparent visible animationType="slide" onRequestClose={close}>
      <Pressable
        accessible={false}
        style={tw`flex-1 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
        onPress={close}
      />
      <View
        style={[
          tw`bg-[${designatedColor.SURFACE}] px-6 pt-8 items-center`,
          {paddingBottom: insets.bottom + 16},
        ]}>
        <SongName song={song}>
          {({title, singer}) => (
            <>
              <CustomText
                style={tw`text-center text-[20px] font-bold text-[${designatedColor.TEXT}]`}>
                {song.songName}
              </CustomText>
              <CustomText
                style={tw`mt-1 text-center text-[14px] text-[${designatedColor.TEXT_MUTED}]`}>
                {title === song.songName ? singer : `${title} · ${singer}`}
              </CustomText>
            </>
          )}
        </SongName>
        <CustomText
          numberOfLines={1}
          adjustsFontSizeToFit
          style={tw`my-5 text-[84px] font-bold text-[${designatedColor.ACCENT}]`}>
          {song.songNumber}
        </CustomText>
        <CustomText
          style={tw`text-center text-[15px] text-[${designatedColor.TEXT}]`}>
          {t('리모컨에 이 번호를 누르고 시작을 누르세요')}
        </CustomText>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('닫기')}
          activeOpacity={0.8}
          onPress={close}
          style={tw`mt-6 w-full h-[52px] rounded-[12px] items-center justify-center bg-[${designatedColor.ACCENT}]`}>
          <CustomText
            style={tw`text-[16px] font-bold text-[${designatedColor.ON_ACCENT}]`}>
            {t('닫기')}
          </CustomText>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

export {BigNumberSheet};

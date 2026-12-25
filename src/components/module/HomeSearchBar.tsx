import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import SearchIcon from '../../assets/svg/search.svg';
import CharactersIcon from '../../assets/svg/singsongsangsong.svg';
import {getLang, t} from '../../i18n';

type HomeSearchBarProps = {onPress: () => void};

// 그림이 검색창 위로 얼굴을 내밀도록 인사 줄을 먼저, 검색창을 나중에 그린다.
const HomeSearchBar = ({onPress}: HomeSearchBarProps) => (
  <TouchableOpacity onPress={onPress} activeOpacity={1} style={tw`px-4 mt-3`}>
    <View style={[tw`flex-row justify-between items-end`, {height: 38}]}>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] font-bold text-[16px] mb-2`}>
        {t('오늘은 뭐 부를까?')}
      </CustomText>
      {/* 한글로 그린 그림이라 다른 언어에서는 뺀다 */}
      {getLang() === 'ko' && (
        <CharactersIcon width={119} height={58} style={{marginBottom: -22}} />
      )}
    </View>
    <View
      style={tw`flex-row items-center bg-[${designatedColor.SURFACE}] rounded-[12px] px-3.5 py-2.5`}>
      <SearchIcon
        width={16}
        height={16}
        color={designatedColor.TEXT_MUTED}
        style={tw`mr-2`}
      />
      <CustomText style={tw`flex-1 text-[${designatedColor.TEXT_MUTED}]`}>
        {t('노래 제목 / 가수 / 노래방 번호')}
      </CustomText>
    </View>
  </TouchableOpacity>
);

export {HomeSearchBar};

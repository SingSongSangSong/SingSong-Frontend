import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import CustomText from '../text/CustomText';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import ArrowRightGrayIcon from '../../assets/svg/arrowRightGray.svg';
import {KeywordModule} from './KeywordModule';
import AiSangsongIcon from '../../assets/svg/aiSangsong.svg';
import {t} from '../../i18n';

interface LlmModuleProps {
  onPressSearch: () => void;
  refreshing: boolean;
}

const LlmModule = ({onPressSearch, refreshing}: LlmModuleProps) => {
  return (
    <>
      <View
        style={tw`flex-1 items-center pt-6 border-t-[0.5px] border-[${designatedColor.GRAY5}]`}>
        <View style={tw`w-full justify-start flex-row pl-6 items-center`}>
          <AiSangsongIcon width={40} height={40} />
          <View style={tw`ml-3`}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT}] font-bold text-lg mr-2`}>
              {t('AI에게 물어봐')}
            </CustomText>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] pt-1`}>
              {t('나에게 딱 맞는 맞춤 노래를 추천받아 보세요!')}
            </CustomText>
          </View>
        </View>
        <KeywordModule refreshing={refreshing} />

        {/* <View style={tw`flex-row items-center`}>
          <SingsongIcon width={width * 0.2} height={186} />
          <TextIcon width={width * 0.5} height={186} />
          <SangsongIcon width={width * 0.2} height={186} />
        </View> */}
        {/* <CustomText style={tw`text-white text-[4] my-1`}>
          노래를 찾지 못하셨나요?
        </CustomText> */}
        <TouchableOpacity
          onPress={onPressSearch}
          style={tw`flex-1`}
          activeOpacity={0.9}>
          <View
            style={tw`flex-row justify-between items-center bg-[${designatedColor.SURFACE}] py-1 rounded-[14px] my-2 w-[90%] px-3`}>
            {/* 여기서 w-full로 전체 너비를 설정하고, mx로 수평 마진을 추가 */}
            <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
              {t('문장으로 검색하고, 맞춤 노래를 추천 받으세요.')}
            </CustomText>
            <ArrowRightGrayIcon />
          </View>
        </TouchableOpacity>
      </View>
    </>
  );
};

export {LlmModule};

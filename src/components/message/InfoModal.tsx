import React from 'react';
import {View, Modal, TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import WarningIcon from '../../assets/svg/warning.svg';
import {t} from '../../i18n';

type InfoModalProps = {
  visible: boolean;
  onClose: () => void;
  message: string;
  isIos: boolean;
};

const InfoModal = ({visible, onClose, message, isIos}: InfoModalProps) => {
  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}>
      <View
        style={tw`flex-1 justify-center items-center bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}>
        <View
          style={tw`bg-[${designatedColor.SURFACE}] w-4/5 rounded-[22px] px-5 pt-7 pb-5 items-center`}>
          <WarningIcon width={48} height={48} />
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[17px] font-bold mt-4 mb-2 text-center`}>
            {t('서버 점검 중이에요')}
          </CustomText>
          <CustomText
            style={[
              tw`text-[${designatedColor.TEXT_MUTED}] text-[15px] text-center`,
              {lineHeight: 22},
            ]}>
            {t(
              '더 나은 서비스를 위해 점검하고 있어요.\n끝나는 대로 바로 열게요.',
            )}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[14px] mt-4 text-center`}>
            {t('점검 기간: {message}', {message})}
          </CustomText>
          {!isIos && (
            <TouchableOpacity
              accessibilityRole="button"
              style={tw`w-full mt-6 min-h-[44px] justify-center rounded-[12px] bg-[${designatedColor.ACCENT}]`}
              onPress={onClose}>
              <CustomText
                style={tw`text-[${designatedColor.ON_ACCENT}] text-center font-bold`}>
                {t('확인')}
              </CustomText>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

export {InfoModal};

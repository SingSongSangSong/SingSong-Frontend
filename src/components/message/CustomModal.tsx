import React from 'react';
import {View, Modal, TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

type CustomModalProps = {
  visible: boolean;
  onClose: () => void;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
};

const CustomModal = ({
  visible,
  onClose,
  message,
  onConfirm,
  onCancel,
  confirmText = t('확인'),
  cancelText = t('취소'),
}: CustomModalProps) => {
  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}>
      <View
        style={tw`flex-1 justify-center items-center bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}>
        <View
          style={tw`bg-[${designatedColor.SURFACE}] w-4/5 rounded-[22px] px-5 pt-7 pb-5`}>
          <CustomText
            style={[
              tw`text-[${designatedColor.TEXT}] text-[16px] mb-6 text-center`,
              {lineHeight: 24},
            ]}>
            {message}
          </CustomText>
          {/* <View style={tw`flex-row justify-end`}>
            <TouchableOpacity
              style={tw`bg-gray-300 py-2 px-4 rounded-lg mr-2`}
              onPress={onCancel}>
              <CustomText style={tw`text-black text-center`}>
                {cancelText}
              </CustomText>
            </TouchableOpacity>
            <TouchableOpacity
              style={tw`bg-black py-2 px-4 rounded-lg`}
              onPress={onConfirm}>
              <CustomText style={tw`text-white text-center`}>
                {confirmText}
              </CustomText>
            </TouchableOpacity>
          </View> */}
          <View style={tw`flex-row`}>
            <TouchableOpacity
              accessibilityRole="button"
              style={tw`flex-1 mr-2 min-h-[44px] justify-center rounded-[12px] border border-[${designatedColor.LINE_STRONG}]`}
              onPress={onCancel}>
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-center`}>
                {cancelText}
              </CustomText>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={tw`flex-1 min-h-[44px] justify-center rounded-[12px] bg-[${designatedColor.ACCENT}]`}
              onPress={onConfirm}>
              <CustomText
                style={tw`text-[${designatedColor.ON_ACCENT}] text-center font-bold`}>
                {confirmText}
              </CustomText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export {CustomModal};

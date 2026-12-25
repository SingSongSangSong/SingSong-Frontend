import React from 'react';
import {Modal, Pressable, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';
import {tServer} from '../../i18n/server';

type AiLimitSheetProps = {
  visible: boolean;
  canWatchAd: boolean;
  message?: string;
  onWatch: () => void;
  onClose: () => void;
};

const AiLimitSheet = ({
  visible,
  canWatchAd,
  message,
  onWatch,
  onClose,
}: AiLimitSheetProps) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}>
      <View style={tw`flex-1 justify-end`}>
        <Pressable
          testID="ai-limit-backdrop"
          accessibilityRole="button"
          accessibilityLabel={t('닫기')}
          style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
          onPress={onClose}
        />
        <View
          style={[
            tw`bg-[${designatedColor.SURFACE}] px-6 pt-6 pb-8`,
            {paddingBottom: 32 + insets.bottom},
          ]}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-4`}>
            {canWatchAd
              ? tServer(message ?? '') || t('오늘 무료 5번을 다 썼어요')
              : t('내일 다시 써 주세요')}
          </CustomText>
          {canWatchAd && (
            <TouchableOpacity
              testID="ai-limit-watch"
              accessibilityRole="button"
              style={tw`items-center py-3 bg-[${designatedColor.ACCENT}]`}
              onPress={onWatch}>
              <CustomText style={tw`text-[${designatedColor.ON_ACCENT}]`}>
                {t('광고 보고 3번 더')}
              </CustomText>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default AiLimitSheet;

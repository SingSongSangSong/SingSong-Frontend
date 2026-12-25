import React from 'react';
import {Modal, Pressable, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {LANGS, t} from '../../i18n';
import {useLangStore} from '../../store/useLangStore';
import CustomText from '../text/CustomText';

const LanguageSheet = ({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) => {
  const lang = useLangStore(state => state.lang);
  const setLang = useLangStore(state => state.setLang);
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('닫기')}
        style={tw`flex-1 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
        onPress={onClose}
      />
      <View
        style={[
          tw`bg-[${designatedColor.SURFACE}] px-6 pt-4`,
          {paddingBottom: insets.bottom + 16},
        ]}>
        {LANGS.map(({code, label}) => (
          <TouchableOpacity
            key={code}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{selected: code === lang}}
            onPress={() => {
              onClose();
              setLang(code);
            }}
            style={tw`py-3.5`}>
            <CustomText
              style={tw`text-[16px] text-[${
                code === lang ? designatedColor.ACCENT : designatedColor.TEXT
              }]`}>
              {label}
            </CustomText>
          </TouchableOpacity>
        ))}
      </View>
    </Modal>
  );
};

export {LanguageSheet};

import React, {useState} from 'react';
import {
  Modal,
  Pressable,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import tw from 'twrnc';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';

type Props = {
  visible: boolean;
  title: string;
  initialName?: string;
  onSubmit: (name: string) => void;
  onClose: () => void;
};

const KeepListNameSheet = ({
  visible,
  title,
  initialName = '',
  onSubmit,
  onClose,
}: Props) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(initialName);
  const trimmed = name.trim();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}>
      <View style={tw`flex-1 justify-end`}>
        <Pressable
          testID="keep-name-backdrop"
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
          onPress={onClose}
        />
        <View
          style={[
            tw`bg-[${designatedColor.SURFACE}] px-6 pt-6`,
            {paddingBottom: 32 + insets.bottom},
          ]}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-4`}>
            {title}
          </CustomText>
          <TextInput
            testID="keep-name-input"
            cursorColor={designatedColor.ACCENT}
            style={tw`p-3 border-[0.3px] border-[${designatedColor.LINE}] text-[${designatedColor.TEXT}]`}
            placeholder="보관함 이름"
            placeholderTextColor={designatedColor.TEXT_MUTED}
            maxLength={20}
            value={name}
            onChangeText={setName}
          />
          <TouchableOpacity
            testID="keep-name-submit"
            accessibilityRole="button"
            disabled={!trimmed}
            style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-4${
              trimmed ? '' : ' opacity-40'
            }`}
            onPress={() => onSubmit(trimmed)}>
            <CustomText
              style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
              확인
            </CustomText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default KeepListNameSheet;

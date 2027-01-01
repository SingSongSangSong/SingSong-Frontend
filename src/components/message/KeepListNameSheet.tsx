import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Switch,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import tw from 'twrnc';
import {SafeAreaView} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import KeepSlotLimit from './KeepSlotLimit';
import {KeepListSlots} from '../../types';
import useGuestLogin from '../../hooks/useGuestLogin';
import {t} from '../../i18n';

type FormProps = {
  title: string;
  initialName?: string;
  onSubmit: (name: string, isPublic: boolean) => void;
  // 새로 만들 때만: 공개 스위치(게스트는 안내 문구)를 보여준다
  showPublic?: boolean;
};

// 이미 열린 Modal 안에서도 쓴다: iOS는 Modal 위에 Modal을 또 띄우지 못한다.
export const KeepListNameForm = ({
  title,
  initialName = '',
  onSubmit,
  showPublic,
}: FormProps) => {
  const [name, setName] = useState(initialName);
  const [isPublic, setIsPublic] = useState(true);
  const {isGuest} = useGuestLogin('keep_list');
  const trimmed = name.trim();

  return (
    <>
      <CustomText style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-4`}>
        {title}
      </CustomText>
      <TextInput
        testID="keep-name-input"
        cursorColor={designatedColor.ACCENT}
        style={tw`p-3 border-[0.3px] border-[${designatedColor.LINE}] text-[${designatedColor.TEXT}]`}
        placeholder={t('보관함 이름')}
        placeholderTextColor={designatedColor.TEXT_MUTED}
        maxLength={20}
        value={name}
        onChangeText={setName}
      />
      {showPublic && isGuest === true ? (
        <CustomText
          testID="keep-public-guest"
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-4`}>
          {t('로그인하면 공개할 수 있어요')}
        </CustomText>
      ) : null}
      {showPublic && isGuest === false ? (
        <>
          <View style={tw`flex-row items-center justify-between mt-4`}>
            <CustomText
              style={tw`flex-1 text-[${designatedColor.TEXT_MUTED}] text-[13px] mr-3`}>
              {t('공개하면 닉네임과 함께 다른 사람에게 보여요')}
            </CustomText>
            <Switch
              testID="keep-public-switch"
              accessibilityLabel={t('공개')}
              value={isPublic}
              onValueChange={setIsPublic}
              trackColor={{true: designatedColor.ACCENT}}
            />
          </View>
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] mt-1`}>
            {t('곡이 3개 이상이면 둘러보기에 보여요')}
          </CustomText>
        </>
      ) : null}
      <TouchableOpacity
        testID="keep-name-submit"
        accessibilityRole="button"
        disabled={!trimmed}
        style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-4${
          trimmed ? '' : ' opacity-40'
        }`}
        onPress={() => onSubmit(trimmed, !!showPublic && isGuest === false && isPublic)}>
        <CustomText style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
          {t('확인')}
        </CustomText>
      </TouchableOpacity>
    </>
  );
};

type Props = FormProps & {
  visible: boolean;
  onClose: () => void;
  // 있으면 이름 입력 대신 보관함 한도 안내를 보여준다
  limit?: KeepListSlots | null;
};

const KeepListNameSheet = ({visible, onClose, limit, ...form}: Props) => {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={tw`flex-1 justify-end`}>
        <Pressable
          testID="keep-name-backdrop"
          accessibilityRole="button"
          accessibilityLabel={t('닫기')}
          style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
          onPress={onClose}
        />
        {/* Modal은 내비게이션 바 밑까지 그려진다 — 훅 값(본 창 기준)이 아니라 이 창의 inset을 쓴다 */}
        <SafeAreaView
          edges={['bottom']}
          style={tw`bg-[${designatedColor.SURFACE}] px-6 pt-6 pb-8 rounded-t-xl`}>
          {limit ? (
            <KeepSlotLimit slots={limit} onLeave={onClose} />
          ) : (
            <KeepListNameForm {...form} />
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default KeepListNameSheet;

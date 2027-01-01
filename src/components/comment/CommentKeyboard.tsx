import React, {useState} from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Keyboard,
  InputAccessoryView,
  useWindowDimensions,
} from 'react-native';
import type {TextInputInstance} from 'react-native';
import tw from 'twrnc';
import SendIcon from '../../assets/svg/send.svg';
import {IconButton} from '../button/IconButton';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import useGuestLogin from '../../hooks/useGuestLogin';
import {t} from '../../i18n';

// IconButton 은 TEXT 색을 넣으므로, 보내기 아이콘만 강조색으로 덮는다.
const AccentSendIcon = (props: any) => (
  <SendIcon {...props} color={designatedColor.ACCENT} />
);

interface CommentKeyboardProps {
  onSendPress: (content: string) => void;
  reply?: boolean;
  inputRef?: React.RefObject<TextInputInstance | null>;
}

export const CommentKeyboard: React.FC<CommentKeyboardProps> = ({
  onSendPress,
  reply = false,
  inputRef = null,
}) => {
  const [comment, setComment] = useState('');
  const [inputHeight, setInputHeight] = useState(0);
  const {isGuest, goLogin} = useGuestLogin('comment');
  const handleOnSendPress = () => {
    onSendPress(comment);
    setComment('');
    Keyboard.dismiss();
  };

  // const {width} = useWindowDimensions();

  if (isGuest === null) {
    return null;
  }
  if (isGuest) {
    return (
      <View style={tw`bg-[${designatedColor.BACKGROUND_BLACK}] w-full py-4`}>
        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.8}
          onPress={goLogin}
          style={tw`mx-2 p-3 rounded-xl items-center bg-[${designatedColor.SURFACE}]`}>
          <CustomText style={tw`text-[${designatedColor.ACCENT}] font-bold`}>
            {reply ? t('로그인하고 답글 남기기') : t('로그인하고 댓글 남기기')}
          </CustomText>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    // <InputAccessoryView
    //   style={[tw`bg-[${designatedColor.BACKGROUND_BLACK}] w-full`]}>
    <View style={[tw`bg-[${designatedColor.BACKGROUND_BLACK}] w-full`]}>
      <View
        style={tw`flex-row items-center py-4 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
        <TextInput
          cursorColor={designatedColor.ACCENT}
          style={[
            tw`flex-1 bg-[${designatedColor.SURFACE}] text-[${designatedColor.TEXT}] p-3 rounded-xl mx-2`,
            {height: Math.min(Math.max(40, inputHeight), 60)}, // 최소 1줄, 최대 2줄 높이로 설정
          ]}
          ref={inputRef}
          value={comment}
          onChangeText={setComment}
          placeholder={
            reply ? t('답글을 입력해주세요.') : t('댓글을 입력해주세요.')
          }
          placeholderTextColor={designatedColor.TEXT_MUTED}
          multiline={true} // 멀티라인 활성화
          scrollEnabled={true} // 입력이 많아지면 스크롤 가능
          onContentSizeChange={event =>
            setInputHeight(event.nativeEvent.contentSize.height)
          } // 텍스트 입력 시 높이 조절
        />
        <View style={tw`pr-4`}>
          <IconButton
            Icon={AccentSendIcon}
            onPress={handleOnSendPress}
            size={24}
          />
        </View>
      </View>
      {/* </InputAccessoryView> */}
    </View>
  );
};

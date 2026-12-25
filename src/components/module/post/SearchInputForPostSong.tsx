import React from 'react';
import {View, TextInput, TouchableOpacity, Platform} from 'react-native';
import type {TextInputInstance} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import tw from 'twrnc';
import RoundDeleteIcon from '../../../assets/svg/roundDelete.svg';
import ArrowLeftIcon from '../../../assets/svg/arrowLeft.svg';
import SearchIcon from '../../../assets/svg/search.svg';
import {designatedColor} from '../../../constants';
import {t} from '../../../i18n';

type SearchInputForPostSongProps = {
  inputText: string;
  setInputText: (inputText: string) => void;
  handleOnPressBack: () => void;
  handleOnSubmit: () => void;
  handleInputFocus: () => void;
  inputRef?: React.RefObject<TextInputInstance | null>;
};

const SearchInputForPostSong = ({
  inputText,
  setInputText,
  handleOnPressBack,
  handleOnSubmit,
  handleInputFocus,
  inputRef,
}: SearchInputForPostSongProps) => {
  return (
    <View
      style={tw`flex-row items-center bg-[${designatedColor.BACKGROUND_BLACK}] p-3`}>
      <View
        style={tw`flex-1 flex-row items-center rounded-[14px] px-3 bg-[${designatedColor.SURFACE}]`}>
        {Platform.OS === 'ios' ? (
          <SearchIcon
            color={designatedColor.TEXT}
            width={20}
            height={20}
            style={tw`mr-3`}
          />
        ) : (
          <Icon
            name="search"
            size={20}
            color={designatedColor.TEXT_MUTED}
            style={tw`mr-3`}
          />
        )}
        <TextInput
          cursorColor={designatedColor.ACCENT}
          ref={inputRef}
          style={tw`flex-1 text-[${designatedColor.TEXT}] min-h-[40px]`}
          placeholder={t('노래 제목/가수 이름/노래방 번호')}
          placeholderTextColor={designatedColor.TEXT_MUTED}
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={handleOnSubmit} // 엔터 키를 눌렀을 때 handleOnSubmit 호출
          returnKeyType="search" // 키보드에서 표시되는 엔터 키를 "search"로 설정 (옵션)
          onFocus={handleInputFocus}
        />
        {inputText != '' && (
          <TouchableOpacity
            onPress={() => {
              setInputText('');
            }}
            style={tw`p-2 pr-0`}>
            <RoundDeleteIcon />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export {SearchInputForPostSong};

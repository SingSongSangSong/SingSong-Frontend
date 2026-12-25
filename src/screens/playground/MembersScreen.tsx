import React, {useCallback, useRef, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {ScrollView, TextInput, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {PartyButton} from '../../components/module/PartyButton';
import {designatedColor} from '../../constants';
import usePartyStore, {MAX_MEMBERS} from '../../store/usePartyStore';
import {t} from '../../i18n';

function MembersScreen({navigation}: {navigation: {goBack: () => void}}) {
  const {members, add, remove, expireIfStale} = usePartyStore();
  useFocusEffect(useCallback(() => expireIfStale(), [expireIfStale]));
  const [name, setName] = useState('');
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const submit = () => {
    if (add(name)) {
      setName('');
      inputRef.current?.clear(); // iOS 한글 입력은 state만 비우면 글자가 남는다
    }
  };
  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}
      contentContainerStyle={tw`px-4 pb-10`}
      keyboardShouldPersistTaps="handled">
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold mt-4`}>
        {t('오늘 같이 온 사람')}
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
        {t('룰렛·사다리·듀엣이 이 이름으로 돌아가요 (최대 {n}명)', {
          n: MAX_MEMBERS,
        })}
      </CustomText>
      <View style={tw`flex-row items-center mt-5`}>
        <TextInput
          ref={inputRef}
          value={name}
          blurOnSubmit={false}
          onChangeText={setName}
          onSubmitEditing={submit}
          placeholder={t('이름 또는 별명')}
          placeholderTextColor={designatedColor.TEXT_MUTED}
          maxLength={8}
          returnKeyType="done"
          accessibilityLabel={t('이름')}
          style={tw`flex-1 min-h-[48px] rounded-[14px] px-4 text-[16px] text-[${designatedColor.TEXT}] bg-[${designatedColor.SURFACE}]`}
        />
        <TouchableOpacity
          onPress={submit}
          accessibilityRole="button"
          accessibilityLabel={t('추가')}
          style={tw`ml-2 min-h-[48px] px-5 rounded-[14px] items-center justify-center bg-[${designatedColor.ACCENT}]`}>
          <CustomText
            style={tw`text-[${designatedColor.ON_ACCENT}] font-bold text-[16px]`}>
            {t('추가')}
          </CustomText>
        </TouchableOpacity>
      </View>
      <View style={tw`flex-row flex-wrap mt-4`}>
        {members.map(m => (
          <TouchableOpacity
            key={m}
            onPress={() => remove(m)}
            accessibilityRole="button"
            accessibilityLabel={t('{name} 빼기', {name: m})}
            style={tw`flex-row items-center min-h-[40px] px-4 rounded-full mr-2 mb-2 bg-[${designatedColor.SURFACE}]`}>
            <CustomText style={tw`text-[${designatedColor.TEXT}] text-[15px]`}>
              {m}
            </CustomText>
            <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] ml-2`}>
              ✕
            </CustomText>
          </TouchableOpacity>
        ))}
      </View>
      {members.length >= 2 ? (
        <PartyButton
          label={t('완료')}
          onPress={() => navigation.goBack()}
          primary
        />
      ) : null}
    </ScrollView>
  );
}

export default MembersScreen;

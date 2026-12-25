import React, {useState} from 'react';
import {ScrollView, TextInput} from 'react-native';
import {useQuery} from '@tanstack/react-query';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {PartyButton} from '../../components/module/PartyButton';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getMember} from '../../api/member-api';
import {openRoom} from '../../api/room-api';
import useRoomStore, {lastRoomCode} from '../../store/useRoomStore';
import {PlaygroundStackParamList} from '../../types';
import {logButtonClick, showToast} from '../../utils';
import {statusOf} from '../../utils/game';
import {
  cleanRoomCode,
  defaultRoomName,
  ROOM_NAME_MAX,
  roomNameTooLong,
  validRoomName,
} from '../../utils/room';
import {t} from '../../i18n';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_ROOM_START
>;

const Heading = ({children}: {children: string}) => (
  <CustomText
    style={tw`text-[${designatedColor.TEXT}] text-[18px] font-bold mt-8 mb-3`}>
    {children}
  </CustomText>
);

// 방을 새로 열거나, 친구가 연 방에 코드로 들어간다. 게스트도 된다.
function RoomStartScreen({navigation}: Props) {
  // 회원 정보 store는 설정 화면을 열어야 채워져서 직접 읽는다
  const member = useQuery({queryKey: ['member'], queryFn: getMember});
  const last = useRoomStore(lastRoomCode);
  const [typed, setTyped] = useState<string | null>(null);
  const [codeText, setCodeText] = useState('');
  const [busy, setBusy] = useState(false);
  const name = typed ?? defaultRoomName(member.data?.data?.nickname);
  const code = cleanRoomCode(codeText);
  const wrongCode = !code && codeText.replace(/\s/g, '').length >= 6;

  const enter = (params: {code: string; hostKey?: string}) =>
    navigation.replace(playgroundStackNavigations.PLAYGROUND_ROOM, params);

  const open = async () => {
    logButtonClick('room_open');
    setBusy(true);
    try {
      enter(await openRoom(name.trim()));
    } catch (e) {
      showToast(
        statusOf(e) === 429
          ? t('오늘은 방을 더 열 수 없어요')
          : t('잠시 후 다시 시도해 주세요'),
      );
      setBusy(false);
    }
  };

  const input = tw`min-h-[48px] rounded-[14px] px-4 text-[16px] text-[${designatedColor.TEXT}] bg-[${designatedColor.SURFACE}]`;
  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}
      contentContainerStyle={tw`px-4 pb-32`}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-4`}>
        {t(
          '부를 곡을 같이 골라 한 번에 예약하고, 순서 정하기와 미션도 해요. 친구는 앱이 없어도 QR로 들어와요.',
        )}
      </CustomText>

      <Heading>{t('방 열기')}</Heading>
      <TextInput
        value={name}
        onChangeText={setTyped}
        placeholder={t('이름 또는 별명')}
        placeholderTextColor={designatedColor.TEXT_MUTED}
        returnKeyType="done"
        accessibilityLabel={t('내 이름')}
        style={input}
      />
      {roomNameTooLong(name) ? (
        <CustomText style={tw`text-[${designatedColor.RED}] text-[13px] mt-2`}>
          {t('{n}자까지 쓸 수 있어요', {n: ROOM_NAME_MAX})}
        </CustomText>
      ) : null}
      <PartyButton
        label={t('방 열기')}
        onPress={open}
        disabled={busy || !validRoomName(name)}
        primary
      />

      <Heading>{t('코드로 들어가기')}</Heading>
      <TextInput
        value={codeText}
        onChangeText={setCodeText}
        placeholder={t('코드 6자리나 받은 링크')}
        placeholderTextColor={designatedColor.TEXT_MUTED}
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="done"
        accessibilityLabel={t('방 코드')}
        style={input}
      />
      {wrongCode ? (
        <CustomText style={tw`text-[${designatedColor.RED}] text-[13px] mt-2`}>
          {t('코드를 다시 확인해 주세요. 0, O, 1, I, L은 쓰지 않아요')}
        </CustomText>
      ) : null}
      <PartyButton
        label={t('들어가기')}
        onPress={() => {
          logButtonClick('room_join');
          enter({code});
        }}
        disabled={busy || !code}
      />
      {last ? (
        <PartyButton
          label={t('마지막에 들어간 방 열기')}
          onPress={() => enter({code: last})}
          disabled={busy}
        />
      ) : null}
    </ScrollView>
  );
}

export default RoomStartScreen;

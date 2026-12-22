import React, {useRef, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Share from 'react-native-share';
import {captureRef} from 'react-native-view-shot';
import tw from 'twrnc';
import {SafeAreaView} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {PartyButton} from '../module/PartyButton';
import QrCode from '../module/QrCode';
import {RequestedSong, SongRequestLink} from '../../types';
import {statusOf} from '../../utils/game';
import {
  REQUEST_NAME_MAX,
  requesterText,
  requestTime,
} from '../../utils/songRequest';

// 400은 이름이 안 되는 경우뿐이다(눈에 안 보이는 글자만 쓴 이름 등)
export const requestError = (e: unknown) =>
  statusOf(e) === 400 ? '다른 이름을 써 주세요' : '잠시 후 다시 시도해 주세요';

// maxLength를 쓰지 않는다: iOS 한글 입력에서 마지막 글자의 받침이 안 쳐진다.
export const RequestNameInput = ({
  value,
  onChangeText,
}: {
  value: string;
  onChangeText: (text: string) => void;
}) => (
  <>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder="이름 또는 별명"
      placeholderTextColor={designatedColor.TEXT_MUTED}
      returnKeyType="done"
      accessibilityLabel="친구에게 보일 이름"
      style={tw`min-h-[48px] rounded-[14px] px-4 text-[16px] text-[${designatedColor.TEXT}] bg-[${designatedColor.SURFACE}]`}
    />
    {tooLong(value) ? (
      <CustomText style={tw`text-[${designatedColor.RED}] text-[13px] mt-2`}>
        {`${REQUEST_NAME_MAX}자까지 쓸 수 있어요`}
      </CustomText>
    ) : null}
  </>
);
const tooLong = (name: string) => [...name.trim()].length > REQUEST_NAME_MAX;
export const validRequestName = (name: string) =>
  name.trim() !== '' && !tooLong(name);

const Title = ({children}: {children: string}) => (
  <CustomText
    style={tw`text-[${designatedColor.TEXT}] text-[18px] font-bold mb-2`}>
    {children}
  </CustomText>
);

const Row = ({
  label,
  hint,
  danger,
  disabled,
  onPress,
}: {
  label: string;
  hint?: string; // 보이는 글이 짧을 때 읽어 줄 이름
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={hint ?? label}
    disabled={disabled}
    onPress={onPress}
    style={tw`min-h-[48px] justify-center ${disabled ? 'opacity-50' : ''}`}>
    <CustomText
      style={tw`text-[${
        danger ? designatedColor.RED : designatedColor.TEXT
      }] text-[16px]`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

// 토스트는 Modal 아래에 깔려 안 보여서 시트 안에 적는다
const SheetError = ({text}: {text: string | null}) =>
  text ? (
    <CustomText style={tw`text-[${designatedColor.RED}] text-[13px] mb-2`}>
      {text}
    </CustomText>
  ) : null;

// 시트에서 누른 일을 한 번에 하나씩 보낸다. 실패하면 시트에 남아 알린다.
export const useSheetAction = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clearError = () => setError(null);
  const run = async (action: () => Promise<void>) => {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(requestError(e));
    } finally {
      setBusy(false);
    }
  };
  return {busy, error, run, clearError};
};
export type SheetAction = ReturnType<typeof useSheetAction>;

const SongRequestSheet = ({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) => (
  <Modal
    transparent
    visible={visible}
    animationType="slide"
    onRequestClose={onClose}>
    <KeyboardAvoidingView behavior="padding" style={tw`flex-1 justify-end`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="닫기"
        style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
        onPress={onClose}
      />
      <SafeAreaView
        edges={['bottom']}
        style={tw`bg-[${designatedColor.BG}] px-6 pt-6 pb-6 rounded-t-[24px] max-h-[85%]`}>
        <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  </Modal>
);

// ⋯ : 지우기 / 신고하고 그만 받기. 같은 곡을 여럿이 신청했으면 누구를 신고할지 고른다.
export const RequestMenu = ({
  song,
  action: {busy, error, run},
  onDelete,
  onReport,
}: {
  song: RequestedSong;
  action: SheetAction;
  onDelete: () => Promise<void>;
  onReport: (requestId: number) => Promise<void>;
}) => {
  const [choosing, setChoosing] = useState(false);
  const report = (requestId: number) => run(() => onReport(requestId));
  return (
    <>
      <Title>{choosing ? '누구의 신청을 그만 받을까요?' : song.songName}</Title>
      <SheetError text={error} />
      {choosing ? (
        song.requests.map(r => (
          <Row
            key={r.requestId}
            label={`${r.nickname} · ${requestTime(r.createdAt)}`}
            hint={`${r.nickname} ${requestTime(r.createdAt)} 신고하기`}
            danger
            disabled={busy}
            onPress={() => report(r.requestId)}
          />
        ))
      ) : (
        <>
          <Row label="지우기" disabled={busy} onPress={() => run(onDelete)} />
          <Row
            label="신고하고 그만 받기"
            danger
            disabled={busy}
            onPress={() =>
              song.requests.length > 1
                ? setChoosing(true)
                : report(song.requests[0].requestId)
            }
          />
        </>
      )}
    </>
  );
};

export const PickedRequest = ({
  song,
  onAgain,
  onClose,
}: {
  song: RequestedSong;
  onAgain?: () => void;
  onClose: () => void;
}) => (
  <>
    <CustomText
      style={tw`text-[${designatedColor.TEXT_MUTED}] text-center mt-2`}>
      이번 곡은
    </CustomText>
    <CustomText
      testID="picked-song"
      style={tw`text-[${designatedColor.TEXT}] text-[26px] font-bold text-center mt-3`}>
      {song.songName}
    </CustomText>
    <CustomText
      style={tw`text-[${designatedColor.TEXT}] text-[16px] text-center mt-1`}>
      {song.singerName}
    </CustomText>
    <CustomText
      style={tw`text-[${designatedColor.ACCENT}] text-[22px] font-bold text-center mt-3`}>
      {`TJ ${song.songNumber}`}
    </CustomText>
    <CustomText
      style={tw`text-[${designatedColor.TEXT_MUTED}] text-center mt-2 mb-3`}>
      {`신청: ${requesterText(song.requests)}`}
    </CustomText>
    {onAgain ? <PartyButton label="다시 뽑기" onPress={onAgain} /> : null}
    <PartyButton label="좋아요" onPress={onClose} primary />
  </>
);

// 흰 카드 전체가 공유되는 그림이다.
export const RequestQr = ({link}: {link: SongRequestLink}) => {
  const card = useRef<React.ElementRef<typeof View>>(null);
  const share = async () => {
    try {
      const url = await captureRef(card, {format: 'png', quality: 1});
      await Share.open({url});
    } catch (e: any) {
      // 사용자가 공유 시트를 닫은 경우는 오류가 아니다.
      if (!/did not share|cancel/i.test(String(e?.message))) {
        Alert.alert('공유하지 못했어요');
      }
    }
  };
  return (
    <>
      <View
        ref={card}
        collapsable={false}
        style={tw`self-center items-center rounded-[20px] px-6 pt-6 pb-5 bg-[${designatedColor.FIXED_WHITE}]`}>
        <CustomText
          style={tw`text-[${designatedColor.FIXED_BLACK}] text-[18px] font-bold text-center`}>
          {`${link.displayName}에게 노래 신청하기`}
        </CustomText>
        <QrCode value={link.url} size={220} />
        <CustomText
          style={tw`text-[${designatedColor.FIXED_BLACK}] text-[13px]`}>
          카메라로 찍으면 앱 없이 신청할 수 있어요
        </CustomText>
        <CustomText
          style={tw`text-[${designatedColor.FIXED_BLACK}] text-[13px] font-bold mt-2`}>
          싱송생송
        </CustomText>
      </View>
      <PartyButton label="이미지로 공유하기" onPress={share} primary />
    </>
  );
};

export const RequestSettings = ({
  link,
  action: {busy, error, run},
  onRename,
  onToggle,
  onRotate,
  onClear,
  onUnblock,
}: {
  link: SongRequestLink;
  action: SheetAction;
  onRename: (displayName: string) => Promise<void>;
  onToggle: (isOpen: boolean) => Promise<void>;
  onRotate: () => Promise<void>;
  onClear: () => Promise<void>;
  onUnblock: () => Promise<void>;
}) => {
  const [name, setName] = useState(link.displayName);
  const next = name.trim();
  const ask = (
    title: string,
    message: string,
    yes: string,
    action: () => Promise<void>,
  ) =>
    Alert.alert(title, message, [
      {text: '취소', style: 'cancel'},
      {text: yes, style: 'destructive', onPress: () => run(action)},
    ]);
  return (
    <>
      <Title>신청곡 설정</Title>
      <SheetError text={error} />
      <CustomText
        style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mb-2`}>
        친구에게 보일 이름
      </CustomText>
      <RequestNameInput value={name} onChangeText={setName} />
      <PartyButton
        label="이름 저장"
        disabled={busy || !validRequestName(name) || next === link.displayName}
        onPress={() => run(() => onRename(next))}
      />
      <View style={tw`min-h-[48px] mt-4 flex-row items-center justify-between`}>
        <CustomText style={tw`text-[${designatedColor.TEXT}] text-[16px]`}>
          신청 받기
        </CustomText>
        <Switch
          accessibilityLabel="신청 받기"
          style={tw`self-center`}
          value={link.isOpen}
          disabled={busy}
          onValueChange={isOpen => run(() => onToggle(isOpen))}
          trackColor={{true: designatedColor.ACCENT}}
        />
      </View>
      <Row
        label="새 링크 만들기"
        disabled={busy}
        onPress={() =>
          ask(
            '새 링크 만들기',
            '옛 링크는 바로 닫혀요. 새로 만들까요?',
            '새로 만들기',
            onRotate,
          )
        }
      />
      <Row
        label="막은 사람 모두 풀기"
        disabled={busy}
        onPress={() => run(onUnblock)}
      />
      <Row
        label="받은 신청 모두 지우기"
        danger
        disabled={busy}
        onPress={() =>
          ask(
            '받은 신청 모두 지우기',
            '받은 신청곡을 모두 지울까요?',
            '모두 지우기',
            onClear,
          )
        }
      />
    </>
  );
};

export default SongRequestSheet;

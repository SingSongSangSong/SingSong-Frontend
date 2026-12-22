import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import tw from 'twrnc';
import {SafeAreaView} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {PartyButton} from '../module/PartyButton';
import {RequestedSong} from '../../types';
import {requesterText} from '../../utils/songRequest';

const RETRY = '잠시 후 다시 시도해 주세요';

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
const useSheetAction = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (action: () => Promise<void>) => {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch {
      setError(RETRY);
    } finally {
      setBusy(false);
    }
  };
  return {busy, error, run};
};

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
  onDelete,
  onReport,
}: {
  song: RequestedSong;
  onDelete: () => Promise<void>;
  onReport: (requestId: number) => Promise<void>;
}) => {
  const {busy, error, run} = useSheetAction();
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
            label={r.nickname}
            hint={`${r.nickname} 신고하기`}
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

export default SongRequestSheet;

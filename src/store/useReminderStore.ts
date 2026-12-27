import {create} from 'zustand';

// 신곡·또래 차트는 서버 푸시, 주말은 이 폰에 예약하는 알림.
export type PushKinds = {
  newSong: boolean;
  peerChart: boolean;
  weekend: boolean;
};

export const ALL_KINDS: PushKinds = {
  newSong: true,
  peerChart: true,
  weekend: true,
};

type ReminderState = {
  sheetVisible: boolean;
  agreed: boolean; // 저장된 동의를 따라간다(reminder.ts가 맞춘다)
  kinds: PushKinds; // agreed일 때만 뜻이 있다
  askingPermission: boolean; // 휴대폰 권한 창이 떠 있는 동안
};

const useReminderStore = create<ReminderState>(() => ({
  sheetVisible: false,
  agreed: false,
  kinds: ALL_KINDS,
  askingPermission: false,
}));

export default useReminderStore;

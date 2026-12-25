import {create} from 'zustand';

type ReminderState = {
  sheetVisible: boolean;
  agreed: boolean; // 저장된 동의를 따라간다(reminder.ts가 맞춘다)
  askingPermission: boolean; // 휴대폰 권한 창이 떠 있는 동안
};

const useReminderStore = create<ReminderState>(() => ({
  sheetVisible: false,
  agreed: false,
  askingPermission: false,
}));

export default useReminderStore;

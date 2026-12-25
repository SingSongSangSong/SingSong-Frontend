import {create} from 'zustand';

type ReminderState = {
  sheetVisible: boolean;
  agreed: boolean; // 저장된 동의를 따라간다(reminder.ts가 맞춘다)
};

const useReminderStore = create<ReminderState>(() => ({
  sheetVisible: false,
  agreed: false,
}));

export default useReminderStore;

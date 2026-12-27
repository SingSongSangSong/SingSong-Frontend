import * as amplitude from '@amplitude/analytics-react-native';
import {create} from 'zustand';
import {getLang} from '../i18n';

export type BigNumberSong = {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
};
export type BigNumberFrom = 'search' | 'keep' | 'starter' | 'song';

type BigNumberState = {
  song: BigNumberSong | null;
  close: () => void;
};

const useBigNumberStore = create<BigNumberState>(set => ({
  song: null,
  close: () => set({song: null}),
}));

export const openBigNumber = (song: BigNumberSong, from: BigNumberFrom) => {
  if (getLang() === 'ko') {
    return;
  }
  amplitude.track('big_number_open', {from});
  useBigNumberStore.setState({song});
};

export default useBigNumberStore;

import type {Lang} from '../i18n';

export type SongKind = 'kpop' | 'jpop' | 'cpop' | 'pop';

// 자기 말로 적힌 이름이라 번역하지 않는다
export const SONG_KINDS: {key: SongKind; label: string}[] = [
  {key: 'kpop', label: 'K-pop'},
  {key: 'cpop', label: '中文歌'},
  {key: 'jpop', label: '日本の曲'},
  {key: 'pop', label: 'Pop'},
];

// 아직 안 고른 사람에게 보일 종류
export const defaultKinds = (lang: Lang): SongKind[] => {
  switch (lang) {
    case 'ja':
      return ['jpop', 'kpop'];
    case 'zh':
    case 'zh-TW':
      return ['cpop', 'kpop'];
    default:
      return ['kpop', 'pop'];
  }
};

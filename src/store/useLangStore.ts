import AsyncStorage from '@react-native-async-storage/async-storage';
import {create} from 'zustand';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../constants/userInfo';
import {applyLang, Lang, LANGS} from '../i18n';
import {THEME_MODE} from './useThemeStore';

export const LANG = 'LANG';

// 이 중 하나라도 있으면 언어 고르기가 생기기 전부터 쓰던 사람이다
const USED_BEFORE = [ACCESS_TOKEN, REFRESH_TOKEN, 'isGuest', THEME_MODE];

const isLang = (v: string | null): v is Lang => LANGS.some(l => l.code === v);

export const toLang = (locale: string): Lang => {
  const [code, ...rest] = locale.toLowerCase().split(/[-_]/);
  // 간체라고 적혀 있지 않으면 대만·홍콩·마카오는 번체다
  if (code === 'zh' && !rest.includes('hans')) {
    return rest.some(r => ['hant', 'tw', 'hk', 'mo'].includes(r))
      ? 'zh-TW'
      : 'zh';
  }
  // 옛 안드로이드는 인도네시아어를 in이라고 준다
  const lang = code === 'in' ? 'id' : code;
  return isLang(lang) ? lang : 'en';
};

const phoneLang = () =>
  toLang(Intl.DateTimeFormat().resolvedOptions().locale ?? '');

type LangState = {
  lang: Lang;
  ready: boolean;
  notice: Lang | null; // 쓰던 사람에게 언어를 바꿀 수 있다고 이 언어로 한 번 알린다
  init: () => Promise<void>;
  setLang: (lang: Lang) => Promise<void>;
};

const save = async (lang: Lang) => {
  try {
    await AsyncStorage.setItem(LANG, lang);
  } catch (e) {
    console.warn('언어 저장 실패:', e);
  }
};

export const useLangStore = create<LangState>((set, get) => ({
  lang: 'ko',
  ready: false,
  notice: null,
  init: async () => {
    if (get().ready) {
      return;
    }
    let lang: Lang = 'ko';
    let notice: Lang | null = null;
    try {
      const saved = await AsyncStorage.getItem(LANG);
      if (isLang(saved)) {
        lang = saved;
      } else {
        const before = await Promise.all(
          USED_BEFORE.map(key => AsyncStorage.getItem(key)),
        );
        const phone = phoneLang();
        if (before.some(Boolean)) {
          notice = phone === 'ko' ? null : phone;
        } else {
          lang = phone;
        }
        await save(lang);
      }
    } catch (e) {
      console.warn('언어 읽기 실패:', e);
    }
    applyLang(lang);
    set({lang, notice, ready: true});
  },
  setLang: async lang => {
    applyLang(lang);
    set({lang});
    await save(lang);
  },
}));

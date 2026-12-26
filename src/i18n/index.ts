import en from './en';
import id from './id';
import ja from './ja';
import th from './th';
import vi from './vi';
import zh from './zh';
import zhTW from './zhTW';

export type Lang = 'ko' | 'en' | 'vi' | 'th' | 'id' | 'zh' | 'zh-TW' | 'ja';

export const LANGS: {code: Lang; label: string}[] = [
  {code: 'ko', label: '한국어'},
  {code: 'en', label: 'English'},
  {code: 'vi', label: 'Tiếng Việt'},
  {code: 'th', label: 'ภาษาไทย'},
  {code: 'id', label: 'Bahasa Indonesia'},
  {code: 'zh', label: '简体中文'},
  {code: 'zh-TW', label: '繁體中文'},
  {code: 'ja', label: '日本語'},
];

type Vars = Record<string, string | number>;

const tables: Record<Lang, Map<string, string>> = {
  ko: new Map(),
  en: new Map(Object.entries(en)),
  vi: new Map(Object.entries(vi)),
  th: new Map(Object.entries(th)),
  id: new Map(Object.entries(id)),
  zh: new Map(Object.entries(zh)),
  'zh-TW': new Map(Object.entries(zhTW)),
  ja: new Map(Object.entries(ja)),
};

let current: Lang = 'ko';

export const getLang = () => current;

// 화면을 다시 그리는 것은 App.tsx의 key가 한다(색을 바꾸는 applyThemeMode와 같다)
export const applyLang = (lang: Lang) => {
  current = lang;
};

export const tIn = (lang: Lang, ko: string, vars: Vars = {}) => {
  const text =
    lang === 'ko' ? ko : tables[lang].get(ko) ?? tables.en.get(ko) ?? ko;
  // {n}은 값, {n|song|songs}는 n이 1이면 앞, 아니면 뒤
  return text.replace(
    /\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g,
    (whole, key, one, many) => {
      if (!(key in vars)) {
        return whole;
      }
      return one === undefined
        ? String(vars[key])
        : Number(vars[key]) === 1
        ? one
        : many;
    },
  );
};

// 열쇠는 한국어 문장이다. 번역이 없으면 영어, 영어도 없으면 한국어를 보인다.
export const t = (ko: string, vars?: Vars) => tIn(current, ko, vars);

// 한국어가 아닌 화면의 날짜. 태국어가 불기로 적지 않게 달력을 정해 둔다.
export const localDate = (date: Date, withYear = false) =>
  new Intl.DateTimeFormat(`${current}-u-ca-gregory`, {
    month: 'short',
    day: 'numeric',
    ...(withYear && {year: 'numeric'}),
  }).format(date);

// 파일을 읽을 때 정해지는 상수에 쓴다. 그대로 돌려주므로 그릴 때 t로 감싼다.
export const msg = <T extends string>(ko: T) => ko;

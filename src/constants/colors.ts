const randomColor = [
  '#F7F4C1',
  '#F2D7B4',
  '#D5EDB5',
  '#C5E7F2',
  '#E6E3A6',
  '#EDD9A3',
  '#C8E8A1',
  '#B3DDEE',
  '#F9F7D8',
  '#F3E0C9',
] as const;

type ThemeMode = 'dark' | 'light';

// 의미 이름 10개 + 모드와 무관한 고정색. 기존 이름은 아래 palette()가 이 의미 이름에 붙인다.
type Semantic = {
  BG: string;
  SURFACE: string;
  LINE: string;
  LINE_STRONG: string;
  TEXT: string;
  TEXT_MUTED: string;
  ACCENT: string;
  ACCENT_SOFT: string;
  ON_ACCENT: string;
  SECONDARY: string;
};

const palette = (c: Semantic) =>
  ({
    BG: c.BG,
    SURFACE: c.SURFACE,
    LINE: c.LINE,
    LINE_STRONG: c.LINE_STRONG,
    TEXT: c.TEXT,
    TEXT_MUTED: c.TEXT_MUTED,
    ACCENT: c.ACCENT,
    ACCENT_SOFT: c.ACCENT_SOFT,
    ON_ACCENT: c.ON_ACCENT,
    SECONDARY: c.SECONDARY,
    FIXED_WHITE: '#FFFFFF',
    FIXED_BLACK: '#000000',
    // 모드와 무관한 색
    KAKAO_YELLOW: '#FEE500',
    TJORANGE: '#FF5603',
    GREEN: '#1DB954',
    RED: '#EE4E4E',
    RED2: '#B8001F',
    // 기존 이름 -> 의미 이름
    BACKGROUND: c.BG,
    BACKGROUND_BLACK: c.BG,
    GRAY: c.BG,
    BLACK: c.BG,
    APPLE_BLACK: c.BG,
    BACKGROUND_GRAY: c.SURFACE,
    HOT_TRENDING_COLOR: c.SURFACE,
    GRAY5: c.LINE,
    GRAY4: c.LINE_STRONG,
    GRAY1: c.TEXT_MUTED,
    GRAY2: c.TEXT_MUTED,
    GRAY3: c.TEXT_MUTED,
    DARK_GRAY: c.TEXT_MUTED,
    BEIGE: c.TEXT_MUTED,
    KEEP_EMPTY: c.TEXT_MUTED,
    WHITE: c.TEXT,
    TEXT_WHITE: c.TEXT,
    LIGHT_GRAY: c.TEXT,
    GRAY_E5: c.TEXT,
    VIOLET: c.ACCENT,
    VIOLET2: c.ACCENT,
    VIOLET3: c.ACCENT,
    VIOLET4: c.ACCENT,
    PURPLE: c.ACCENT,
    LIGHT_BLUE: c.ACCENT,
    MINT: c.ACCENT,
    KEEP_FILLED: c.SECONDARY,
    YELLOW: c.SECONDARY,
    PINK: c.SECONDARY, // 좋아요 표시
    PINK2: c.SECONDARY,
    PINK0: c.SECONDARY,
    INDI_PINK: c.SECONDARY,
    ORANGE: c.SECONDARY, // LIVE 태그
  } as const);

type Palette = Record<keyof ReturnType<typeof palette>, string>;

const palettes: Record<ThemeMode, Palette> = {
  dark: palette({
    BG: '#0E0F12',
    SURFACE: '#17191E',
    LINE: '#22252C',
    LINE_STRONG: '#3A3F49',
    TEXT: '#F2F4F7',
    TEXT_MUTED: '#8B93A1',
    ACCENT: '#2BB3E0',
    ACCENT_SOFT: '#17191E',
    ON_ACCENT: '#06222C',
    SECONDARY: '#FFC533',
  }),
  light: palette({
    BG: '#FFFFFF',
    SURFACE: '#F2F4F7',
    LINE: '#E3E7ED',
    LINE_STRONG: '#C9CFD8',
    TEXT: '#14171C',
    TEXT_MUTED: '#5F6875',
    ACCENT: '#0B6F96',
    ACCENT_SOFT: '#E8F5FA',
    ON_ACCENT: '#FFFFFF',
    SECONDARY: '#B78600',
  }),
};

// 처음에는 다크. 값만 바꾸고 객체는 그대로라서 import한 쪽이 계속 같은 참조를 본다.
const designatedColor: Palette = {...palettes.dark};

function applyThemeMode(mode: ThemeMode): void {
  Object.assign(designatedColor, palettes[mode]);
}

// WCAG 상대 휘도 대비. 입력은 #RRGGBB.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export {randomColor, designatedColor, palettes, applyThemeMode, contrast};
export type {ThemeMode, Palette};

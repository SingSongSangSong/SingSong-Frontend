import {t} from '../i18n';

export type ReminderKind = 'keep' | 'chart';

export type Reminder = {
  id: string;
  title: string;
  body: string;
  kind: ReminderKind;
  deepLink: string;
  timestamp: number;
};

const WINDOW_DAYS = 14;
const MIN_LEAD_MS = 12 * 60 * 60 * 1000; // 방금 쓴 사람은 부르지 않는다
const FRIDAY = 5;
const SATURDAY = 6;

const pad = (n: number) => String(n).padStart(2, '0');

// 오늘부터 14일 안의 금·토 18:30(휴대폰 시각). id가 날짜라 다시 예약하면 덮어쓴다.
export const buildReminders = (
  now: Date,
  songNames: (string | null | undefined)[],
): Reminder[] => {
  const songs = songNames.filter(Boolean);
  const dates = Array.from(
    {length: WINDOW_DAYS},
    (_, i) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 18, 30),
  ).filter(
    d =>
      (d.getDay() === FRIDAY || d.getDay() === SATURDAY) &&
      d.getTime() - now.getTime() >= MIN_LEAD_MS,
  );
  return dates.map((d, i) => ({
    id: `revisit-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate(),
    )}`,
    timestamp: d.getTime(),
    ...(songs.length > 0
      ? {
          title: t('(광고) 담아 둔 〈{song}〉, 오늘 불러 볼까요?', {
            song: songs[i % songs.length] ?? '',
          }),
          body: t('(광고) 싱송생송 보관함에서 번호를 바로 볼 수 있어요'),
          kind: 'keep' as const,
          deepLink: 'singsongsangsong://keep',
        }
      : {
          title: t('(광고) 오늘 노래방에서 뭐 부르지?'),
          body: t('(광고) 싱송생송에서 지금 인기곡을 확인해 보세요'),
          kind: 'chart' as const,
          deepLink: 'singsongsangsong://home',
        }),
  }));
};

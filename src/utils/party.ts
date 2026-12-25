import {getLang, msg} from '../i18n';

// 노래방 단체 게임(룰렛·사다리·듀엣)용 순수 함수. rand는 테스트에서 바꿔 끼운다.
type Rand = () => number;

export function shuffle<T>(list: T[], rand: Rand): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// rungs[row][i] = 기둥 i와 i+1 사이 가로줄. 같은 줄에서 붙은 가로줄은 만들지 않는다.
export function ladderRungs(cols: number, rows: number, rand: Rand) {
  const grid = Array.from({length: rows}, () => {
    const row: boolean[] = [];
    for (let i = 0; i < cols - 1; i++) {
      row.push(!row[i - 1] && rand() < 0.5);
    }
    return row;
  });
  // 가로줄 없는 칸이 있으면 사다리가 둘로 갈라진다. 왼쪽 칸 줄을 지우지 않는 행에 하나 넣는다
  // (그런 행이 없으면 왼쪽 칸이 모든 행에 있어 하나 지워도 남는다)
  for (let g = 0; g < cols - 1; g++) {
    if (grid.some(row => row[g])) {
      continue;
    }
    const free = grid.filter(row => !row[g - 1]);
    const pool = free.length ? free : grid;
    const row = pool[Math.floor(rand() * pool.length)];
    row[g] = true;
    if (g > 0) {
      row[g - 1] = false;
    }
    if (g + 1 < row.length) {
      row[g + 1] = false;
    }
  }
  return grid;
}

// cols[k] = k번째 줄을 지나기 전 기둥(마지막은 도착 기둥)
export function ladderPath(rungs: boolean[][], start: number) {
  const cols = [start];
  let c = start;
  for (const row of rungs) {
    if (row[c]) {
      c += 1;
    } else if (row[c - 1]) {
      c -= 1;
    }
    cols.push(c);
  }
  return {cols, end: c};
}

// 두 명씩, 홀수면 마지막 조가 세 명
export function pairUp<T>(members: T[], rand: Rand): T[][] {
  const s = shuffle(members, rand);
  const out: T[][] = [];
  for (let i = 0; i + 1 < s.length; i += 2) {
    out.push(s.slice(i, i + 2));
  }
  if (s.length % 2 === 1) {
    if (out.length) {
      out[out.length - 1].push(s[s.length - 1]);
    } else {
      out.push([s[0]]);
    }
  }
  return out;
}

// 조각 i는 위(포인터)에서 시계 방향 [i·seg, (i+1)·seg). 당첨 조각 가운데가 위로 오는 회전 각도(누적).
export function wheelTurn(n: number, winner: number, from: number, turns = 5) {
  const seg = 360 / n;
  const target = (360 - (winner * seg + seg / 2)) % 360;
  const base = from - (from % 360) + 360 * turns;
  return base + ((target - (base % 360) + 360) % 360);
}

export const PENALTIES = [
  msg('음료수 쏘기'),
  msg('옆 사람 선곡 부르기'),
  msg('다음 곡 바로 부르기'),
  msg('고음 곡 도전'),
  msg('춤추며 1절 부르기'),
  msg('애교 한 번'),
  msg('트로트 한 곡'),
  msg('면제!'),
];

// 원판 칸에 말줄임 없이 다 보이도록 입력 길이를 막는다. 한글이 아니면 글자 폭이 절반쯤이다
export const maxItemLen = () => (getLang() === 'ko' ? 12 : 24);

// 앞 글자에 붙어 그려지는 부호(태국어 모음·성조). 혼자 다음 줄로 넘어가면 깨져 보인다
const ATTACHED = /[\u0300-\u036f\u0e31\u0e33-\u0e3a\u0e47-\u0e4e]/;

// 7자 넘으면 두 줄로: 띄어쓰기 중 두 줄 길이가 가장 비슷한 곳, 없으면 가운데
export function wheelLabel(text: string): string[] {
  if (text.length <= 7) {
    return [text];
  }
  let best: string[] | null = null;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== ' ') {
      continue;
    }
    const pair = [text.slice(0, i), text.slice(i + 1)];
    if (
      !best ||
      Math.max(...pair.map(l => l.length)) <
        Math.max(...best.map(l => l.length))
    ) {
      best = pair;
    }
  }
  let mid = Math.ceil(text.length / 2);
  while (ATTACHED.test(text[mid] ?? '')) {
    mid++;
  }
  return best ?? [text.slice(0, mid), text.slice(mid)];
}

// 한글 한 글자를 1로 본 너비. 라틴·태국 글자는 좁고, 위아래에 붙는 부호는 자리를 안 차지한다
export const wheelTextWidth = (text: string): number =>
  getLang() === 'ko'
    ? text.length
    : [...text].reduce(
        (sum, c) => sum + (/[가-힣]/.test(c) ? 1 : ATTACHED.test(c) ? 0 : 0.6),
        0,
      );

export const TOPICS = [
  msg('90년대 노래'),
  msg('발라드'),
  msg('신나는 댄스'),
  msg('듀엣곡'),
  msg('드라마 OST'),
  msg('고음 도전'),
  msg('랩 있는 곡'),
  msg('트로트'),
];

const KST_OFFSET = 9 * 3600 * 1000;
const DAY = 24 * 3600 * 1000;
const SIX_AM = 6 * 3600 * 1000;

// savedAtMs 이후 처음 오는 KST 06:00(epoch ms). 한국은 서머타임이 없어 UTC+9 고정.
export function partyExpiresAt(savedAtMs: number): number {
  const kst = savedAtMs + KST_OFFSET;
  const sixToday = kst - (((kst % DAY) + DAY) % DAY) + SIX_AM;
  return (kst < sixToday ? sixToday : sixToday + DAY) - KST_OFFSET;
}

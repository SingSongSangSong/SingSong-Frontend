import {
  ladderPath,
  ladderRungs,
  maxItemLen,
  PENALTIES,
  TOPICS,
  wheelLabel,
  pairUp,
  shuffle,
  wheelTurn,
  partyExpiresAt,
} from '../src/utils/party';
import usePartyStore from '../src/store/usePartyStore';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      setItem: async (k: string, v: string) => void store.set(k, v),
      getItem: async (k: string) => store.get(k) ?? null,
      removeItem: async (k: string) => void store.delete(k),
    },
  };
});

// deterministic rand: cycles through the given values
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length];
};

describe('ladder', () => {
  it('never puts two rungs side by side in a row', () => {
    const r = ladderRungs(5, 10, Math.random);
    expect(r).toHaveLength(10);
    for (const row of r) {
      expect(row).toHaveLength(4);
      row.forEach((on, i) => {
        if (on && i > 0) {
          expect(row[i - 1]).toBe(false);
        }
      });
    }
  });
  it('puts at least one rung in every gap so the ladder never splits', () => {
    for (const rand of [() => 0.99, seq(0.99, 0.3, 0.99, 0.99), Math.random]) {
      const r = ladderRungs(5, 10, rand);
      for (let g = 0; g < 4; g++) {
        expect(r.some(row => row[g])).toBe(true);
      }
      for (const row of r) {
        expect(row).toHaveLength(4);
        row.forEach((on, i) => on && i > 0 && expect(row[i - 1]).toBe(false));
      }
    }
  });
  it('follows rungs and gives every start a different end', () => {
    const rungs = [
      [true, false],
      [false, true],
    ];
    expect(ladderPath(rungs, 0).end).toBe(2);
    expect(ladderPath(rungs, 1).end).toBe(0);
    expect(ladderPath(rungs, 2).end).toBe(1);
    const big = ladderRungs(6, 12, Math.random);
    const ends = [0, 1, 2, 3, 4, 5].map(s => ladderPath(big, s).end);
    expect(new Set(ends).size).toBe(6);
  });
  it('records the column at each row', () => {
    expect(ladderPath([[true, false]], 0).cols).toEqual([0, 1]);
  });
});

describe('pairUp', () => {
  it('pairs everyone, trio when odd', () => {
    const p = pairUp(['a', 'b', 'c', 'd', 'e'], Math.random);
    expect(p.map(x => x.length)).toEqual([2, 3]);
    expect(p.flat().sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(pairUp(['a', 'b'], Math.random)).toHaveLength(1);
    expect(pairUp(['a'], Math.random)).toEqual([['a']]);
    expect(pairUp([], Math.random)).toEqual([]);
  });
});

describe('shuffle', () => {
  it('keeps every item and does not change the input', () => {
    const src = [1, 2, 3, 4];
    const out = shuffle(src, seq(0.9, 0.1, 0.5));
    expect(out.sort()).toEqual([1, 2, 3, 4]);
    expect(src).toEqual([1, 2, 3, 4]);
  });
});

describe('wheelTurn', () => {
  it('lands the winner slice under the top pointer after full turns', () => {
    // 4 slices of 90°, slice i spans [90i, 90i+90) clockwise from the top
    for (const w of [0, 1, 2, 3]) {
      const deg = wheelTurn(4, w, 0);
      expect(deg).toBeGreaterThanOrEqual(360 * 5);
      const mid = (w * 90 + 45 + deg) % 360; // where the slice center ends up
      expect(mid).toBeCloseTo(0);
    }
  });
  it('keeps turning forward from the previous angle', () => {
    expect(wheelTurn(4, 0, 2000)).toBeGreaterThan(2000 + 360 * 4);
  });
});

describe('wheelLabel', () => {
  it('keeps short labels on one line', () => {
    expect(wheelLabel('면제!')).toEqual(['면제!']);
    expect(wheelLabel('음료수 쏘기')).toEqual(['음료수 쏘기']);
  });
  it('wraps long labels into two lines at a space, never cutting text', () => {
    const lines = wheelLabel('옆 사람 선곡 부르기');
    expect(lines).toHaveLength(2);
    expect(lines.join(' ')).toBe('옆 사람 선곡 부르기');
    const solid = wheelLabel('가나다라마바사아자차카타');
    expect(solid.join('')).toBe('가나다라마바사아자차카타');
    expect(Math.max(...solid.map(l => l.length))).toBeLessThanOrEqual(6);
  });
  it('does not split a Thai vowel or tone mark from its letter', () => {
    const [, second] = wheelLabel('ร้องเพลงนี้สิ');
    expect(second).not.toMatch(/^[\u0e31\u0e33-\u0e3a\u0e47-\u0e4e]/);
    expect(wheelLabel('กกกก้กกก')).toEqual(['กกกก้', 'กกก']);
  });
  it('fits every built-in item in the length limit, no ellipsis', () => {
    for (const t of [...PENALTIES, ...TOPICS]) {
      expect(t.length).toBeLessThanOrEqual(maxItemLen());
      expect(wheelLabel(t).join('')).not.toContain('…');
    }
    expect(PENALTIES).not.toContain('박수 10번 받기');
  });
});

describe('party members expiry', () => {
  const kst = (t: string) => Date.parse(t + '+09:00');
  it('expires at the next KST 06:00', () => {
    expect(partyExpiresAt(kst('2026-12-20T21:00:00'))).toBe(
      kst('2026-12-21T06:00:00'),
    );
    expect(partyExpiresAt(kst('2026-12-21T03:00:00'))).toBe(
      kst('2026-12-21T06:00:00'),
    );
    expect(partyExpiresAt(kst('2026-12-21T06:00:00'))).toBe(
      kst('2026-12-22T06:00:00'),
    );
  });
  it('store keeps members before 06:00 and clears at 06:00', () => {
    const t0 = kst('2026-12-20T21:00:00');
    const spy = jest.spyOn(Date, 'now').mockReturnValue(t0);
    usePartyStore.setState({members: [], savedAt: 0});
    usePartyStore.getState().add('철수');
    usePartyStore.getState().expireIfStale(t0 + 60000);
    expect(usePartyStore.getState().members).toEqual(['철수']);
    usePartyStore.getState().expireIfStale(partyExpiresAt(t0));
    spy.mockRestore();
    expect(usePartyStore.getState().members).toEqual([]);
  });
});

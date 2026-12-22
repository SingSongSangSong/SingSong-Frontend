import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import qrcode from 'qrcode-generator';
import {Path, Rect, Svg} from 'react-native-svg';
import QrCode from '../src/components/module/QrCode';

const URL = 'https://singsong.sunzip.org/api/r/AbC12345';
const render = (value: string) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<QrCode value={value} size={200} />);
  });
  return r.root;
};

test('여백 4칸을 두고 검은 칸을 모두 그린다', () => {
  const qr = qrcode(0, 'M');
  qr.addData(URL);
  qr.make();
  const n = qr.getModuleCount();
  let dark = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      dark += qr.isDark(y, x) ? 1 : 0;
    }
  }
  const root = render(URL);
  expect(root.findByType(Svg).props.viewBox).toBe(`0 0 ${n + 8} ${n + 8}`);
  expect(root.findByType(Rect).props.fill).toBe('#FFFFFF');
  const d: string = root.findByType(Path).props.d;
  expect(d.match(/M/g)).toHaveLength(dark);
  expect(d.startsWith('M4 4h1v1h-1z')).toBe(true); // 왼쪽 위 찾기 무늬
});

test('값이 바뀌면 그림이 바뀐다', () => {
  const d = (v: string) => render(v).findByType(Path).props.d;
  expect(d(URL)).not.toBe(d(URL + 'x'));
});

import {readdirSync, readFileSync} from 'fs';
import {join} from 'path';

// 아이폰의 react-native SafeAreaView는 padding을 안전 영역 값으로 덮어쓴다. 여백은 안쪽 View에 줘야 한다
it('react-native SafeAreaView에 padding을 주지 않는다', () => {
  const src = join(__dirname, '../src');
  const bad = readdirSync(src, {recursive: true})
    .filter(f => f.endsWith('.tsx'))
    .filter(f => {
      const code = readFileSync(join(src, f), 'utf8').replace(/\/\/.*$/gm, '');
      const fromRN = /\{[^}]*\bSafeAreaView\b[^}]*\} from 'react-native';/;
      return (
        fromRN.test(code) &&
        (code.match(/<SafeAreaView\b[^>]*/g) ?? []).some(tag =>
          /[\s`]p[xytblr]?-|padding/.test(tag),
        )
      );
    });
  expect(bad).toEqual([]);
});

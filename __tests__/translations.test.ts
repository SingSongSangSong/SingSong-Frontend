import ts from 'typescript';
import {LANGS, tIn, type Lang} from '../src/i18n';
import en from '../src/i18n/en';
import id from '../src/i18n/id';
import ja from '../src/i18n/ja';
import th from '../src/i18n/th';
import vi from '../src/i18n/vi';
import zh from '../src/i18n/zh';
import zhTW from '../src/i18n/zhTW';

const fs = require('fs');
const path = require('path');

declare const __dirname: string;
const ROOT = path.join(__dirname, '..');
const HANGUL = /[가-힣]/;

// 화면에 보이지 않는 한글: 화면 이름, 서버로 보내는 값, 견줘 보는 값
const NOT_SHOWN: Record<string, string[]> = {
  'src/constants/navigations.ts': [
    '홈',
    '놀이터',
    '보관함',
    '검색',
    '코노지도',
  ],
  'src/i18n/index.ts': ['한국어'],
  'src/components/button/RadioButton.tsx': [
    '낚시/놀람/도배',
    '상업적 광고 및 판매',
    '욕설/인신공격',
    '개인정보노출',
    '기타',
  ],
  'src/hooks/useReport.ts': ['기타'],
  'src/hooks/useCommentReport.ts': ['기타'],
  'src/hooks/usePostReport.ts': ['기타'],
  'src/utils/room.ts': ['(알수없음)'],
  // 한국어 화면에만 두 색으로 나누어 적는 이름
  'src/screens/home/HomeScreen.tsx': ['싱송', '생송'],
  // 곡 문항의 제목·가수. 고유 이름
  'src/screens/playground/MbtiScreen.tsx': [
    '작은 것들을 위한 시',
    '방탄소년단',
    '어떻게 이별까지 사랑하겠어, 널 사랑하는 거지',
    '사건의 지평선',
    '윤하',
    '스토커',
    '벚꽃 엔딩',
    '버스커버스커',
  ],
  // 주제(번역 전)로 장르를 찾는 열쇠
  'src/screens/playground/RouletteScreen.tsx': [
    '신나는 댄스',
    '고음 도전',
    '랩 있는 곡',
  ],
  'src/hooks/useInit.ts': [
    '~12.28(토)',
    'Remote Config에서 필요한 값이 없습니다',
  ],
  // 한국어일 때만 쓰는 날짜
  'src/utils/sung.ts': ['월 일', '년 월 일'],
  'src/utils/reminder.ts': ['년 월 일'],
  'src/screens/auth/AuthHomeScreen.tsx': ['텍스트'],
  'src/screens/home/SettingScreen.tsx': ['언어 / Language'],
};

// 언어마다 글을 따로 갖는다. 빠진 언어는 releaseNotes.test.tsx가 본다
const RELEASE_NOTES = 'src/constants/releaseNotes.ts';

const files = (dir: string): string[] =>
  fs
    .readdirSync(path.join(ROOT, dir), {withFileTypes: true})
    .flatMap((e: {name: string; isDirectory: () => boolean}) =>
      e.isDirectory()
        ? files(`${dir}/${e.name}`)
        : /\.tsx?$/.test(e.name)
        ? [`${dir}/${e.name}`]
        : [],
    );

type Found = {file: string; line: number; text: string};
const bare: Found[] = [];
const used: Found[] = [];
const shadows: Found[] = [];

for (const file of [...files('src'), 'App.tsx']) {
  if (/^src\/i18n\/(en|vi|th|id|zh|zhTW|ja)\.ts$/.test(file)) {
    continue;
  }
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(path.join(ROOT, file), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const visit = (node: ts.Node) => {
    if (
      (ts.isVariableDeclaration(node) ||
        ts.isParameter(node) ||
        ts.isBindingElement(node)) &&
      node.name.getText() === 't' &&
      file !== 'src/i18n/index.ts'
    ) {
      shadows.push({file, line: lineOf(node), text: node.getText()});
    }
    if (ts.isCallExpression(node)) {
      const name = node.expression.getText();
      if (name.startsWith('console.')) {
        return;
      }
      const arg = node.arguments[name === 'tIn' ? 1 : 0];
      if (['t', 'msg', 'tIn'].includes(name) && arg) {
        if (ts.isStringLiteralLike(arg)) {
          used.push({file, line: lineOf(node), text: arg.text});
        } else {
          visit(arg);
        }
        node.arguments.filter(a => a !== arg).forEach(visit);
        return;
      }
    }
    const text =
      ts.isStringLiteralLike(node) || ts.isJsxText(node)
        ? node.text
        : ts.isTemplateExpression(node)
        ? node.head.text + node.templateSpans.map(s => s.literal.text).join('')
        : '';
    if (HANGUL.test(text) && !ts.isLiteralTypeNode(node.parent)) {
      bare.push({file, line: lineOf(node), text: text.trim()});
    }
    ts.forEachChild(node, visit);
  };
  const lineOf = (node: ts.Node) =>
    source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  visit(source);
}

const show = (f: Found) => `${f.file}:${f.line} ${f.text}`;

test('화면에는 t()를 거치지 않은 한글이 없다', () => {
  expect(
    bare
      .filter(f => f.file !== RELEASE_NOTES)
      .filter(f => !NOT_SHOWN[f.file]?.includes(f.text))
      .map(show),
  ).toEqual([]);
});

// const t = … 나 map(t => …)가 있으면 그 안의 t('…')는 번역이 아니라 그 값을 부른다
test('번역 함수 t를 다른 이름표로 가리지 않는다', () => {
  expect(shadows.map(show)).toEqual([]);
});

// {n|song|songs}는 {n}과 같은 자리다
const slots = (s: string) =>
  [...new Set([...s.matchAll(/\{(\w+)/g)].map(m => m[1]))].sort();

test.each(Object.entries({en, vi, th, id, zh, 'zh-TW': zhTW, ja}))(
  '%s 번역',
  (lang, table) => {
    const keys = new Set(used.map(f => f.text));
    expect(used.filter(f => !table[f.text]?.trim()).map(show)).toEqual([]);
    expect(Object.keys(table).filter(k => !keys.has(k))).toEqual([]);
    expect(
      Object.entries(table).filter(
        ([ko, text]) => String(slots(ko)) !== String(slots(text)),
      ),
    ).toEqual([]);
    // (광고)는 법이 정한 표시라 다른 언어에서도 그대로 둔다
    // (시작)은 리모컨 단추에 적힌 글자다
    expect(
      Object.values(table).filter(text =>
        HANGUL.test(text.replace(/^\(광고\) |[(（]시작[)）]/, '')),
      ),
    ).toEqual([]);
    // {n|a|{n} b}처럼 겹쳐 쓰면 괄호가 화면에 남는다
    expect(
      [1, 2].flatMap(n =>
        Object.keys(table)
          .map(ko =>
            tIn(
              lang as Lang,
              ko,
              Object.fromEntries(slots(ko).map(slot => [slot, n])),
            ),
          )
          .filter(text => /[{}]/.test(text)),
      ),
    ).toEqual([]);
  },
);

const strings = (code: string): Record<string, string> =>
  Object.fromEntries(
    [
      ...fs
        .readFileSync(
          path.join(
            ROOT,
            `ios/singsongsangsong_frontend/${code}.lproj/InfoPlist.strings`,
          ),
          'utf8',
        )
        .matchAll(/^"(\w+)" = "(.+)";$/gm),
    ].map((m: string[]) => [m[1], m[2]]),
  );

// 여기 없는 언어의 아이폰은 앱에 en으로 알려진다. ko가 빠지면 한국어 폰도 영어로 시작한다.
test('iOS에 앱이 쓰는 언어를 모두 적어 둔다', () => {
  const plist = fs.readFileSync(
    path.join(ROOT, 'ios/singsongsangsong_frontend/Info.plist'),
    'utf8',
  );
  const list = plist.match(
    /<key>CFBundleLocalizations<\/key>\s*<array>([\s\S]*?)<\/array>/,
  )?.[1];
  const ios: Partial<Record<Lang, string>> = {
    zh: 'zh-Hans',
    'zh-TW': 'zh-Hant',
  };
  const codes = LANGS.map(l => ios[l.code] ?? l.code).sort();
  expect(list?.match(/[\w-]+(?=<\/string>)/g)?.sort()).toEqual(codes);
  // 앱 이름과 권한 문구. 프로젝트 파일에 없으면 앱에 들어가지 않는다
  const project = fs.readFileSync(
    path.join(ROOT, 'ios/singsongsangsong_frontend.xcodeproj/project.pbxproj'),
    'utf8',
  );
  const korean = Object.keys(strings('ko'));
  for (const code of codes) {
    expect(Object.keys(strings(code))).toEqual(korean);
    expect(project).toContain(`/${code}.lproj/InfoPlist.strings`);
  }
});

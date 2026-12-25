import ts from 'typescript';
import {LANGS, tIn, type Lang} from '../src/i18n';
import en from '../src/i18n/en';
import id from '../src/i18n/id';
import th from '../src/i18n/th';
import vi from '../src/i18n/vi';

const fs = require('fs');
const path = require('path');

declare const __dirname: string;
const ROOT = path.join(__dirname, '..');
const HANGUL = /[가-힣]/;

// 다음 PR에서 옮길 파일. 다 옮긴 파일이 남아 있으면 아래 테스트가 지우라고 한다.
const LATER = [
  'src/components/ads/AiLimitSheet.tsx',
  'src/components/item/PostCommentItem.tsx',
  'src/components/item/PostRecommentItem.tsx',
  'src/components/item/PostSearchSongItem.tsx',
  'src/components/kono/KonoPromptCard.tsx',
  'src/components/kono/KonoSheet.tsx',
  'src/components/list/HotTrendingV2.tsx',
  'src/components/list/SearchAiSongsList.tsx',
  'src/components/message/ReminderConsentSheet.tsx',
  'src/components/module/FirstSongsCard.tsx',
  'src/components/module/HomeSearchBar.tsx',
  'src/components/module/HotTrendingModule.tsx',
  'src/components/module/LlmModule.tsx',
  'src/components/module/NewSongModule.tsx',
  'src/components/module/PartyButton.tsx',
  'src/components/module/PlaygroundGameCards.tsx',
  'src/components/module/PopularSungModule.tsx',
  'src/components/module/RoomCard.tsx',
  'src/components/module/SingNowModule.tsx',
  'src/components/module/ai/AiResultHeader.tsx',
  'src/components/module/llm/RcdKeywordModule.tsx',
  'src/components/module/llm/RecentKeywordModule.tsx',
  'src/components/module/post/PostSongListModule.tsx',
  'src/components/module/post/SearchInputForPostSong.tsx',
  'src/components/module/post/SearchResultForPostSong.tsx',
  'src/constants/keywords.ts',
  'src/hooks/useAiLlm.ts',
  'src/hooks/useAiLlmResult.ts',
  'src/hooks/useAiSong.ts',
  'src/hooks/useCommentReport.ts',
  'src/hooks/usePostDetail.ts',
  'src/hooks/usePostReport.ts',
  'src/hooks/usePostWrite.ts',
  'src/navigations/stack/PlaygroundStackNavigator.tsx',
  'src/screens/home/HomeScreen.tsx',
  'src/screens/kono/KonoMapScreen.tsx',
  'src/screens/llm/AiLlmInfoScreen.tsx',
  'src/screens/llm/AiLlmResult.screen.tsx',
  'src/screens/llm/AiLlmScreen.tsx',
  'src/screens/playground/CommentReportScreen.tsx',
  'src/screens/playground/CommunityScreen.tsx',
  'src/screens/playground/DuetScreen.tsx',
  'src/screens/playground/LadderScreen.tsx',
  'src/screens/playground/MembersScreen.tsx',
  'src/screens/playground/MyCardScreen.tsx',
  'src/screens/playground/PlaygroundScreen.tsx',
  'src/screens/playground/PlaylistScreen.tsx',
  'src/screens/playground/PostDetailScreen.tsx',
  'src/screens/playground/PostReportScreen.tsx',
  'src/screens/playground/PostSongAdditionScreen.tsx',
  'src/screens/playground/PostWriteScreen.tsx',
  'src/screens/playground/QuizResultScreen.tsx',
  'src/screens/playground/QuizScreen.tsx',
  'src/screens/playground/RoomScreen.tsx',
  'src/screens/playground/RoomStartScreen.tsx',
  'src/screens/playground/RouletteScreen.tsx',
  'src/screens/playground/SongPickScreen.tsx',
  'src/screens/playground/WorldcupResultScreen.tsx',
  'src/screens/playground/WorldcupScreen.tsx',
  'src/screens/playground/WorldcupThemeScreen.tsx',
  'src/screens/recommendation/RcdHomeScreen.tsx',
  'src/utils/aiPickMessage.ts',
  'src/utils/game.ts',
  'src/utils/konoPrompt.ts',
  'src/utils/notification.ts',
  'src/utils/party.ts',
  'src/utils/reminder.ts',
  'src/utils/reminderPlan.ts',
  'src/utils/room.ts',
];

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
  'src/hooks/useInit.ts': [
    '~12.28(토)',
    'Remote Config에서 필요한 값이 없습니다',
  ],
  // 한국어일 때만 쓰는 날짜
  'src/utils/sung.ts': ['월 일', '년 월 일'],
  'src/screens/auth/AuthHomeScreen.tsx': ['텍스트'],
  'src/screens/home/SettingScreen.tsx': ['언어 / Language'],
};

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

for (const file of [...files('src'), 'App.tsx']) {
  if (/^src\/i18n\/(en|vi|th|id)\.ts$/.test(file)) {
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

test('옮긴 화면에는 t()를 거치지 않은 한글이 없다', () => {
  expect(
    bare
      .filter(
        f => !LATER.includes(f.file) && !NOT_SHOWN[f.file]?.includes(f.text),
      )
      .map(show),
  ).toEqual([]);
});

test('다 옮긴 파일은 LATER에서 지운다', () => {
  expect(LATER.filter(l => !bare.some(f => f.file === l))).toEqual([]);
});

// {n|song|songs}는 {n}과 같은 자리다
const slots = (s: string) =>
  [...new Set([...s.matchAll(/\{(\w+)/g)].map(m => m[1]))].sort();

test.each(Object.entries({en, vi, th, id}))('%s 번역', (lang, table) => {
  const keys = new Set(used.map(f => f.text));
  expect(used.filter(f => !table[f.text]?.trim()).map(show)).toEqual([]);
  expect(Object.keys(table).filter(k => !keys.has(k))).toEqual([]);
  expect(
    Object.entries(table).filter(
      ([ko, text]) => String(slots(ko)) !== String(slots(text)),
    ),
  ).toEqual([]);
  expect(Object.values(table).filter(text => HANGUL.test(text))).toEqual([]);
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
});

// 여기 없는 언어의 아이폰은 앱에 en으로 알려진다. ko가 빠지면 한국어 폰도 영어로 시작한다.
test('iOS에 앱이 쓰는 언어를 모두 적어 둔다', () => {
  const plist = fs.readFileSync(
    path.join(ROOT, 'ios/singsongsangsong_frontend/Info.plist'),
    'utf8',
  );
  const list = plist.match(
    /<key>CFBundleLocalizations<\/key>\s*<array>([\s\S]*?)<\/array>/,
  )?.[1];
  expect(list?.match(/[a-z]+(?=<\/string>)/g)?.sort()).toEqual(
    LANGS.map(l => l.code).sort(),
  );
});

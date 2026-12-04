import {Linking} from 'react-native';

const APP_SCHEME = 'singsongsangsong://';

// 푸시·스토어에서 온 주소는 앱 자체 스킴일 때만 연다.
const isAppDeepLink = (url: unknown): boolean =>
  typeof url === 'string' && url.startsWith(APP_SCHEME);

// 테마 전환으로 하위 트리가 다시 올라와도 앱 시작 링크는 한 번만 처리한다.
// getInitialURL 이 끝나지 않을 수 있어(RN#25675) 라이브러리 기본값처럼 150ms 로 끊는다.
const initialUrlOnce = (): (() => Promise<string | null>) => {
  let used = false;
  return () => {
    if (used) {
      return Promise.resolve(null);
    }
    used = true;
    return Promise.race([
      Linking.getInitialURL(),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 150)),
    ]).then(url => url ?? null);
  };
};

export {isAppDeepLink, initialUrlOnce};

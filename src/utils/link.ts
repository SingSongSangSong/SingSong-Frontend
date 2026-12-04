const APP_SCHEME = 'singsongsangsong://';

// 푸시·스토어에서 온 주소는 앱 자체 스킴일 때만 연다.
const isAppDeepLink = (url: unknown): boolean =>
  typeof url === 'string' && url.startsWith(APP_SCHEME);

export {isAppDeepLink};

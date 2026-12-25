import Config from 'react-native-config';
import {getLang} from '../i18n';

export const ROOM_NAME_MAX = 8;
const CODE = '[2-9A-HJKMNP-Z]{6}'; // 서버가 쓰는 글자(0·O·1·I·L 없음)

// hostKey는 # 뒤라 서버 기록에 남지 않는다.
// lang이 없으면 서버가 폰 언어로 보인다. 앱에서는 앱에서 고른 언어여야 한다.
export const roomUrl = (code: string, hostKey?: string) =>
  `${Config.HOST}/room/${code}?lang=${getLang()}${
    hostKey ? `#host=${hostKey}` : ''
  }`;

export const isRoomUrl = (url: string, code: string) =>
  url.split(/[?#]/)[0] === `${Config.HOST}/room/${code}`;

// 코드만 쳐도, 받은 링크를 통째로 붙여도 된다. 아니면 ''.
export function cleanRoomCode(typed: string): string {
  const text = typed.toUpperCase();
  const link = text.match(new RegExp(`/ROOM/(${CODE})(?![0-9A-Z])`));
  if (link) {
    return link[1];
  }
  const code = text.replace(/\s/g, '');
  return new RegExp(`^${CODE}$`).test(code) ? code : '';
}

export const roomNameTooLong = (name: string) =>
  [...name.trim()].length > ROOM_NAME_MAX;
export const validRoomName = (name: string) =>
  name.trim() !== '' && !roomNameTooLong(name);

// 회원 별명을 미리 채운다. 게스트·탈퇴 기본값은 쓰지 않는다.
export const defaultRoomName = (nickname?: string) =>
  !nickname || nickname === 'Anonymous' || nickname === '(알수없음)'
    ? ''
    : [...nickname].slice(0, ROOM_NAME_MAX).join('').trim();

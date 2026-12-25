import {applyLang} from '../src/i18n';
import axiosInstance from '../src/api/axiosIns';
import {getMyRoom, openRoom} from '../src/api/room-api';
import {
  cleanRoomCode,
  defaultRoomName,
  isRoomUrl,
  roomUrl,
  validRoomName,
} from '../src/utils/room';

jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {get: jest.fn(), post: jest.fn()},
}));
jest.mock('react-native-config', () => ({HOST: 'https://x.org/api'}));
const http = axiosInstance as unknown as Record<'get' | 'post', jest.Mock>;
const room = {code: 'ABC234', hostKey: 'f'.repeat(32)};

test('API 경로와 메서드', async () => {
  http.post.mockResolvedValue({data: {data: room}});
  expect(await openRoom('선우')).toEqual(room);
  expect(http.post).toHaveBeenCalledWith('v1/rooms', {name: '선우'});
  http.get.mockResolvedValue({data: {data: null}});
  expect(await getMyRoom()).toBeNull();
  expect(http.get).toHaveBeenCalledWith('v1/rooms/mine');
});

test('방 주소: 주인 값은 서버로 가지 않는 # 뒤에만 붙는다', () => {
  expect(roomUrl('ABC234')).toBe('https://x.org/api/room/ABC234?lang=ko');
  expect(roomUrl('ABC234', room.hostKey)).toBe(
    `https://x.org/api/room/ABC234?lang=ko#host=${room.hostKey}`,
  );
  applyLang('th');
  expect(roomUrl('ABC234')).toBe('https://x.org/api/room/ABC234?lang=th');
  applyLang('ko');
});

test.each([
  ['abc234', 'ABC234'],
  [' ABC 234 ', 'ABC234'],
  ['https://x.org/api/room/abc234', 'ABC234'],
  ['들어와! https://x.org/api/room/ABC234?x=1', 'ABC234'],
  ['ABC23', ''],
  ['ABC2345', ''],
  ['ABC10O', ''], // 안 쓰는 글자
  ['가나다라마바', ''],
  ['', ''],
])('코드 %p → %p', (typed, code) => {
  expect(cleanRoomCode(typed)).toBe(code);
});

test('방 화면 안에서는 그 방 주소만 연다', () => {
  expect(isRoomUrl('https://x.org/api/room/ABC234', 'ABC234')).toBe(true);
  expect(isRoomUrl('https://x.org/api/room/ABC234#host=1', 'ABC234')).toBe(
    true,
  );
  expect(isRoomUrl(roomUrl('ABC234', 'f'), 'ABC234')).toBe(true);
  for (const url of [
    'https://x.org/api/room/ABC234/app',
    'https://x.org/api/room/ABC2345',
    'https://evil.org/api/room/ABC234',
    'about:blank',
    'javascript:alert(1)',
  ]) {
    expect(isRoomUrl(url, 'ABC234')).toBe(false);
  }
});

test('이름', () => {
  expect(defaultRoomName('Anonymous')).toBe('');
  expect(defaultRoomName('(알수없음)')).toBe('');
  expect(defaultRoomName(undefined)).toBe('');
  expect(defaultRoomName('가나다라마바사아자차')).toBe('가나다라마바사아');
  expect(validRoomName(' ')).toBe(false);
  expect(validRoomName('가나다라마바사아')).toBe(true);
  expect(validRoomName('가나다라마바사아자')).toBe(false);
});

import axiosInstance from '../src/api/axiosIns';
import {getKeepListSlots} from '../src/api/keepList-api';
import {
  fullSlots,
  slotLimitMessage,
  slotsFromError,
} from '../src/utils/keepSlots';

jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {get: jest.fn()},
}));

const get = (axiosInstance as unknown as {get: jest.Mock}).get;
const slots = (used: number, ratedKonos: number) => ({
  used,
  allowed: 1 + Math.floor(ratedKonos / 5),
  ratedKonos,
  konosPerSlot: 5,
  nextSlotIn: 5 - (ratedKonos % 5),
});

test('slots api path', async () => {
  get.mockResolvedValue({data: {data: slots(1, 0)}});
  expect(await getKeepListSlots()).toEqual(slots(1, 0));
  expect(get).toHaveBeenCalledWith('v1/keep-lists/slots');
});

test('limit message counts konos left and progress', () => {
  expect(slotLimitMessage(slots(2, 7))).toBe(
    '코노 3곳 더 평가하면 보관함을 하나 더 만들 수 있어요 (2/5)',
  );
  expect(slotLimitMessage(slots(1, 0))).toBe(
    '코노 5곳 더 평가하면 보관함을 하나 더 만들 수 있어요 (0/5)',
  );
  // lists kept from before the limit: every extra list costs 5 more konos
  expect(slotLimitMessage(slots(3, 2))).toBe(
    '코노 13곳 더 평가하면 보관함을 하나 더 만들 수 있어요 (2/5)',
  );
});

test('fullSlots returns slots only at the limit, null on error', async () => {
  get.mockResolvedValueOnce({data: {data: slots(2, 7)}});
  expect(await fullSlots()).toEqual(slots(2, 7));
  get.mockResolvedValueOnce({data: {data: slots(1, 7)}});
  expect(await fullSlots()).toBeNull();
  get.mockRejectedValueOnce(new Error('net'));
  expect(await fullSlots()).toBeNull();
});

test('slotsFromError reads the 400 limit body only', () => {
  const s = slots(2, 5);
  expect(slotsFromError({response: {status: 400, data: {data: s}}})).toEqual(s);
  expect(
    slotsFromError({response: {status: 400, data: {data: null}}}),
  ).toBeNull();
  expect(slotsFromError({response: {status: 500, data: {data: s}}})).toBeNull();
  expect(slotsFromError(new Error('x'))).toBeNull();
});

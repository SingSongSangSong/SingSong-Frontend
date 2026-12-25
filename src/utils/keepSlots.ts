import {getKeepListSlots} from '../api/keepList-api';
import {KeepListSlots} from '../types';
import {t} from '../i18n';

// 이미 한도보다 많이 가진 경우(옛 30개 한도)엔 넘친 만큼 더 평가해야 한다
export const slotLimitMessage = (s: KeepListSlots) => {
  const need = (s.used - s.allowed) * s.konosPerSlot + s.nextSlotIn;
  const progress = s.konosPerSlot - s.nextSlotIn;
  return t(
    '코노 {n}곳 더 평가하면 보관함을 하나 더 만들 수 있어요 ({progress}/{konosPerSlot})',
    {n: need, progress, konosPerSlot: s.konosPerSlot},
  );
};

// 한도에 닿았으면 슬롯을, 아니면 null. 조회 실패도 null: 만들기에서 서버가 다시 막는다.
export async function fullSlots(): Promise<KeepListSlots | null> {
  try {
    const s = await getKeepListSlots();
    return s.used >= s.allowed ? s : null;
  } catch {
    return null;
  }
}

// 만들기 400(한도)의 응답에 담긴 슬롯
export function slotsFromError(e: unknown): KeepListSlots | null {
  const res = (e as {response?: {status?: number; data?: {data?: unknown}}})
    ?.response;
  const s = res?.data?.data as KeepListSlots | null | undefined;
  return res?.status === 400 && typeof s?.allowed === 'number' ? s : null;
}

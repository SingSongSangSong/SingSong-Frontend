import {Platform} from 'react-native';
import Geolocation, {
  GeolocationResponse,
} from '@react-native-community/geolocation';
import {check, PERMISSIONS, RESULTS} from 'react-native-permissions';
import {getKonos} from '../api/kono-api';
import {KonoPin} from '../types';
import {gridBox, nearestKono} from './konoGeo';

const LOCATION =
  Platform.OS === 'ios'
    ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
    : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

// 위치 권한이 이미 있을 때만 위치를 한 번 재고 maxM 안에서 가장 가까운 코노를 찾는다. 권한은 여기서 묻지 않는다.
export async function findNearKono(maxM: number): Promise<KonoPin | null> {
  if ((await check(LOCATION)) !== RESULTS.GRANTED) {
    return null;
  }
  const {coords} = await new Promise<GeolocationResponse>((ok, fail) =>
    Geolocation.getCurrentPosition(ok, fail, {
      timeout: 10000,
      maximumAge: 60000,
    }),
  );
  // 서버엔 격자 칸만 보내고, 가장 가까운 코노는 여기서 고른다.
  // shortcut: truncated ignored — a box with >500 konos can drop the nearest one and skip the prompt; check if dense cells near 500
  const {konos} = await getKonos(
    gridBox(coords.latitude, coords.longitude),
    false,
  );
  return nearestKono(konos, coords.latitude, coords.longitude, maxM);
}

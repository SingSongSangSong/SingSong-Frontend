import {KonoPin} from '../types';

export type Box = {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
};

export const KONO_PROMPT_M = 50;
export const KONO_RATE_M = 50;
export const KONO_SONG_M = 50; // 지도에 노래 띄우기(사용자 결정)
export const GANGNAM = {lat: 37.4979, lng: 127.0276};

const CELL = 0.01;
const R2 = (v: number) => Math.round(v * 100) / 100;

// 3x3 cells of 0.01 degrees around the user, so the server never sees the exact position.
export function gridBox(lat: number, lng: number): Box {
  // epsilon: 37.49 / 0.01 = 3748.9999..., which floor would drop a cell
  const cell = (v: number) => Math.floor(v / CELL + 1e-9);
  return {
    minLat: R2((cell(lat) - 1) * CELL),
    maxLat: R2((cell(lat) + 2) * CELL),
    minLng: R2((cell(lng) - 1) * CELL),
    maxLng: R2((cell(lng) + 2) * CELL),
  };
}

// 네이버 지도의 region: latitude·longitude는 남서쪽 모서리다.
type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export const inRegion = (r: MapRegion, lat: number, lng: number): boolean =>
  lat >= r.latitude &&
  lat <= r.latitude + r.latitudeDelta &&
  lng >= r.longitude &&
  lng <= r.longitude + r.longitudeDelta;

export const nearestTo = (pins: KonoPin[], r: MapRegion): KonoPin | null =>
  nearestKono(
    pins,
    r.latitude + r.latitudeDelta / 2,
    r.longitude + r.longitudeDelta / 2,
    Infinity,
  );

// The map view rounded out to the 0.01 grid: a view centred on the user must not give away where they are.
export function viewBox(r: MapRegion): Box {
  const down = (v: number) => R2(Math.floor(v / CELL + 1e-9) * CELL);
  const up = (v: number) => R2(Math.ceil(v / CELL - 1e-9) * CELL);
  return {
    minLat: down(r.latitude),
    maxLat: up(r.latitude + r.latitudeDelta),
    minLng: down(r.longitude),
    maxLng: up(r.longitude + r.longitudeDelta),
  };
}

export function distanceM(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((bLat - aLat) * rad) / 2) ** 2 +
    Math.cos(aLat * rad) *
      Math.cos(bLat * rad) *
      Math.sin(((bLng - aLng) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export function nearestKono(
  pins: KonoPin[],
  lat: number,
  lng: number,
  maxM: number,
): KonoPin | null {
  let best: KonoPin | null = null;
  let bestM = maxM;
  for (const p of pins) {
    const d = distanceM(lat, lng, p.lat, p.lng);
    if (d <= bestM) {
      best = p;
      bestM = d;
    }
  }
  return best;
}

import {distanceM, gridBox, nearestKono, viewBox} from '../src/utils/konoGeo';
import {KonoPin} from '../src/types';

const pin = (konoId: number, lat: number, lng: number): KonoPin => ({
  konoId,
  name: 'k',
  lat,
  lng,
  coin: null,
  rated: false,
});

describe('gridBox', () => {
  it('is a 3x3 cell box with no trace of the input decimals', () => {
    const b = gridBox(37.49791, 127.02763);
    expect(b.minLat).toBeCloseTo(37.48, 10);
    expect(b.maxLat).toBeCloseTo(37.51, 10);
    expect(b.minLng).toBeCloseTo(127.01, 10);
    expect(b.maxLng).toBeCloseTo(127.04, 10);
    Object.values(b).forEach(v => expect(Number(v.toFixed(2))).toBe(v));
  });
});

describe('distanceM', () => {
  it('Gangnam to Yeoksam is about 830m', () => {
    expect(
      Math.abs(distanceM(37.4979, 127.0276, 37.5006, 127.0364) - 830),
    ).toBeLessThan(30);
  });
});

describe('nearestKono', () => {
  const lat = 37.4979;
  const lng = 127.0276;
  const dLat = (m: number) => m / 111195; // metres to degrees of latitude
  it('returns a pin 49m away', () => {
    const p = pin(1, lat + dLat(49), lng);
    expect(nearestKono([p], lat, lng, 50)).toBe(p);
  });
  it('returns null for a pin 51m away', () => {
    expect(nearestKono([pin(1, lat + dLat(51), lng)], lat, lng, 50)).toBeNull();
  });
  it('returns null for no pins', () => {
    expect(nearestKono([], lat, lng, 50)).toBeNull();
  });
  it('picks the closer of two', () => {
    const near = pin(2, lat + dLat(10), lng);
    expect(nearestKono([pin(1, lat + dLat(40), lng), near], lat, lng, 50)).toBe(
      near,
    );
  });
});

describe('viewBox', () => {
  it('rounds the map view out to the 0.01 grid', () => {
    const b = viewBox({
      latitude: 37.49312,
      longitude: 127.02118,
      latitudeDelta: 0.00957,
      longitudeDelta: 0.01283,
    });
    expect(b).toEqual({
      minLat: 37.49,
      maxLat: 37.51,
      minLng: 127.02,
      maxLng: 127.04,
    });
  });

  it('keeps edges already on the grid', () => {
    const b = viewBox({
      latitude: 37.49,
      longitude: 127.02,
      latitudeDelta: 0.01,
      longitudeDelta: 0.02,
    });
    expect(b).toEqual({
      minLat: 37.49,
      maxLat: 37.5,
      minLng: 127.02,
      maxLng: 127.04,
    });
  });
});

import React from 'react';
import TestRenderer, {act, ReactTestRenderer} from 'react-test-renderer';
import {StyleSheet} from 'react-native';
import SongBubbles from '../src/components/kono/SongBubbles';

const spot = (konoId: number) => ({
  konoId,
  name: `코노${konoId}`,
  lat: konoId * 100, // 화면 y로 그대로 쓴다
  lng: 200,
  coin: true,
  rated: false,
  songs: [
    {
      songId: konoId,
      songNumber: 1,
      songName: '곡',
      artistName: '가수',
      mine: false,
    },
  ],
});

// 진짜 지도처럼 기다리는 물음을 하나만 갖는다: 답이 오면 마지막 물음이 받는다.
const mapLikeLibrary = () => {
  let waiting: ((at: object) => void) | null = null;
  return {
    coordinateToScreen: ({latitude, longitude}: any) =>
      new Promise(resolve => {
        waiting = resolve;
        setTimeout(() => {
          waiting?.({isValid: true, screenX: longitude, screenY: latitude});
          waiting = null;
        }, 5);
      }),
  };
};

test('자리를 묻는 사이 노래 목록이 바뀌어도 제 코노 위에 뜬다', async () => {
  const ref = {current: mapLikeLibrary()} as any;
  const ui = (ids: number[]) => (
    <SongBubbles
      mapRef={ref}
      spots={ids.map(spot)}
      settled={1}
      onPress={jest.fn()}
    />
  );
  let r!: ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(ui([5, 6]));
  });
  await act(async () => new Promise<void>(done => setTimeout(done, 2)));
  act(() => r.update(ui([1, 2, 3])));
  await act(async () => new Promise<void>(done => setTimeout(done, 80)));

  const top = (id: number) => {
    let node: any = r.root.findAll(
      n => n.props.testID === `song-bubble-${id}`,
    )[0];
    while (StyleSheet.flatten(node.props.style)?.top === undefined) {
      node = node.parent;
    }
    return StyleSheet.flatten(node.props.style).top;
  };
  const tops = [1, 2, 3].map(top);
  act(() => r.unmount()); // 떠다니는 움직임을 멈춰야 시험이 끝난다
  expect(tops[0]).toBeLessThan(100); // 핀 바로 위
  expect(tops.map(y => y - tops[0])).toEqual([0, 100, 200]);
});

import React from 'react';
import {Image, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';

// 앨범 표지 최대 4장을 2×2로. 없으면 빈 칸.
const PlaylistCover = ({covers, size}: {covers: string[]; size: number}) => {
  const half = size / 2;
  return (
    <View
      style={tw`w-[${size}px] h-[${size}px] rounded-[14px] overflow-hidden flex-row flex-wrap bg-[${designatedColor.SURFACE}]`}>
      {covers.slice(0, 4).map((uri, i) => (
        <Image
          key={i}
          source={{uri}}
          style={tw`w-[${covers.length === 1 ? size : half}px] h-[${
            covers.length === 1 ? size : half
          }px]`}
        />
      ))}
    </View>
  );
};

export {PlaylistCover};

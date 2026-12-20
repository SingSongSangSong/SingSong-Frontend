import React from 'react';
import {Image, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';

// 앨범 표지 최대 4장을 2×2로. 없으면 로고.
const PlaylistCover = ({covers, size}: {covers: string[]; size: number}) => {
  const half = size / 2;
  return (
    <View
      style={tw`w-[${size}px] h-[${size}px] rounded-[14px] overflow-hidden flex-row flex-wrap bg-[${designatedColor.SURFACE}]`}>
      {covers.length === 0 && (
        <View style={tw`w-full h-full items-center justify-center`}>
          <WhiteLogoIcon width={size / 2} height={size / 3} />
        </View>
      )}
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

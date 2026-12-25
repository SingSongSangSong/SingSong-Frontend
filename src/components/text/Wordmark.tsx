import React from 'react';
import {StyleProp, ViewStyle} from 'react-native';
import CharactersIcon from '../../assets/svg/singsongsangsong.svg';
import {designatedColor} from '../../constants';
import {getLang} from '../../i18n';
import CustomText from './CustomText';

// 한글 글씨 로고. 한국어가 아니면 같은 자리에 SingSong이라고 적는다.
const Wordmark = ({
  width,
  height,
  style,
}: {
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
}) =>
  getLang() === 'ko' ? (
    <CharactersIcon width={width} height={height} style={style} />
  ) : (
    <CustomText
      numberOfLines={1}
      style={{
        fontSize: width / 4.6,
        lineHeight: height,
        fontWeight: '800',
        color: designatedColor.TEXT,
      }}>
      SingSong
    </CustomText>
  );

export default Wordmark;

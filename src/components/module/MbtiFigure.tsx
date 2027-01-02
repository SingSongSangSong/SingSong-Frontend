import React from 'react';
import {Image, ImageSourcePropType} from 'react-native';
import {t} from '../../i18n';
import {MbtiCode, TYPE_NAME, groupOf} from '../../utils/mbti';

export const GROUP_COLOR: Record<'EH' | 'EL' | 'IH' | 'IL', string> = {
  EH: '#FF7A59',
  EL: '#F5B83D',
  IH: '#8B93F8',
  IL: '#2BB3A3',
};

// 유형마다 통그림 한 장(싱송·생송, 흰 배경)
const ART: Record<MbtiCode, ImageSourcePropType> = {
  EHNS: require('../../assets/png/mbti/EHNS.webp'),
  EHNT: require('../../assets/png/mbti/EHNT.webp'),
  EHOS: require('../../assets/png/mbti/EHOS.webp'),
  EHOT: require('../../assets/png/mbti/EHOT.webp'),
  ELNS: require('../../assets/png/mbti/ELNS.webp'),
  ELNT: require('../../assets/png/mbti/ELNT.webp'),
  ELOS: require('../../assets/png/mbti/ELOS.webp'),
  ELOT: require('../../assets/png/mbti/ELOT.webp'),
  IHNS: require('../../assets/png/mbti/IHNS.webp'),
  IHNT: require('../../assets/png/mbti/IHNT.webp'),
  IHOS: require('../../assets/png/mbti/IHOS.webp'),
  IHOT: require('../../assets/png/mbti/IHOT.webp'),
  ILNS: require('../../assets/png/mbti/ILNS.webp'),
  ILNT: require('../../assets/png/mbti/ILNT.webp'),
  ILOS: require('../../assets/png/mbti/ILOS.webp'),
  ILOT: require('../../assets/png/mbti/ILOT.webp'),
};

export const MbtiFigure: React.FC<{code: MbtiCode; size: number}> = ({
  code,
  size,
}) => (
  <Image
    source={ART[code]}
    accessible
    accessibilityRole="image"
    accessibilityLabel={t(TYPE_NAME[code])}
    // 그림 배경이 흰색이라 흰 카드에 그룹 색 테두리만 두른다
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.22,
      borderWidth: Math.max(2, size * 0.025),
      borderColor: GROUP_COLOR[groupOf(code)],
      backgroundColor: '#FFFFFF',
    }}
  />
);

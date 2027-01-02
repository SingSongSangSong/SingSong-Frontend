import React from 'react';
import {View} from 'react-native';
import {SvgProps} from 'react-native-svg';
import tw from 'twrnc';
import {t} from '../../i18n';
import {MbtiCode, TYPE_NAME, groupOf} from '../../utils/mbti';
import SingsongIcon from '../../assets/svg/singsong.svg';
import SangsongIcon from '../../assets/svg/sangsong.svg';
import Lightning from '../../assets/svg/mbti/lightning.svg';
import LightStick from '../../assets/svg/mbti/lightStick.svg';
import ElectricGuitar from '../../assets/svg/mbti/electricGuitar.svg';
import MegaphoneHands from '../../assets/svg/mbti/megaphoneHands.svg';
import Sunglasses from '../../assets/svg/mbti/sunglasses.svg';
import Tambourine from '../../assets/svg/mbti/tambourine.svg';
import SparklyTie from '../../assets/svg/mbti/sparklyTie.svg';
import HandClapper from '../../assets/svg/mbti/handClapper.svg';
import CrescentMoon from '../../assets/svg/mbti/crescentMoon.svg';
import ThumbsUp from '../../assets/svg/mbti/thumbsUp.svg';
import BrokenHeart from '../../assets/svg/mbti/brokenHeart.svg';
import Handkerchief from '../../assets/svg/mbti/handkerchief.svg';
import Headphones from '../../assets/svg/mbti/headphones.svg';
import MusicNote from '../../assets/svg/mbti/musicNote.svg';
import Teacup from '../../assets/svg/mbti/teacup.svg';
import CassetteTape from '../../assets/svg/mbti/cassetteTape.svg';

type SvgComponent = React.FC<SvgProps>;

export const GROUP_COLOR: Record<'EH' | 'EL' | 'IH' | 'IL', string> = {
  EH: '#FF7A59',
  EL: '#F5B83D',
  IH: '#8B93F8',
  IL: '#2BB3A3',
};

// full을 채우면 캐릭터·소품 대신 그 통그림만 그린다
const ART: Record<MbtiCode, {Prop: SvgComponent; full?: SvgComponent}> = {
  EHNS: {Prop: Lightning},
  EHNT: {Prop: LightStick},
  EHOS: {Prop: ElectricGuitar},
  EHOT: {Prop: MegaphoneHands},
  ELNS: {Prop: Sunglasses},
  ELNT: {Prop: Tambourine},
  ELOS: {Prop: SparklyTie},
  ELOT: {Prop: HandClapper},
  IHNS: {Prop: CrescentMoon},
  IHNT: {Prop: ThumbsUp},
  IHOS: {Prop: BrokenHeart},
  IHOT: {Prop: Handkerchief},
  ILNS: {Prop: Headphones},
  ILNT: {Prop: MusicNote},
  ILOS: {Prop: Teacup},
  ILOT: {Prop: CassetteTape},
};

// 싱송이는 손을 들고 생송이는 내리고 있어 소품 자리가 다르다
const PROP_BOX = {
  S: {left: '66%', top: '12%', width: '32%', height: '32%'},
  T: {left: '62%', top: '42%', width: '36%', height: '36%'},
} as const;

export const MbtiFigure: React.FC<{code: MbtiCode; size: number}> = ({
  code,
  size,
}) => {
  const {Prop, full: Full} = ART[code];
  const stage = code[3] as 'S' | 'T';
  const Character = stage === 'S' ? SingsongIcon : SangsongIcon;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t(TYPE_NAME[code])}
      style={[
        tw`items-center justify-center`,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: GROUP_COLOR[groupOf(code)],
        },
      ]}>
      {Full ? (
        <Full width={size} height={size} />
      ) : (
        <>
          <Character width={size * 0.7} height={size * 0.7} />
          <View style={[tw`absolute`, PROP_BOX[stage]]}>
            <Prop width="100%" height="100%" />
          </View>
        </>
      )}
    </View>
  );
};

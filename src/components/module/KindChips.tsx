import React from 'react';
import {View} from 'react-native';
import tw from 'twrnc';
import {SONG_KINDS, SongKind} from '../../constants';
import ChoiceChip from '../button/ChoiceChip';

type Props = {
  selected: SongKind[]; // 고른 순서. 곡도 이 순서로 섞인다
  onChange: (kinds: SongKind[]) => void;
};

const KindChips = ({selected, onChange}: Props) => (
  <View style={tw`flex-row flex-wrap gap-2`}>
    {SONG_KINDS.map(({key, label}) => {
      const on = selected.includes(key);
      return (
        <ChoiceChip
          key={key}
          label={label}
          selected={on}
          onPress={() =>
            onChange(on ? selected.filter(k => k !== key) : [...selected, key])
          }
        />
      );
    })}
  </View>
);

export default KindChips;

import React from 'react';
import {ScrollView, TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../../constants';
import {KeepListItem} from '../../../types';
import CustomText from '../../text/CustomText';
import {UnknownChip} from './UnknownChip';

type Props = {
  lists: KeepListItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onCreate: () => void;
  onLongPress: (item: KeepListItem) => void;
  onUnknown: () => void;
};

const KeepListChips = ({
  lists,
  selectedId,
  onSelect,
  onCreate,
  onLongPress,
  onUnknown,
}: Props) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    style={tw`flex-grow-0`}
    contentContainerStyle={tw`px-3 py-2`}>
    {lists.map(l => {
      const on = l.keepListId === selectedId;
      return (
        <TouchableOpacity
          key={l.keepListId}
          activeOpacity={0.8}
          onPress={() => onSelect(l.keepListId)}
          onLongPress={() => onLongPress(l)}
          style={tw`mr-2 px-3 py-2 rounded-full bg-[${
            on ? designatedColor.VIOLET : designatedColor.GRAY5
          }]`}>
          <CustomText
            style={tw`text-[13px] text-[${
              on ? designatedColor.ON_ACCENT : designatedColor.TEXT
            }]`}>
            {l.name} {l.songCount}
          </CustomText>
        </TouchableOpacity>
      );
    })}
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onCreate}
      style={tw`px-3 py-2 rounded-full border border-[${designatedColor.GRAY5}]`}>
      <CustomText style={tw`text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
        + 새 보관함
      </CustomText>
    </TouchableOpacity>
    <UnknownChip onPress={onUnknown} />
  </ScrollView>
);

export {KeepListChips};

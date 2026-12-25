import React from 'react';
import {ScrollView, TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../../constants';
import {KeepListItem} from '../../../types';
import CustomText from '../../text/CustomText';
import {UnknownChip} from './UnknownChip';
import {t} from '../../../i18n';

type Props = {
  lists: KeepListItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onCreate: () => void;
  onLongPress: (item: KeepListItem) => void;
  onMore: (item: KeepListItem) => void;
  onUnknown: () => void;
};

const KeepListChips = ({
  lists,
  selectedId,
  onSelect,
  onCreate,
  onLongPress,
  onMore,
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
            {l.isPublic ? (
              <CustomText
                testID="keeplist-public-badge"
                style={tw`text-[10px] text-[${
                  on ? designatedColor.ON_ACCENT : designatedColor.TEXT_MUTED
                }]`}>
                {' '}
                {t('공개')}
              </CustomText>
            ) : null}
          </CustomText>
        </TouchableOpacity>
      );
    })}
    <TouchableOpacity
      testID="keeplist-more"
      accessibilityLabel={t('보관함 메뉴')}
      accessibilityRole="button"
      hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
      activeOpacity={0.8}
      onPress={() => {
        const cur = lists.find(l => l.keepListId === selectedId) ?? lists[0];
        if (cur) {
          onMore(cur);
        }
      }}
      style={tw`mr-2 px-3 py-2 rounded-full bg-[${designatedColor.GRAY5}]`}>
      <CustomText style={tw`text-[13px] text-[${designatedColor.TEXT}]`}>
        ⋯
      </CustomText>
    </TouchableOpacity>
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onCreate}
      style={tw`px-3 py-2 rounded-full border border-[${designatedColor.GRAY5}]`}>
      <CustomText style={tw`text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
        {t('+ 새 보관함')}
      </CustomText>
    </TouchableOpacity>
    <UnknownChip onPress={onUnknown} />
  </ScrollView>
);

export {KeepListChips};

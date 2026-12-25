import React, {useState} from 'react';
import {Modal, Pressable, Switch, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor, TASTE_TAGS} from '../../constants';
import CustomText from '../text/CustomText';
import type {SingGender, VocalRange} from '../../types/userInfo';
import {msg, t} from '../../i18n';

type Picked = {
  vocalRange: VocalRange | null;
  preferEasy: boolean;
  tags?: string[];
  singGender?: SingGender; // omitted until one is picked: the server keeps the stored value
};

const MAX_TAGS = 3;

type PreferenceSheetProps = {
  visible: boolean;
  initial?: {
    vocalRange: VocalRange | null;
    preferEasy: boolean | null;
    singGender?: SingGender | null;
  };
  onSave: (p: Picked) => void;
  onSkip: () => void;
  onClose: () => void;
  saveLabel?: string;
  initialTags?: string[];
  showTags?: boolean;
};

const RANGES: {value: VocalRange; label: string}[] = [
  {value: 'high', label: msg('고음 자신 있어요')},
  {value: 'mid', label: msg('보통이에요')},
  {value: 'low', label: msg('저음이 편해요')},
];

const SING_GENDERS: {value: SingGender; label: string}[] = [
  {value: 'male', label: msg('남자 노래')},
  {value: 'female', label: msg('여자 노래')},
  {value: 'any', label: msg('상관없음')},
];

const Chip = ({
  testID,
  label,
  selected,
  onPress,
}: {
  testID: string;
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    testID={testID}
    accessibilityRole="button"
    accessibilityState={{selected}}
    style={tw`flex-1 items-center py-3 border border-[${
      selected ? designatedColor.ACCENT : designatedColor.LINE
    }] bg-[${selected ? designatedColor.ACCENT_SOFT : designatedColor.SURFACE}]`}
    onPress={onPress}>
    <CustomText
      style={tw`text-[${
        selected ? designatedColor.ACCENT : designatedColor.TEXT
      }] text-[13px]${selected ? ' font-bold' : ''}`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

const PreferenceSheet = ({
  visible,
  initial,
  onSave,
  onSkip,
  onClose,
  saveLabel = t('저장하고 검색'),
  initialTags,
  showTags = false,
}: PreferenceSheetProps) => {
  const insets = useSafeAreaInsets();
  const [vocalRange, setVocalRange] = useState<VocalRange | null>(
    initial?.vocalRange ?? null,
  );
  const [preferEasy, setPreferEasy] = useState<boolean>(!!initial?.preferEasy);
  const [tags, setTags] = useState<string[]>(initialTags ?? []);
  const [singGender, setSingGender] = useState<SingGender | null>(
    initial?.singGender ?? null,
  );

  const toggleTag = (key: string) =>
    setTags(cur =>
      cur.includes(key)
        ? cur.filter(k => k !== key)
        : cur.length < MAX_TAGS
        ? [...cur, key]
        : cur,
    );

  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}>
      <View style={tw`flex-1 justify-end`}>
        <Pressable
          testID="pref-backdrop"
          accessibilityRole="button"
          accessibilityLabel={t('닫기')}
          style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
          onPress={onClose}
        />
        <View
          style={[
            tw`bg-[${designatedColor.SURFACE}] px-6 pt-6 pb-8`,
            {paddingBottom: 32 + insets.bottom},
          ]}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-4`}>
            {t('노래 취향을 알려주세요')}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[15px] mb-2`}>
            {t('주로 부르는 노래')}
          </CustomText>
          <View style={tw`flex-row gap-2 mb-5`}>
            {SING_GENDERS.map(({value, label}) => (
              <Chip
                key={value}
                testID={`pref-sing-${value}`}
                label={t(label)}
                selected={singGender === value}
                onPress={() => setSingGender(value)}
              />
            ))}
          </View>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[15px] mb-2`}>
            {t('음역')}
          </CustomText>
          <View style={tw`flex-row gap-2`}>
            {RANGES.map(({value, label}) => {
              const selected = vocalRange === value;
              return (
                <Chip
                  key={value}
                  testID={`pref-${value}`}
                  label={t(label)}
                  selected={selected}
                  onPress={() => setVocalRange(selected ? null : value)}
                />
              );
            })}
          </View>
          <View style={tw`flex-row justify-between items-center mt-5`}>
            <CustomText style={tw`text-[${designatedColor.TEXT}] text-[15px]`}>
              {t('쉬운 곡이 좋아요')}
            </CustomText>
            <Switch
              testID="pref-easy"
              accessibilityLabel={t('쉬운 곡이 좋아요')}
              value={preferEasy}
              onValueChange={setPreferEasy}
              trackColor={{
                false: designatedColor.LINE_STRONG,
                true: designatedColor.ACCENT,
              }}
            />
          </View>
          {showTags && (
            <View style={tw`mt-5`}>
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[15px] mb-2`}>
                {t('좋아하는 분위기 (최대 3개)')}
              </CustomText>
              <View style={tw`flex-row flex-wrap gap-2`}>
                {TASTE_TAGS.map(({key, label}) => {
                  const selected = tags.includes(key);
                  return (
                    <TouchableOpacity
                      key={key}
                      testID={`pref-tag-${key}`}
                      accessibilityRole="button"
                      accessibilityState={{selected}}
                      style={tw`px-3 py-2 border border-[${
                        selected ? designatedColor.ACCENT : designatedColor.LINE
                      }] bg-[${
                        selected
                          ? designatedColor.ACCENT_SOFT
                          : designatedColor.SURFACE
                      }]`}
                      onPress={() => toggleTag(key)}>
                      <CustomText
                        style={tw`text-[${
                          selected
                            ? designatedColor.ACCENT
                            : designatedColor.TEXT
                        }] text-[13px]${selected ? ' font-bold' : ''}`}>
                        {t(label)}
                      </CustomText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
          <TouchableOpacity
            testID="pref-save"
            accessibilityRole="button"
            style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-6`}
            onPress={() =>
              onSave({
                vocalRange,
                preferEasy,
                ...(showTags ? {tags} : {}),
                ...(singGender ? {singGender} : {}),
              })
            }>
            <CustomText
              style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
              {saveLabel}
            </CustomText>
          </TouchableOpacity>
          <TouchableOpacity
            testID="pref-skip"
            accessibilityRole="button"
            style={tw`py-3 mt-1`}
            onPress={onSkip}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-center`}>
              {t('건너뛰기')}
            </CustomText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export {PreferenceSheet};

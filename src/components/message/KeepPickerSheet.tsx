import React, {useEffect, useState} from 'react';
import {Modal, Pressable, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import KeepListNameSheet from './KeepListNameSheet';
import useKeepPickerStore from '../../store/useKeepPickerStore';
import useKeepListsStore from '../../store/useKeepListsStore';
import {
  addKeepListSongs,
  createKeepList,
  getSongKeepLists,
  removeKeepListSongs,
} from '../../api/keepList-api';
import {showToast} from '../../utils/toast';

const KeepPickerSheet = () => {
  const insets = useSafeAreaInsets();
  const request = useKeepPickerStore(s => s.request);
  const finish = useKeepPickerStore(s => s.finish);
  const {lists, lastPicked, setLists, setLastPicked} = useKeepListsStore();
  const [initial, setInitial] = useState<number[]>([]);
  const [checked, setChecked] = useState<number[]>([]);
  const [naming, setNaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!request) {
      return;
    }
    let alive = true;
    setNaming(false);
    setBusy(false);
    setLoaded(false);
    setInitial([]);
    setChecked([]);
    getSongKeepLists(request.songId)
      .then(ids => {
        if (!alive) {
          return;
        }
        setInitial(ids);
        const defaultId = useKeepListsStore
          .getState()
          .lists.find(l => l.isDefault)?.keepListId;
        const pre =
          request.mode === 'add' && ids.length === 0
            ? lastPicked.length > 0
              ? lastPicked
              : defaultId !== undefined
              ? [defaultId]
              : []
            : ids;
        setChecked(pre);
        setLoaded(true);
      })
      .catch(() => {
        if (alive) {
          showToast('보관함 정보를 불러오지 못했어요.');
          finish(null);
        }
      });
    return () => {
      alive = false;
    };
    // request 객체가 바뀔 때만 다시 불러온다
  }, [request]);

  const toggle = (id: number) =>
    loaded &&
    setChecked(cur =>
      cur.includes(id) ? cur.filter(i => i !== id) : [...cur, id],
    );

  const done = async () => {
    if (!request || busy || !loaded) {
      return;
    }
    setBusy(true);
    const {songId} = request;
    try {
      await Promise.all([
        ...checked
          .filter(id => !initial.includes(id))
          .map(id => addKeepListSongs(id, [songId])),
        ...initial
          .filter(id => !checked.includes(id))
          .map(id => removeKeepListSongs(id, [songId])),
      ]);
      if (checked.length > 0) {
        setLastPicked(checked);
      }
      // 그 사이 다른 요청이 열렸으면 그 요청을 건드리지 않는다
      if (useKeepPickerStore.getState().request === request) {
        finish(checked.length > 0);
      }
    } catch (e) {
      console.error('Error saving keep lists:', e);
      showToast('저장하지 못했어요. 다시 시도해주세요.');
      setBusy(false);
    }
  };

  const create = async (name: string) => {
    try {
      const created = await createKeepList(name);
      setLists([...lists, created]);
      setChecked(cur => [...cur, created.keepListId]);
      setNaming(false);
    } catch (e) {
      console.error('Error creating keep list:', e);
      showToast('보관함을 만들지 못했어요.');
    }
  };

  const close = () => finish(null);

  return (
    <>
      <Modal
        transparent
        visible={!!request}
        animationType="slide"
        onRequestClose={close}>
        <View style={tw`flex-1 justify-end`}>
          <Pressable
            testID="keep-backdrop"
            accessibilityRole="button"
            accessibilityLabel="닫기"
            style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
            onPress={close}
          />
          <View
            style={[
              tw`bg-[${designatedColor.SURFACE}] px-6 pt-6`,
              {paddingBottom: 32 + insets.bottom},
            ]}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-2`}>
              보관함 고르기
            </CustomText>
            {lists.map(l => {
              const on = checked.includes(l.keepListId);
              return (
                <TouchableOpacity
                  key={l.keepListId}
                  testID={`keep-row-${l.keepListId}`}
                  accessibilityRole="button"
                  accessibilityState={{checked: on}}
                  style={tw`flex-row justify-between items-center py-3`}
                  onPress={() => toggle(l.keepListId)}>
                  <CustomText
                    style={tw`text-[${
                      on ? designatedColor.ACCENT : designatedColor.TEXT
                    }] text-[15px]`}>
                    {l.name} · {l.songCount}곡
                  </CustomText>
                  {on && (
                    <CustomText style={tw`text-[${designatedColor.ACCENT}]`}>
                      ✓
                    </CustomText>
                  )}
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              testID="keep-new"
              accessibilityRole="button"
              style={tw`py-3`}
              onPress={() => setNaming(true)}>
              <CustomText style={tw`text-[${designatedColor.ACCENT}]`}>
                + 새 보관함
              </CustomText>
            </TouchableOpacity>
            <TouchableOpacity
              testID="keep-done"
              accessibilityRole="button"
              style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-3`}
              onPress={done}>
              <CustomText
                style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
                완료
              </CustomText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <KeepListNameSheet
        visible={naming}
        title="새 보관함"
        onSubmit={create}
        onClose={() => setNaming(false)}
      />
    </>
  );
};

export default KeepPickerSheet;

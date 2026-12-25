import React, {useEffect, useState} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  TouchableOpacity,
  View,
} from 'react-native';
import tw from 'twrnc';
import {SafeAreaView} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {KeepListNameForm} from './KeepListNameSheet';
import useKeepPickerStore from '../../store/useKeepPickerStore';
import useKeepListsStore from '../../store/useKeepListsStore';
import {
  addKeepListSongs,
  createKeepList,
  getSongKeepLists,
  removeKeepListSongs,
} from '../../api/keepList-api';
import {showToast} from '../../utils/toast';
import {fullSlots, slotsFromError} from '../../utils/keepSlots';
import KeepSlotLimit from './KeepSlotLimit';
import {KeepListSlots} from '../../types';
import {t} from '../../i18n';

const KeepPickerSheet = () => {
  const request = useKeepPickerStore(s => s.request);
  const finish = useKeepPickerStore(s => s.finish);
  const {lists, setLists, setLastPicked} = useKeepListsStore();
  const [initial, setInitial] = useState<number[]>([]);
  const [checked, setChecked] = useState<number[]>([]);
  const [naming, setNaming] = useState(false);
  const [limit, setLimit] = useState<KeepListSlots | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // 토스트는 Modal 아래에 깔려 안 보여서 시트 안에 적는다
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!request) {
      return;
    }
    let alive = true;
    setNaming(false);
    setLimit(null);
    setBusy(false);
    setLoaded(false);
    setError(null);
    setInitial([]);
    setChecked([]);
    getSongKeepLists(request.songId)
      .then(ids => {
        if (!alive) {
          return;
        }
        setInitial(ids);
        const {lists: known, lastPicked} = useKeepListsStore.getState();
        // 지운 보관함은 고르지 않는다 (저장이 404로 실패한다)
        const picked = lastPicked.filter(id =>
          known.some(l => l.keepListId === id),
        );
        const defaultId = known.find(l => l.isDefault)?.keepListId;
        const pre =
          request.mode === 'add' && ids.length === 0
            ? picked.length > 0
              ? picked
              : defaultId !== undefined
              ? [defaultId]
              : []
            : ids;
        setChecked(pre);
        setLoaded(true);
      })
      .catch(() => {
        if (alive) {
          showToast(t('보관함 정보를 불러오지 못했어요.'));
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
    setError(null);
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
      setError(t('저장하지 못했어요. 다시 시도해주세요.'));
      setBusy(false);
    }
  };

  const create = async (name: string, isPublic: boolean) => {
    try {
      const created = await createKeepList(name, isPublic);
      setLists([...lists, created]);
      setChecked(cur => [...cur, created.keepListId]);
      setNaming(false);
      setError(null);
    } catch (e) {
      const full = slotsFromError(e);
      if (full) {
        setNaming(false);
        setLimit(full);
        return;
      }
      console.error('Error creating keep list:', e);
      setError(t('보관함을 만들지 못했어요.'));
    }
  };

  const openNew = async () => {
    const full = await fullSlots();
    full ? setLimit(full) : setNaming(true);
  };

  // 저장 중엔 닫지 않는다: 닫으면 부른 쪽은 취소(null)로 알지만 저장은 끝난다
  const close = () => {
    if (!busy) {
      finish(null);
    }
  };
  // 이름 입력·한도 안내 중 바깥을 누르면 목록으로 돌아간다
  const back = () => {
    if (naming || limit) {
      setNaming(false);
      setLimit(null);
    } else {
      close();
    }
  };

  return (
    <Modal
      transparent
      visible={!!request}
      animationType="slide"
      onRequestClose={back}>
      <KeyboardAvoidingView behavior="padding" style={tw`flex-1 justify-end`}>
        <Pressable
          testID="keep-backdrop"
          accessibilityRole="button"
          accessibilityLabel={t('닫기')}
          style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
          onPress={back}
        />
        {/* Modal은 내비게이션 바 밑까지 그려진다 — 훅 값(본 창 기준)이 아니라 이 창의 inset을 쓴다 */}
        <SafeAreaView
          edges={['bottom']}
          style={tw`bg-[${designatedColor.SURFACE}] px-6 pt-6 pb-8 rounded-t-xl`}>
          {error && (
            <CustomText
              testID="keep-error"
              style={tw`text-[${designatedColor.RED}] text-[13px] mb-2`}>
              {error}
            </CustomText>
          )}
          {limit ? (
            <KeepSlotLimit slots={limit} onLeave={() => finish(null)} />
          ) : naming ? (
            // 두 번째 Modal 대신 이 시트 안에서 이름을 받는다 (열 때마다 새로 마운트 = 빈 칸)
            <KeepListNameForm
              title={t('새 보관함')}
              showPublic
              onSubmit={create}
            />
          ) : (
            <>
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-2`}>
                {t('보관함 고르기')}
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
                      {t('{title} · {n}곡', {title: l.name, n: l.songCount})}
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
                onPress={openNew}>
                <CustomText style={tw`text-[${designatedColor.ACCENT}]`}>
                  {t('+ 새 보관함')}
                </CustomText>
              </TouchableOpacity>
              <TouchableOpacity
                testID="keep-done"
                accessibilityRole="button"
                style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-3`}
                onPress={done}>
                <CustomText
                  style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
                  {t('완료')}
                </CustomText>
              </TouchableOpacity>
            </>
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default KeepPickerSheet;

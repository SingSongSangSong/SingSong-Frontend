import React, {useRef} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import {keepStackNavigations} from '../../constants';
import {KeepStackParamList, Song} from '../../types';
import {postSungSongs} from '../../api/sung-api';
import queryClient from '../../api/queryClient';
import {keptSongs, SongPicker} from '../../components/module/keep/SongPicker';
import {requireLogin} from '../../utils/requireLogin';
import {showToast} from '../../utils/toast';
import {t} from '../../i18n';

type Props = StackScreenProps<
  KeepStackParamList,
  typeof keepStackNavigations.KEEP_SUNG_ADDITION
>;

const MAX = 50; // 서버 sungAddMax와 같다

function SungAdditionScreen({navigation}: Props) {
  const saving = useRef(false);

  const save = async (picked: Song[]) => {
    if (saving.current) {
      return;
    }
    saving.current = true;
    try {
      if (!(await requireLogin('sing'))) {
        return;
      }
      const added = await postSungSongs(picked.map(s => s.songId));
      ['sungSongs', 'explore'].forEach(k =>
        queryClient.invalidateQueries({queryKey: [k]}),
      );
      showToast(
        added ? t('{n}곡을 적었어요', {n: added}) : t('방금 적은 곡이에요'),
      );
      if (navigation.isFocused()) {
        navigation.goBack(); // 저장하는 사이 떠났으면 다른 화면을 닫지 않는다
      }
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
    } finally {
      saving.current = false;
    }
  };

  return (
    <SongPicker
      name="sungAddition"
      first={keptSongs}
      firstLabel={t('보관함에 담은 곡')}
      emptyText={t('보관함이 비어 있어요. 위에서 부른 곡을 검색해 보세요')}
      max={MAX}
      maxText={t('한 번에 {n}곡까지 적을 수 있어요', {n: MAX})}
      submitLabel={n => t('{n}곡 적기', {n})}
      onSubmit={save}
      onBack={navigation.goBack}
    />
  );
}

export default SungAdditionScreen;

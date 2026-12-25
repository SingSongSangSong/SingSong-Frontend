import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import {useQueryClient} from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {designatedColor} from '../../constants';
import {KonoPin, KonoRatingBody} from '../../types';
import {rateKono} from '../../api/kono-api';
import {nextQuestion, promptKey} from '../../utils/konoPrompt';
import {showToast} from '../../utils/toast';
import CustomText from '../text/CustomText';
import {msg, t} from '../../i18n';

type KonoPromptCardProps = {
  kono: Pick<KonoPin, 'konoId' | 'name' | 'coin'>;
  onClose: () => void;
};

// 화면 읽기에서 이모지 대신 읽을 말
const SPOKEN: Record<string, string> = {
  '😣': msg('별로'),
  '😐': msg('보통'),
  '😆': msg('좋아요'),
};

// 한 질문씩 묻고, 탭할 때마다 바로 저장한다. 중간에 닫아도 그때까지 답은 남는다.
const KonoPromptCard = ({kono, onClose}: KonoPromptCardProps) => {
  const qc = useQueryClient();
  const [answered, setAnswered] = useState<Set<string>>(new Set());
  const [coin, setCoin] = useState(kono.coin);
  const toasted = useRef(false);
  const saves = useRef<Promise<boolean>[]>([]);
  const q = nextQuestion(answered, coin);
  const done = q === null;

  useEffect(() => {
    // 지도 평가하기로 열어도 그날 홈에서 다시 묻지 않게
    AsyncStorage.setItem(promptKey(kono.konoId, new Date()), '1');
    const pending = saves.current;
    // 상세 재조회는 카카오를 실시간으로 부르니, 답마다가 아니라 카드가 닫힐 때 한 번만
    return () => {
      Promise.all(pending).then(ok => {
        if (ok.includes(true)) {
          qc.invalidateQueries({queryKey: ['kono', kono.konoId]});
          qc.invalidateQueries({queryKey: ['konos']}); // 보라 핀
        }
      });
    };
  }, []);

  useEffect(() => {
    if (done) {
      const timer = setTimeout(onClose, 1500);
      return () => clearTimeout(timer);
    }
  }, [done]);

  const answer = (body: KonoRatingBody, key: string) => {
    setAnswered(prev => new Set(prev).add(key));
    if (body.isCoin !== undefined) {
      setCoin(body.isCoin);
    }
    saves.current.push(
      rateKono(kono.konoId, body).then(
        () => true,
        () => {
          if (!toasted.current) {
            toasted.current = true;
            showToast(t('평가를 저장하지 못했어요'));
          }
          return false;
        },
      ),
    );
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: designatedColor.SURFACE,
          borderColor: designatedColor.LINE_STRONG,
        },
      ]}>
      <View style={styles.header}>
        <CustomText style={styles.title} numberOfLines={1}>
          {t('🎤 지금 {name}이세요?', {name: kono.name})}
        </CustomText>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('닫기')}
          hitSlop={12}
          onPress={onClose}>
          <CustomText
            style={[styles.close, {color: designatedColor.TEXT_MUTED}]}>
            ✕
          </CustomText>
        </TouchableOpacity>
      </View>
      {q ? (
        <View style={styles.row}>
          <CustomText style={styles.question}>{t(q.label)}</CustomText>
          {q.choices.map(c => (
            <TouchableOpacity
              key={c.label}
              accessibilityRole="button"
              accessibilityLabel={t(SPOKEN[c.label] ?? c.label)}
              onPress={() =>
                answer({[q.key]: c.value} as KonoRatingBody, q.key)
              }
              style={[
                styles.choice,
                {borderColor: designatedColor.LINE_STRONG},
              ]}>
              <CustomText style={c.label in SPOKEN ? styles.face : styles.word}>
                {t(c.label)}
              </CustomText>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <CustomText style={[styles.question, styles.thanks]}>
          {t('고마워요!')}
        </CustomText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: {flexDirection: 'row', alignItems: 'center', gap: 8},
  title: {flex: 1, fontSize: 15, fontWeight: '700'},
  close: {fontSize: 16},
  row: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  question: {fontSize: 14, marginRight: 4},
  thanks: {marginTop: 12},
  choice: {
    minWidth: 44,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  face: {fontSize: 22},
  word: {fontSize: 14, fontWeight: '600'},
});

export default KonoPromptCard;

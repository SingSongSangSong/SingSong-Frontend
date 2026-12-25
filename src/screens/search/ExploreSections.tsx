import React, {useState} from 'react';
import {ScrollView, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../../components/text/CustomText';
import {SectionHeader} from '../../components/module/SectionHeader';
import {SingNowCard} from '../../components/card/SingNowCard';
import {ExploreSongRow} from '../../components/item/ExploreSongRow';
import useSing from '../../hooks/useSing';
import useUnknown from '../../hooks/useUnknown';
import type {ExploreResponse, ExploreSong, SeedKind} from '../../types';
import {msg, t} from '../../i18n';
import {SongName} from '../../hooks/useSongName';

const SEED_TITLE: Record<SeedKind, string> = {
  sung: msg('이어서 부르기 좋은 곡'),
  recent: msg('최근 본 곡과 비슷한 곡'),
  taste: msg('내 취향에 맞는 곡'),
  popular: msg('요즘 많이 부르는 곡'),
};

// 서버 seedReason과 같은 규칙: 마지막 글자에 받침이 있으면 '과'.
const similarTo = (name: string) => {
  const c = name.charCodeAt(name.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28
    ? t('{name}과 비슷한 곡', {name})
    : t('{name}와 비슷한 곡', {name});
};

const ExploreCard = ({
  song,
  onPressSong,
}: {
  song: ExploreSong;
  onPressSong: (song: ExploreSong) => void;
}) => {
  const {sung, toggle} = useSing(song.songId, song.isSungToday);
  const {unknown, toggle: toggleUnknown} = useUnknown(song.songId, false);
  if (unknown) {
    return null;
  }
  return (
    <SingNowCard
      item={{...song, reason: song.reasons?.[0], kept: song.isKeep}}
      onPress={() => onPressSong(song)}
      sung={sung}
      onToggleSung={toggle}
      onUnknown={toggleUnknown}
    />
  );
};

const CardRow = ({
  songs,
  onPressSong,
}: {
  songs: ExploreSong[];
  onPressSong: (song: ExploreSong) => void;
}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={tw`px-4`}
    style={tw`mb-6`}>
    {songs.map(s => (
      <ExploreCard key={s.songId} song={s} onPressSong={onPressSong} />
    ))}
  </ScrollView>
);

const PREVIEW = 3;

// 보관함 줄: 3곡만 보이고, 더 보기로 그 섹션만 펼치거나 접는다.
const KeepListRows = ({
  id,
  songs,
  onPressSong,
}: {
  id: number;
  songs: ExploreSong[];
  onPressSong: (song: ExploreSong) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState<number[]>([]);
  const shown = songs.filter(s => !hidden.includes(s.songId));
  const visible = open ? shown : shown.slice(0, PREVIEW);
  // 숨긴 행도 마운트해 둬야 몰라요가 실패해 되돌아올 때 알 수 있다(null을 그린다).
  const rendered = songs.filter(
    s => hidden.includes(s.songId) || visible.includes(s),
  );
  return (
    <View
      style={tw`mx-4 mb-4 rounded-[20px] pb-2 bg-[${designatedColor.SURFACE}]`}>
      {rendered.map(s => (
        <ExploreSongRow
          key={s.songId}
          song={s}
          onPressSong={onPressSong}
          onHiddenChange={(id, isHidden) =>
            setHidden(h =>
              isHidden
                ? h.includes(id)
                  ? h
                  : [...h, id]
                : h.filter(x => x !== id),
            )
          }
        />
      ))}
      {shown.length > PREVIEW && (
        <TouchableOpacity
          testID={`more-${id}`}
          onPress={() => setOpen(!open)}
          accessibilityRole="button"
          accessibilityLabel={open ? t('접기') : t('더 보기')}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
          style={tw`px-4 py-2 items-end`}>
          <CustomText style={tw`text-[13px] text-[${designatedColor.ACCENT}]`}>
            {open ? t('접기') : t('더 보기 ›')}
          </CustomText>
        </TouchableOpacity>
      )}
    </View>
  );
};

const SungChip = ({
  label,
  testID,
  on,
  onPress,
  onLongPress,
  accessibilityHint,
}: {
  label: string;
  testID: string;
  on?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityHint?: string;
}) => (
  <TouchableOpacity
    testID={testID}
    onPress={onPress}
    onLongPress={onLongPress}
    accessibilityHint={accessibilityHint}
    activeOpacity={0.8}
    accessibilityRole="button"
    accessibilityState={{selected: !!on}}
    style={tw`mr-2 px-3 py-2 rounded-full bg-[${
      on ? designatedColor.ACCENT : designatedColor.SURFACE
    }]`}>
    <CustomText
      numberOfLines={1}
      style={tw`text-[13px] text-[${
        on ? designatedColor.ON_ACCENT : designatedColor.TEXT
      }]`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

const ALL = 0;

const ExploreSections = ({
  data,
  onPressSong,
}: {
  data: ExploreResponse;
  onPressSong: (song: ExploreSong) => void;
}) => {
  const rows = data.sungSimilar ?? [];
  // 기본은 가장 최근에 부른 곡: 평균 낸 전체는 한 장르(발라드)로 쏠리기 쉽다
  // 처음 연 순간에 정한다: 불렀어요 뒤 다시 불러와 새 곡이 앞에 와도 보던 탭이 바뀌지 않게
  const [picked, setPicked] = useState<number | null>(
    data.sungSimilar?.[0]?.songId ?? null,
  );
  const tabs = rows.length > 0;
  const tab =
    picked !== null && (picked === ALL || rows.some(r => r.songId === picked))
      ? picked
      : rows[0]?.songId ?? ALL;
  const row = rows.find(r => r.songId === tab);
  const tabSong = data.sungToday.find(s => s.songId === tab);
  return (
    <View>
      <SectionHeader title={t('오늘 부른 곡')} />
      {data.sungToday.length === 0 ? (
        <CustomText
          style={tw`px-4 mb-6 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
          {t("노래방에서 부른 곡에 '불렀어요'를 누르면 다음 곡을 더 잘 골라 드려요")}
        </CustomText>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={tw`px-4`}
          style={tw`mb-6`}>
          {tabs && (
            <SungChip
              label={t('전체')}
              testID="sung-tab-all"
              on={tab === ALL}
              onPress={() => setPicked(ALL)}
            />
          )}
          {data.sungToday.map(s => {
            const hasRow = rows.some(r => r.songId === s.songId);
            return (
<SongName key={s.songId} song={s}>{({title}) => (
              <SungChip
                label={title}
                testID={`sung-tab-${s.songId}`}
                on={tabs && tab === s.songId}
                // 줄이 있는 칩은 탭, 길게 누르면 곡 상세. 줄이 없으면 예전처럼 곡 상세
                onPress={() =>
                  hasRow ? setPicked(s.songId) : onPressSong(s)
                }
                onLongPress={hasRow ? () => onPressSong(s) : undefined}
                accessibilityHint={
                  hasRow ? t('길게 누르면 곡 상세로 가요') : undefined
                }
              />
)}</SongName>
            );
          })}
        </ScrollView>
      )}
      {tabs ? (
        <>
          {row && tabSong ? (
            <SongName song={tabSong}>
              {({title}) => <SectionHeader title={similarTo(title)} />}
            </SongName>
          ) : (
            <SectionHeader title={t(SEED_TITLE[data.seedKind])} />
          )}
          <KeepListRows
            key={tab}
            id={tab}
            songs={row ? row.songs : data.next}
            onPressSong={onPressSong}
          />
        </>
      ) : (
        <>
          <SectionHeader title={t(SEED_TITLE[data.seedKind])} />
          <CardRow songs={data.next} onPressSong={onPressSong} />
        </>
      )}
      {data.keepLists.map(l => (
        <View key={l.keepListId}>
          <SectionHeader title={similarTo(l.name)} />
          <KeepListRows
            id={l.keepListId}
            songs={l.songs}
            onPressSong={onPressSong}
          />
        </View>
      ))}
    </View>
  );
};

export default ExploreSections;

import React, {useCallback, useState} from 'react';
import {RefreshControl, ScrollView} from 'react-native';
import tw from 'twrnc';
import {useFocusEffect} from '@react-navigation/native';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {StackScreenProps} from '@react-navigation/stack';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import usePlayground from '../../hooks/usePlayground';
import {Post, PlaygroundStackParamList} from '../../types';
import {getHotPosts} from '../../api/post-api';
import CustomText from '../../components/text/CustomText';
import {PostItem} from '../../components';
import SongRequestCard from '../../components/module/SongRequestCard';
import {InlineBanner} from '../../components/ads/InlineBanner';
import {
  PlaygroundGameCards,
  SectionTitle,
} from '../../components/module/PlaygroundGameCards';

type PlaygroundScreenProps = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND
>;

const HOT = 3;

// 놀이터: 신청곡 · 이번 주 플리 배너 · 노래방에서 바로(8개) · 오늘 멤버 · 핫게시글 3개
function PlaygroundScreen(props: PlaygroundScreenProps) {
  const {handleOnPressPost} = usePlayground({navigation: props.navigation});
  const qc = useQueryClient();
  // 좋아요 많은 글 3개(옛 서버는 sort를 무시해 최신 3개)
  const hotQ = useQuery({
    queryKey: ['hotPosts'],
    queryFn: () => getHotPosts(HOT),
    select: (d: {data: {posts: Post[]}}) => d.data.posts.slice(0, HOT),
  });
  const hot = hotQ.data ?? [];
  const refetchHot = hotQ.refetch;
  const [refreshing, setRefreshing] = useState(false);

  // 글 쓰고 돌아오면 미리보기를 새로 읽는다
  useFocusEffect(
    useCallback(() => {
      refetchHot();
    }, [refetchHot]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchHot(),
        qc.invalidateQueries({queryKey: ['quizToday']}),
        qc.invalidateQueries({queryKey: ['weeklyPlaylists']}),
        qc.invalidateQueries({queryKey: ['songRequests']}),
      ]);
    } finally {
      setRefreshing(false);
    }
  };


  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}
      contentContainerStyle={tw`pb-32`}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={designatedColor.VIOLET}
          accessibilityLabel="새로고침"
        />
      }>
      <SongRequestCard
        onPress={() =>
          props.navigation.push(
            playgroundStackNavigations.PLAYGROUND_SONG_REQUESTS,
          )
        }
      />
      <PlaygroundGameCards navigation={props.navigation} />
      <InlineBanner />
      <SectionTitle
        title="핫게시글"
        action="전체 보기"
        onAction={() =>
          props.navigation.push(playgroundStackNavigations.PLAYGROUND_COMMUNITY)
        }
      />
      {hotQ.isError || (hotQ.data && hot.length === 0) ? (
        <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] px-4 py-2`}>
          {hotQ.isError ? '불러오지 못했어요' : '아직 글이 없어요'}
        </CustomText>
      ) : null}
      {hot.map(p => (
        <PostItem
          key={p.postId}
          postId={p.postId}
          title={p.title}
          content={p.content}
          createdAt={p.createdAt}
          nickname={p.nickname}
          commentCount={p.commentCount}
          likes={p.likes}
          onPressPost={() =>
            handleOnPressPost(
              p.postId,
              p.title,
              p.content,
              p.createdAt,
              p.nickname,
              p.likes,
              p.commentCount,
            )
          }
        />
      ))}
    </ScrollView>
  );
}

export default PlaygroundScreen;

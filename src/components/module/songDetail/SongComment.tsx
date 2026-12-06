import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {designatedColor} from '../../../constants';
import useCommentStore from '../../../store/useCommentStore';
import {getComment} from '../../../api/comment-api';
import CustomText from '../../text/CustomText';
import {SectionHeader} from '../SectionHeader';
import {EmptyState} from '../../message/EmptyState';

type SongCommentProps = {
  songId: number;
  handleOnPressComment: () => void;
};

const SongComment = ({songId, handleOnPressComment}: SongCommentProps) => {
  const commentCount = useCommentStore(state => state.commentCount);
  const {data} = useQuery({
    queryKey: ['songCommentsPreview', songId, commentCount],
    queryFn: () => getComment(String(songId)),
    enabled: commentCount > 0,
  });
  const preview: {commentId: number; nickname: string; content: string}[] =
    data?.data?.slice(0, 3) ?? [];

  return (
    <TouchableOpacity
      style={tw`w-full mt-6`}
      onPress={handleOnPressComment}
      activeOpacity={0.8}>
      <SectionHeader title={`댓글 ${commentCount}`} />
      {commentCount === 0 ? (
        <EmptyState message="첫 댓글을 남겨 보세요" size={64} />
      ) : (
        <View style={tw`px-4`}>
          {preview.map(c => (
            <View key={c.commentId} style={tw`mb-3`}>
              <CustomText
                style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
                {c.nickname}
              </CustomText>
              <CustomText
                style={tw`text-[13px] text-[${designatedColor.TEXT}]`}
                numberOfLines={1}>
                {c.content}
              </CustomText>
            </View>
          ))}
          <CustomText style={tw`text-[12px] text-[${designatedColor.ACCENT}]`}>
            댓글 모두 보기
          </CustomText>
        </View>
      )}
    </TouchableOpacity>
  );
};

export {SongComment};

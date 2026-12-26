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
import {t} from '../../../i18n';
import {tName} from '../../../i18n/server';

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
      <SectionHeader title={t('댓글 {n}', {n: commentCount})} />
      {commentCount === 0 ? (
        <View style={tw`items-center`}>
          <EmptyState message={t('아직 댓글이 없어요')} size={64} />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('첫 댓글 남기기')}
            onPress={handleOnPressComment}
            activeOpacity={0.8}
            style={tw`mt-4 px-5 min-h-[44px] justify-center rounded-[12px] bg-[${designatedColor.ACCENT_SOFT}]`}>
            <CustomText
              style={tw`text-[14px] font-bold text-[${designatedColor.ACCENT}]`}>
              {t('첫 댓글 남기기')}
            </CustomText>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={tw`px-4`}>
          {preview.map(c => (
            <View key={c.commentId} style={tw`mb-3`}>
              <CustomText
                style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
                {tName(c.nickname)}
              </CustomText>
              <CustomText
                style={tw`text-[13px] text-[${designatedColor.TEXT}]`}
                numberOfLines={1}>
                {c.content}
              </CustomText>
            </View>
          ))}
          <CustomText style={tw`text-[12px] text-[${designatedColor.ACCENT}]`}>
            {t('댓글 모두 보기')}
          </CustomText>
        </View>
      )}
    </TouchableOpacity>
  );
};

export {SongComment};

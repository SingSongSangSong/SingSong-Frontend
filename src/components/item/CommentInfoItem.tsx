import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import CommentIcon from '../../assets/svg/commentGray.svg';

type CommentInfoItemProps = {
  songName: string;
  singerName: string;
  songNumber: number;
  onCommentPress: () => void;
  nickname: string;
  content: string;
  createdAt: string;
  likes: number;
  isLiked: boolean;
};

// 한 줄 띠: 닉네임 · 댓글. 곡 정보는 눌러서 들어간 화면에서 본다.
const CommentInfoItem = ({
  onCommentPress,
  nickname,
  content,
}: CommentInfoItemProps) => (
  <TouchableOpacity
    style={tw`mt-2 h-10 flex-row items-center bg-[${designatedColor.SURFACE}] rounded-[12px] px-4`}
    onPress={onCommentPress}
    activeOpacity={1}>
    <CommentIcon width={16} height={16} />
    <CustomText
      style={tw`max-w-[40%] text-[13px] text-[${designatedColor.TEXT_MUTED}] px-2`}
      numberOfLines={1}>
      {nickname}
    </CustomText>
    <CustomText
      style={tw`flex-1 text-[13px] text-[${designatedColor.TEXT}]`}
      numberOfLines={1}
      ellipsizeMode="tail">
      {content}
    </CustomText>
  </TouchableOpacity>
);

export {CommentInfoItem};

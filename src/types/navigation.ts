import {PickGenre} from './pick';

export type RouletteMode = 'order' | 'penalty' | 'topic';
import {
  appStackNavigations,
  authNavigations,
  homeStackNavigations,
  keepStackNavigations,
  konoStackNavigations,
  mainTabNavigations,
  playgroundStackNavigations,
  searchStackNavigations,
} from '../constants';
import {NavigatorScreenParams} from '@react-navigation/native';
import {Comment} from './comment';
import {Song} from './songs';
import {WorldcupFinish} from './game';
import type {LoginWhere} from '../utils/requireLogin';

type AuthStackParamList = {
  [authNavigations.AUTH_HOME]: undefined;
  [authNavigations.LOGIN]: undefined;
};

type MainTabParamList = {
  [mainTabNavigations.PLAYGROUND]:
    | NavigatorScreenParams<PlaygroundStackParamList>
    | undefined;
  [mainTabNavigations.HOME]:
    | NavigatorScreenParams<HomeStackParamList>
    | undefined;
  [mainTabNavigations.KEEP]: undefined;
  [mainTabNavigations.SEARCH]:
    | NavigatorScreenParams<SearchStackParamList>
    | undefined;
  [mainTabNavigations.KONO]: undefined;
};

type KonoStackParamList = {
  [konoStackNavigations.KONO_MAP]: undefined;
};

type AppStackParamList = {
  [appStackNavigations.SPLASH]: undefined;
  [appStackNavigations.MAIN]:
    | NavigatorScreenParams<MainTabParamList>
    | undefined;
  // where: 로그인 창을 부른 곳. 없으면 로그인이 끊겨 다시 로그인하는 것이다
  [appStackNavigations.LOGIN]: {where?: LoginWhere} | undefined;
  [appStackNavigations.EMAIL_LOGIN]: {where?: LoginWhere} | undefined;
  [appStackNavigations.TERMS]: {publicKeep: boolean};
  // home: 홈 카드에서 곡 담기 단계만 연다
  [appStackNavigations.ONBOARDING]: {from: 'signup' | 'home'};
};

type HomeStackParamList = {
  [homeStackNavigations.RCD_HOME]: undefined;
  [homeStackNavigations.RCD_DETAIL]: {tag: string};
  [homeStackNavigations.SETTING]: undefined;
  [homeStackNavigations.SONG_DETAIL]: {
    songId: number;
    songNumber?: number;
    songName: string;
    singerName: string;
    album: string;
    melonLink: string;
    isMr: boolean;
    isLive: boolean;
    lyricsVideoId?: string;
  };
  [homeStackNavigations.COMMENT]: {songNumber: number; songId: number};
  [homeStackNavigations.RECOMMENT]: {comment: Comment};
  [homeStackNavigations.REPORT]: {
    reportCommentId: number;
    reportSubjectMemberId: number;
  };
  [homeStackNavigations.TAG_DETAIL]: undefined;
  [homeStackNavigations.BLACKLIST]: undefined;
  [homeStackNavigations.RELEASE_NOTES]: undefined;
  // [homeStackNavigations.SEARCH]: undefined;
  [homeStackNavigations.AI_RECOMMENDATION]: undefined;
  [homeStackNavigations.NICKNAME_CHANGE]: {nickname: string};
  [homeStackNavigations.AI_LLM]: undefined;
  [homeStackNavigations.SIMILAR_SONGS]: {seeds?: Song[]} | undefined;
  [homeStackNavigations.AI_LLM_INFO]: undefined;
  [homeStackNavigations.AI_LLM_RESULT]: {
    resultSong: Song[];
    character: string;
    resultMessage?: string;
    query?: string;
    logId?: number;
  };
  [homeStackNavigations.NEW_SONG]: undefined;
};

type KeepStackParamList = {
  [keepStackNavigations.KEEP]: {hideEdit?: boolean} | undefined;
  [keepStackNavigations.KEEP_EDIT]: undefined;
  [keepStackNavigations.KEEP_SONG_DETAIL]: {
    songId: number;
    songNumber?: number;
    songName: string;
    singerName: string;
    album: string;
    melonLink: string;
    isMr: boolean;
    isLive: boolean;
    lyricsVideoId?: string;
  };
  [keepStackNavigations.KEEP_COMMENT]: {songNumber: number; songId: number};
  [keepStackNavigations.KEEP_RECOMMENT]: {comment: Comment};
  [keepStackNavigations.KEEP_REPORT]: {
    reportCommentId: number;
    reportSubjectMemberId: number;
  };
  [keepStackNavigations.KEEP_AI_RECOMMENDATION]: undefined;
  [keepStackNavigations.KEEP_SONG_ADDITION]: undefined;
  [keepStackNavigations.KEEP_UNKNOWN]: undefined;
  [keepStackNavigations.KEEP_SUNG_ADDITION]: undefined;
  [keepStackNavigations.KEEP_PUBLIC_LIST]: {keepListId: number};
};

type SearchStackParamList = {
  [searchStackNavigations.SEARCH]: undefined;
  [searchStackNavigations.SEARCH_SONG_DETAIL]: {
    songId: number;
    songNumber?: number;
    songName: string;
    singerName: string;
    album: string;
    melonLink: string;
    isMr: boolean;
    isLive: boolean;
    lyricsVideoId?: string;
  };
  [searchStackNavigations.SEARCH_COMMENT]: {songNumber: number; songId: number};
  [searchStackNavigations.SEARCH_RECOMMENT]: {comment: Comment};
  [searchStackNavigations.SEARCH_REPORT]: {
    reportCommentId: number;
    reportSubjectMemberId: number;
  };
  [searchStackNavigations.SEARCH_FOCUSED]: {keyword: string};
  [searchStackNavigations.SEARCH_AI_LLM]: undefined;
  [searchStackNavigations.SEARCH_SIMILAR_SONGS]: {seeds?: Song[]} | undefined;
  [searchStackNavigations.SEARCH_AI_LLM_INFO]: undefined;
  [searchStackNavigations.SEARCH_AI_LLM_RESULT]: {
    resultSong: Song[];
    character: string;
    resultMessage?: string;
    query?: string;
    logId?: number;
  };
  [searchStackNavigations.SEARCH_RCD_DETAIL]: {tag: string};
};

type PlaygroundStackParamList = {
  [playgroundStackNavigations.PLAYGROUND]: undefined;
  [playgroundStackNavigations.PLAYGROUND_QUIZ]: undefined;
  [playgroundStackNavigations.PLAYGROUND_QUIZ_RESULT]:
    | {marks?: boolean[]}
    | undefined;
  [playgroundStackNavigations.PLAYGROUND_WORLDCUP_THEMES]: undefined;
  [playgroundStackNavigations.PLAYGROUND_SONG_PICK]:
    | {genre?: PickGenre}
    | undefined;
  [playgroundStackNavigations.PLAYGROUND_MY_CARD]: undefined;
  [playgroundStackNavigations.PLAYGROUND_MBTI]: undefined;
  [playgroundStackNavigations.PLAYGROUND_MBTI_RESULT]: undefined;
  [playgroundStackNavigations.PLAYGROUND_PLAYLIST]: {playlistId: number};
  [playgroundStackNavigations.PLAYGROUND_MEMBERS]: undefined;
  [playgroundStackNavigations.PLAYGROUND_ROULETTE]: {mode: RouletteMode};
  [playgroundStackNavigations.PLAYGROUND_LADDER]: undefined;
  [playgroundStackNavigations.PLAYGROUND_DUET]: undefined;
  [playgroundStackNavigations.PLAYGROUND_COMMUNITY]: undefined;
  [playgroundStackNavigations.PLAYGROUND_ROOM_START]: undefined;
  [playgroundStackNavigations.PLAYGROUND_ROOM]: {
    code: string;
    hostKey?: string; // 내가 연 방
  };
  [playgroundStackNavigations.PLAYGROUND_WORLDCUP]: {theme: string};
  [playgroundStackNavigations.PLAYGROUND_WORLDCUP_RESULT]: {
    result: WorldcupFinish;
    theme: string;
    name: string;
  };
  [playgroundStackNavigations.PLAYGROUND_POST_DETAIL]: {
    postId: number;
    title: string;
    content: string;
    createdAt: string;
    nickname: string;
    likes: number;
    commentCount: number;
  };
  [playgroundStackNavigations.PLAYGROUND_POST_WRITE]: undefined;
  [playgroundStackNavigations.PLAYGROUND_POST_REPORT]: {
    reportPostId: number;
    reportSubjectMemberId: number;
  };
  [playgroundStackNavigations.PLAYGROUND_COMMENT_REPORT]: {
    reportCommentId: number;
    reportCommentSubjectMemberId: number;
  };
  [playgroundStackNavigations.PLAYGROUND_POST_SONG_ADDITION]: undefined;
};

export type {
  AuthStackParamList,
  MainTabParamList,
  AppStackParamList,
  HomeStackParamList,
  KeepStackParamList,
  PlaygroundStackParamList,
  SearchStackParamList,
  KonoStackParamList,
};

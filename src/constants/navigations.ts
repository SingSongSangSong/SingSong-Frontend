const playlistNavigations = {
  PLAYLIST: 'Playlist',
  SONGLIST: 'Songlist',
} as const;

const authNavigations = {
  AUTH_HOME: 'AuthHome',
  LOGIN: 'Login',
} as const;

const mainTabNavigations = {
  HOME: '홈',
  PLAYGROUND: '놀이터',
  KEEP: '보관함',
  SEARCH: '검색',
  KONO: '코노지도',
} as const;

const konoStackNavigations = {
  KONO_MAP: '_KonoMap',
} as const;

const appStackNavigations = {
  MAIN: 'Main',
  SPLASH: 'Splash',
  LOGIN: 'Login',
  EMAIL_LOGIN: 'EmailLogin',
  TERMS: 'Terms',
  ONBOARDING: 'Onboarding',
} as const;

const homeStackNavigations = {
  RCD_HOME: '_Home',
  RCD_DETAIL: '_RcdDetail',
  SETTING: '_Setting',
  RELEASE_NOTES: '_ReleaseNotes',
  SONG_DETAIL: '_SongDetail',
  COMMENT: '_Comment',
  RECOMMENT: '_Recomment',
  REPORT: '_Report',
  TAG_DETAIL: '_TagDetail',
  BLACKLIST: '_Blacklist',
  // SEARCH: '_Search',
  AI_RECOMMENDATION: '_AiRecommendation',
  NICKNAME_CHANGE: '_NicknameChange',
  AI_LLM: '_AiLlm',
  SIMILAR_SONGS: '_SimilarSongs',
  AI_LLM_RESULT: '_AiLlmResult',
  AI_LLM_INFO: '_AiLlmInfo',
  NEW_SONG: '_NewSong',
} as const;

const keepStackNavigations = {
  KEEP: '_Keep',
  KEEP_EDIT: '_KeepEdit',
  KEEP_SONG_DETAIL: '_KeepSongDetail',
  KEEP_COMMENT: '_KeepComment',
  KEEP_RECOMMENT: '_KeepRecomment',
  KEEP_REPORT: '_KeepReport',
  KEEP_AI_RECOMMENDATION: '_KeepAiRecommendation',
  KEEP_SONG_ADDITION: '_KeepSongAddition',
  KEEP_UNKNOWN: '_KeepUnknown',
  KEEP_SUNG_ADDITION: '_KeepSungAddition',
  KEEP_PUBLIC_LIST: '_KeepPublicList',
} as const;

const playgroundStackNavigations = {
  PLAYGROUND: '_Playground',
  PLAYGROUND_POST_WRITE: '_PlaygroundPostWrite',
  PLAYGROUND_POST_DETAIL: '_PlaygroundPostDetailed',
  PLAYGROUND_POST_REPORT: '_PlaygroundPostReport',
  PLAYGROUND_COMMENT_REPORT: '_PlaygroundCommentReport',
  PLAYGROUND_POST_SONG_ADDITION: '_PlaygroundPostSongAddition',
  PLAYGROUND_QUIZ: '_PlaygroundQuiz',
  PLAYGROUND_QUIZ_RESULT: '_PlaygroundQuizResult',
  PLAYGROUND_WORLDCUP_THEMES: '_PlaygroundWorldcupThemes',
  PLAYGROUND_WORLDCUP: '_PlaygroundWorldcup',
  PLAYGROUND_WORLDCUP_RESULT: '_PlaygroundWorldcupResult',
  PLAYGROUND_SONG_PICK: '_PlaygroundSongPick',
  PLAYGROUND_MY_CARD: '_PlaygroundMyCard',
  PLAYGROUND_MBTI: '_PlaygroundMbti',
  PLAYGROUND_MBTI_RESULT: '_PlaygroundMbtiResult',
  PLAYGROUND_PLAYLIST: '_PlaygroundPlaylist',
  PLAYGROUND_MEMBERS: '_PlaygroundMembers',
  PLAYGROUND_ROULETTE: '_PlaygroundRoulette',
  PLAYGROUND_LADDER: '_PlaygroundLadder',
  PLAYGROUND_DUET: '_PlaygroundDuet',
  PLAYGROUND_COMMUNITY: '_PlaygroundCommunity',
  PLAYGROUND_ROOM_START: '_PlaygroundRoomStart',
  PLAYGROUND_ROOM: '_PlaygroundRoom',
} as const;

const searchStackNavigations = {
  SEARCH: '_Search',
  SEARCH_SONG_DETAIL: '_SearchSongDetail',
  SEARCH_COMMENT: '_SearchComment',
  SEARCH_RECOMMENT: '_SearchRecomment',
  SEARCH_REPORT: '_SearchReport',
  SEARCH_FOCUSED: '_SearchFocused',
  SEARCH_AI_LLM: '_SearchAiLlm',
  SEARCH_SIMILAR_SONGS: '_SearchSimilarSongs',
  SEARCH_AI_LLM_RESULT: '_SearchAiLlmResult',
  SEARCH_AI_LLM_INFO: '_SearchAiLlmInfo',
  SEARCH_RCD_DETAIL: '_SearchRcdDetail',
} as const;

const deepLinkNavigations = {
  HOME: 'home',
  PLAYGROUND: 'playground',
  SONG: 'song',
  POST: 'post',
  KEEP: 'keep',
} as const;

export {
  authNavigations,
  playlistNavigations,
  mainTabNavigations,
  appStackNavigations,
  homeStackNavigations,
  keepStackNavigations,
  playgroundStackNavigations,
  searchStackNavigations,
  konoStackNavigations,
  deepLinkNavigations,
};

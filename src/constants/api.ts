export const API_MEMBER = Object.freeze({
  MEMBER: '/v1/member',
  NICKNAME: 'v1/member/nickname',
  LOGIN: '/v2/member/login',
  LOGIN_EXTRA: '/v2/member/login/extra',
  LOGOUT: 'v1/member/logout',
  REISSUE: 'v1/member/reissue',
  WITHDRAW: 'v1/member/withdraw',
  BLACKLIST: 'v1/blacklist',
  PREFERENCE: '/v1/member/preference',
  MARKETING_CONSENT: 'v1/member/marketing-consent',
  LOCATION_CONSENT: 'v1/member/location-consent',
  LANG: 'v1/member/lang',
});

export const API_COMMENT = Object.freeze({
  COMMENT: '/v1/comment',
  COMMENT_COMMENT: (commentId: number) => `/v1/comment/${commentId}`,
  SONG_COMMENT: (songId: number) => `/v1/comment/${songId}`,
  COMMENT_LIKE: (commentId: number) => `/v1/comment/${commentId}/like`,
  COMMENT_REPORT: 'v1/comment/report',
});

export const API_KEEP = Object.freeze({
  KEEP_V1: '/v1/keep',
  KEEP_V2: '/v2/keep',
  KEEP_RECENT: 'v1/recent/keep',
});

export const API_KEEP_LIST = Object.freeze({
  LISTS: 'v1/keep-lists',
  SLOTS: 'v1/keep-lists/slots',
  PUBLIC: 'v1/keep-lists/public',
  PUBLIC_SONGS: (id: number) => `v1/keep-lists/public/${id}/songs`,
  PUBLIC_REPORT: (id: number) => `v1/keep-lists/public/${id}/report`,
  LIKE: (id: number) => `v1/keep/${id}/like`,
  LIST: (id: number) => `v1/keep-lists/${id}`,
  SONGS: (id: number) => `v1/keep-lists/${id}/songs`,
  RECOMMEND: (id: number) => `v1/keep-lists/${id}/recommend`,
  SONG_KEEP_LISTS: (songId: number) => `v1/songs/${songId}/keep-lists`,
});

export const API_EXPLORE = Object.freeze({
  EXPLORE: 'v1/explore',
  SING: (songId: number) => `v1/songs/${songId}/sing`,
  UNKNOWN: (songId: number) => `v1/songs/${songId}/unknown`,
  UNKNOWN_LIST: 'v1/songs/unknown',
  SUNG: 'v1/songs/sung',
  SUNG_ONE: (sungId: number) => `v1/songs/sung/${sungId}`,
  MY_KEY: (songId: number) => `v1/songs/${songId}/my-key`,
  PICK: 'v1/pick',
  ME_CARD: 'v1/me/card',
});

export const API_SONG = Object.freeze({
  SONG_NEW: 'v1/songs/new',
  SONG_NAMES: 'v1/songs/names',
  SONG_REVIEW: (songNumber: string) => `v1/songs/${songNumber}/reviews`,
  SONG_CHART: 'v2/chart',
  SONG_REVIEW_OPTIONS: 'v1/song-review-options',
  SONG_DETAIL: (songNumber: string) => `v1/songs/${songNumber}`,
  SONG_RELATED: (songNumber: string) => `v1/songs/${songNumber}/related`,
  SONG_RECOMMEND_HOME: 'v1/recommend/home',
  SONG_RECOMMEND_REFRESH: 'v2/recommend/refresh',
  SONG_TAG: 'v4/tags',
  SING_NOW: 'v1/recommend/sing-now',
  SIMILAR: 'v1/recommend/similar',
  POPULAR_SUNG: 'v1/recommend/popular-sung',
  STARTER: 'v1/songs/starter',
});

export const API_POST = Object.freeze({
  POST_COMMENT_DELETE: (postCommentId: number) =>
    `/v1/posts/comments/${postCommentId}`,
  POST_POST: (postId: number) => `/v1/posts/${postId}`,
  POST: '/v1/posts',
  POST_COMMENTS: (postId: number) => `/v1/posts/${postId}/comments`,
  POST_COMMENTS_RECOMMENTS: (postCommentId: number) =>
    `/v1/posts/comments/${postCommentId}/recomments`,
  POST_COMMENT: '/v1/posts/comments',
  POST_COMMENT_LIKE: (postCommentId: number) =>
    `/v1/posts/comments/${postCommentId}/like`,
  POST_COMMENT_REPORT: '/v1/posts/comments/report',
  POST_LIKE: (postId: number) => `/v1/posts/${postId}/likes`,
  POST_REPORT: (postId: number) => `/v1/posts/${postId}/reports`,
});

export const API_SEARCH = Object.freeze({
  SEARCH_KEYWORD: (searchKeyword: string) =>
    `v2/search/${encodeURIComponent(searchKeyword)}`,
  SEARCH_ARTIST: 'v2/search/artist-name',
  SEARCH_SONG_NAME: 'v2/search/song-name',
  SEARCH_SONG_NUMBER: 'v2/search/song-number',
  SEARCH_RECENT: 'v1/recent/search',
});

export const API_GAME = Object.freeze({
  QUIZ_TODAY: 'v1/quiz/today',
  QUIZ_OPEN: (no: number) => `v1/quiz/today/questions/${no}/open`,
  QUIZ_ANSWER: (no: number) => `v1/quiz/today/questions/${no}/answer`,
  QUIZ_RANKING: 'v1/quiz/today/ranking',
  WORLDCUP_THEMES: 'v1/worldcup/themes',
  WORLDCUP_START: (theme: string) =>
    `v1/worldcup/${encodeURIComponent(theme)}/start`,
  WORLDCUP_FINISH: (playId: number) => `v1/worldcup/plays/${playId}/finish`,
  WEEKLY_PLAYLISTS: 'v1/playlists/weekly',
  WEEKLY_PLAYLIST: (id: number) => `v1/playlists/weekly/${id}`,
});

export const API_KONO = Object.freeze({
  LIST: 'v1/konos',
  DETAIL: (id: number) => `v1/konos/${id}`,
  RATING: (id: number) => `v1/konos/${id}/rating`,
  SONGS: 'v1/konos/songs',
  SONG_PICK: 'v1/konos/songs/pick',
});

export const API_ROOM = Object.freeze({
  ROOMS: 'v1/rooms',
  MINE: 'v1/rooms/mine',
});

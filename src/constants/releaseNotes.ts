import type {Lang} from '../i18n';

// 설정 > 앱 버전 정보에서 보인다. 버전을 올릴 때 스토어 출시 글을 맨 위에 넣는다.
export const RELEASE_NOTES: {
  version: string;
  notes: Record<Lang, string[]>;
}[] = [
  {
    version: '1.8.6',
    notes: {
      ko: [
        '코노 지도: 코노에서 부른 노래를 지도에 띄우고, 다른 사람이 부른 노래도 담아 보세요',
        '지금 부를 노래 맨 앞에 최근 본 곡이 나와서 바로 이어 볼 수 있어요',
        'AI 물어봐: 추천이 어땠는지 알려 줄 수 있고, 질문 예시도 새로 썼어요',
        '노래 알림을 신곡, 또래 차트, 주말 노래로 나눠서 켜고 끌 수 있어요',
        '설정의 앱 버전 정보에서 업데이트 소식을 볼 수 있어요',
      ],
      en: [
        'Pick K-pop, Pop, Japanese or Chinese songs and find ones you know right away',
        'Tap a karaoke number to see it large, with what to press on the remote',
        'Karaoke map: share the songs you sang and save the songs others sang',
        'Songs you recently viewed now come first on the home screen',
        'Choose which song reminders you want',
      ],
      vi: [
        'Chọn K-pop, nhạc Pop, nhạc Nhật hoặc nhạc Hoa và tìm ngay bài bạn biết',
        'Chạm vào mã karaoke để xem số lớn và biết cần bấm gì trên điều khiển',
        'Bản đồ karaoke: chia sẻ bài bạn đã hát và lưu bài người khác đã hát',
        'Bài vừa xem nay hiện đầu tiên ở màn hình chính',
        'Chọn loại nhắc nhở bài hát bạn muốn nhận',
      ],
      th: [
        'เลือกเพลง K-pop เพลงสากล เพลงญี่ปุ่น หรือเพลงจีน แล้วหาเพลงที่รู้จักได้ทันที',
        'แตะหมายเลขคาราโอเกะเพื่อดูตัวเลขขนาดใหญ่ พร้อมวิธีกดบนรีโมต',
        'แผนที่คาราโอเกะ: แชร์เพลงที่คุณร้อง และบันทึกเพลงที่คนอื่นร้อง',
        'เพลงที่เพิ่งดูจะแสดงเป็นอันดับแรกในหน้าแรก',
        'เลือกได้ว่าจะรับแจ้งเตือนเพลงแบบไหน',
      ],
      id: [
        'Pilih lagu K-pop, Pop, Jepang, atau Mandarin dan langsung temukan lagu yang kamu tahu',
        'Ketuk nomor karaoke untuk melihatnya lebih besar beserta tombol remote yang harus ditekan',
        'Peta karaoke: bagikan lagu yang kamu nyanyikan dan simpan lagu dari orang lain',
        'Lagu yang baru dilihat kini tampil paling depan di beranda',
        'Pilih pengingat lagu yang ingin kamu terima',
      ],
      zh: [
        '选择 K-pop、欧美、日语或中文歌，马上找到你会唱的歌',
        '点一下歌曲编号即可放大显示，并告诉你遥控器该按什么',
        'KTV 地图：分享你唱过的歌，也能收藏别人唱过的歌',
        '最近看过的歌会排在首页最前面',
        '可以分别选择要接收的歌曲提醒',
      ],
      'zh-TW': [
        '選擇 K-pop、西洋、日語或中文歌，馬上找到你會唱的歌',
        '點一下歌曲編號即可放大顯示，並告訴你遙控器該按什麼',
        'KTV 地圖：分享你唱過的歌，也能收藏別人唱過的歌',
        '最近看過的歌會排在首頁最前面',
        '可以分別選擇要接收的歌曲提醒',
      ],
      ja: [
        'K-POP、洋楽、日本の曲、中国語の曲から選んで、知っている曲をすぐに探せます',
        '曲番号をタップすると大きく表示され、リモコンで何を押すかもわかります',
        'カラオケ地図：歌った曲を地図に表示したり、ほかの人が歌った曲を保存したりできます',
        '最近見た曲がホームの先頭に表示されます',
        '受け取りたい曲のお知らせを種類ごとに選べます',
      ],
    },
  },
  {
    version: '1.8.5',
    notes: {
      ko: [
        '부른 노래: 오늘 부른 곡을 날짜별로 적고, 곡마다 내 키도 남겨 두세요',
        '코노 방: 우리 방에서 부른 기록을 카드 한 장으로 공유해요',
        '비슷한 노래가 더 다양하게, 끝까지 이어져요',
        '앱이 더 빨리 열려요',
        '영어, 중국어, 일본어, 베트남어, 태국어, 인도네시아어로도 쓸 수 있어요',
        '보관함 추천 곡이 좁게 보이던 문제와 작은 화면에서 잘리던 화면을 고쳤어요',
      ],
      en: [
        'SingSong now speaks English, Chinese, Japanese, Vietnamese, Thai and Indonesian. Search Korean songs by their English title or by how they sound, and find the karaoke number.',
      ],
      vi: [
        'SingSong nay có tiếng Anh, tiếng Trung, tiếng Nhật, tiếng Việt, tiếng Thái và tiếng Indonesia. Tìm bài hát Hàn Quốc bằng tên tiếng Anh hoặc theo cách đọc, rồi lấy mã karaoke.',
      ],
      th: [
        'SingSong ใช้ได้แล้วในภาษาอังกฤษ จีน ญี่ปุ่น เวียดนาม ไทย และอินโดนีเซีย ค้นหาเพลงเกาหลีด้วยชื่อภาษาอังกฤษหรือตามเสียงอ่าน แล้วดูหมายเลขคาราโอเกะได้เลย',
      ],
      id: [
        'SingSong kini tersedia dalam bahasa Inggris, Mandarin, Jepang, Vietnam, Thai, dan Indonesia. Cari lagu Korea lewat judul Inggris atau cara bacanya, lalu dapatkan nomor karaokenya.',
      ],
      zh: [
        'SingSong 现在支持英文、中文、日文、越南文、泰文和印尼文。用英文歌名或发音搜索韩国歌曲，就能找到 KTV 歌曲编号。',
      ],
      'zh-TW': [
        'SingSong 現在支援英文、中文、日文、越南文、泰文和印尼文。用英文歌名或發音搜尋韓國歌曲，就能找到 KTV 歌曲編號。',
      ],
      ja: [
        'SingSongが英語、中国語、日本語、ベトナム語、タイ語、インドネシア語に対応しました。K-POPは英語の曲名や読み方、J-POPは日本語の曲名で検索して、カラオケの曲番号を見つけられます。',
      ],
    },
  },
];

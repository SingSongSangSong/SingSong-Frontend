# 외국어 스토어 글 (영어·중국어·일본어·베트남어·태국어·인도네시아어)

2026-12-26 초안. **외국어 앱(#117·#119, 중국어 #123, 일본어)이 들어간 버전을 낼 때 같이 올린다.** 먼저 올리면 설명과 앱이 다르다.
번역은 Claude가 했고 원어민은 보지 않았다.

## 어디에 넣나

| 언어 | App Store Connect | Play Console |
|---|---|---|
| 영어 | English (U.S.)와 English (U.K.) **둘 다** 같은 글 | English (United States) |
| 중국어 간체 | Chinese (Simplified) | Chinese (Simplified) |
| 중국어 번체 | Chinese (Traditional) | Chinese (Traditional)과 Chinese (Hong Kong) **둘 다** 같은 글 |
| 일본어 | Japanese | Japanese |
| 베트남어 | Vietnamese | Vietnamese |
| 태국어 | Thai | Thai |
| 인도네시아어 | Indonesian | Indonesian |

- 애플은 베트남·태국·인도네시아·필리핀·말레이시아·싱가포르의 기본 언어를 English (U.K.)로 둔다. 영국 영어 칸이 비면 이 나라에서 한국어 글이 보일 수 있다.
- 글자 수: 이름·부제 30자, 프로모션 170자, 설명 4,000자, 키워드 **100바이트**(베트남어·태국어·중국어·일본어는 한 글자가 2~3바이트). 키워드 하나는 두 글자보다 길어야 해서 중국어도 세 글자 이상으로 적었다. Play는 이름 30자, 짧은 설명 80자, 설명 4,000자.
- 키워드에는 `TJ` 같은 회사 이름을 넣지 않는다. 설명에는 번호가 어느 기계 것인지 알려야 해서 한 번 적는다.
- Play 설명은 아래 "설명"을 그대로 쓴다.
- 처리방침 주소는 언어마다 넣을 수 있으면 영어 처리방침(`docs/legal/privacy-en.md`)을 게시한 주소를 넣는다.

## 올리기 전에 볼 것
- [x] 여섯 언어로 AI에게 실제로 물어보기 (2026-12-26 운영에서 확인). 인도네시아어·중국어 간체는 "걸그룹"이라고 물으면 남자 가수가 섞여 "여자 가수"로 바꿔 찍었다.
- [x] 언어별 스크린샷 (2026-12-26): `docs/store/screenshots/<언어>/`의 5장을 번호 순서대로 올린다. 앱스토어 6.9형은 이 폴더(1320×2868), Play는 9:16만 받아서 `play/` 폴더(1080×1920)를 쓴다. 영어는 앱스토어의 두 영어 칸에, 번체는 Play의 대만·홍콩 두 칸에 같은 그림을 쓴다. Play 7칸은 2026-12-26 임시저장(검토 전), 앱스토어는 1.8.4 심사 중이라 언어 칸이 잠겨 다음 버전 때 넣는다. Play의 대표 그래픽·태블릿·데스크톱 그림은 아직 한국어다.
- [ ] 출시할 화면이 스크린샷과 달라졌으면 그 장만 다시 찍기 (홈·AI 결과·검색·장르·지도, 2026-12-26 main 기준)
- [ ] 일본어로 AI에게 실제로 물어보기 (서버 배포 뒤)
- [ ] 일본어 스크린샷 5장. 문구는 아래 日本語 칸에 있다.
- [ ] "새로운 기능"에 그 버전에 들어간 다른 기능 더하기

---

## English

### Name
```
SingSong: Korean Karaoke Songs
```

### Subtitle
```
K-pop song numbers in English
```

### Play short description
```
Find Korean karaoke song numbers in English, then key them in and sing.
```

### Promotional text
```
Singing in Korea? Search K-pop in English, get the karaoke number, key it in and press Start. No account needed to look around.
```

### Keywords
```
noraebang,coin,idol,ballad,seoul,travel,duet,remote,chart,playlist,romanized,hangul,trip,booth
```

### Description
```
Going to a coin karaoke (noraebang) in Korea? The machine wants a song number, and the songbook is in Korean. SingSong finds the number for you.

■ Search in English
Type "Spring Day", "bomnal" or the Korean title. You get the number to key into the remote. The Korean title stays on screen, so you can check it against the machine. There are more than 70,000 songs, and the ones without an official English title are shown as they sound.

■ First time at a Korean karaoke?
A short guide shows you how to pay, enter a number, line up the next song and stop one.

■ Ask the AI
Say what you feel like singing, such as "songs for a rainy night" or "something easy for a low voice". The AI picks songs and tells you why.

■ Popular songs, new songs and genres
See what people are singing now, or browse ballads, hip-hop, idol songs and more.

■ Your lists
Save the songs you want to sing and open the numbers when you are in the booth. You can also keep a record of what you sang and the key that suits you.

■ Karaoke map
Find coin karaoke places near you in Korea. See the price and how other people rated the microphones, sound and cleanliness.

■ Sing with friends
Open a karaoke room and let friends join by scanning a QR code. They don't need the app. Everyone adds songs to one shared queue. There are also party games to decide who sings next.

■ Good to know
- Song numbers are for TJ karaoke machines. Other machines use different numbers.
- You can look around without an account. Writing comments needs one.
- Comments and reviews written by other people are mostly in Korean.
- The app is free and shows ads.

SingSong is an independent service and is not affiliated with any karaoke machine maker.
```

### What's new
```
SingSong now speaks English, Chinese, Japanese, Vietnamese, Thai and Indonesian. Search Korean songs by their English title or by how they sound, and find the karaoke number.
```

### Screenshot captions
1. What should I sing in Korea?
2. Just ask. The AI picks for you
3. Search in English, get the number
4. Pick a genre for your mood
5. Karaoke places near you

---

## 简体中文

### Name
```
SingSong：韩国 KTV 点歌编号
```

### Subtitle
```
用英文歌名查 K-pop 歌曲编号
```

### Play short description
```
用英文歌名查找韩国 KTV 的歌曲编号，用遥控器输入就能唱。
```

### Promotional text
```
去韩国唱 KTV？用英文搜索 K-pop，找到歌曲编号，输入后按 Start 就能唱。不登录也可以先看看。
```

### Keywords
```
noraebang,coin,idol,seoul,韩国旅游,点歌机,练歌房,韩语歌,首尔旅游,卡拉OK
```

### Description
```
要去韩国的投币式 KTV（coin noraebang）唱歌？点歌机要输入歌曲编号，而歌单全是韩文。SingSong 帮你找到编号。

■ 用英文搜索
输入“Spring Day”“bomnal”或韩文歌名，就能看到用遥控器输入的编号。韩文歌名也会一起显示，方便和点歌机屏幕核对。共有 7 万多首歌，没有官方英文名的歌会按韩语发音用字母显示。

■ 第一次去韩国 KTV？
简短的说明会告诉你怎么付款、输入编号、预约下一首和停止歌曲。

■ 问问 AI
说出你想唱什么，比如“适合雨夜的歌”或“适合低音的简单的歌”。AI 会帮你选歌，并告诉你理由。

■ 热门歌曲、新歌和曲风
看看大家现在在唱什么，或按抒情、嘻哈、偶像歌曲等曲风找歌。

■ 你的歌单
收藏想唱的歌，进了包间马上就能看到编号。还可以记录唱过的歌和适合自己的音调。

■ KTV 地图
查找你在韩国时附近的投币式 KTV，查看价格，以及其他人对麦克风、音响和干净程度的评分。

■ 和朋友一起唱
打开 KTV 房间，朋友扫二维码就能进来，不用安装应用。大家把想唱的歌加到同一个预约列表里，还有派对游戏决定下一个谁唱。

■ 使用前请了解
- 歌曲编号适用于 TJ 点歌机。其他品牌的点歌机编号不同。
- 韩国歌手和歌曲不能用中文译名搜索，请用英文名、韩文名或发音搜索。
- 不登录也可以浏览，写评论需要登录。
- 其他人写的评论大多是韩文。
- 应用免费，含广告。

SingSong 是独立的服务，与任何点歌机厂商均无关联。
```

### What's new
```
SingSong 现在支持英文、中文、日文、越南文、泰文和印尼文。用英文歌名或发音搜索韩国歌曲，就能找到 KTV 歌曲编号。
```

### Screenshot captions
1. 在韩国唱什么歌好？
2. 问一问，AI 帮你选歌
3. 用英文搜索，马上看到编号
4. 按心情选曲风
5. 你附近的 KTV

---

## 繁體中文

### Name
```
SingSong：韓國 KTV 點歌編號
```

### Subtitle
```
用英文歌名查 K-pop 歌曲編號
```

### Play short description
```
用英文歌名查詢韓國 KTV 的歌曲編號，用遙控器輸入就能唱。
```

### Promotional text
```
去韓國唱 KTV？用英文搜尋 K-pop，找到歌曲編號，輸入後按 Start 就能唱。不登入也可以先看看。
```

### Keywords
```
noraebang,coin,idol,seoul,韓國旅遊,點歌機,自由行,韓文歌,首爾旅遊,卡拉OK
```

### Description
```
要去韓國的投幣式 KTV（coin noraebang）唱歌？點歌機要輸入歌曲編號，而歌單全是韓文。SingSong 幫你找到編號。

■ 用英文搜尋
輸入「Spring Day」、「bomnal」或韓文歌名，就能看到用遙控器輸入的編號。韓文歌名也會一起顯示，方便和點歌機螢幕核對。共有 7 萬多首歌，沒有官方英文名的歌會依韓語發音用字母顯示。

■ 第一次去韓國 KTV？
簡短的說明會告訴你怎麼付款、輸入編號、預約下一首和停止歌曲。

■ 問問 AI
說出你想唱什麼，例如「適合雨夜的歌」或「適合低音的簡單的歌」。AI 會幫你選歌，並告訴你理由。

■ 熱門歌曲、新歌和曲風
看看大家現在在唱什麼，或依抒情、嘻哈、偶像歌曲等曲風找歌。

■ 你的歌單
收藏想唱的歌，進了包廂馬上就能看到編號。還可以記錄唱過的歌和適合自己的音調。

■ KTV 地圖
查詢你在韓國時附近的投幣式 KTV，查看價格，以及其他人對麥克風、音響和乾淨程度的評分。

■ 和朋友一起唱
打開 KTV 房間，朋友掃 QR 碼就能進來，不用安裝 App。大家把想唱的歌加到同一個預約清單裡，還有派對遊戲決定下一個誰唱。

■ 使用前請了解
- 歌曲編號適用於 TJ 點歌機。其他品牌的點歌機編號不同。
- 韓國歌手和歌曲不能用中文譯名搜尋，請用英文名、韓文名或發音搜尋。
- 不登入也可以瀏覽，寫留言需要登入。
- 其他人寫的留言大多是韓文。
- App 免費，含廣告。

SingSong 是獨立的服務，與任何點歌機廠商均無關聯。
```

### What's new
```
SingSong 現在支援英文、中文、日文、越南文、泰文和印尼文。用英文歌名或發音搜尋韓國歌曲，就能找到 KTV 歌曲編號。
```

### Screenshot captions
1. 在韓國唱什麼歌好？
2. 問一問，AI 幫你選歌
3. 用英文搜尋，馬上看到編號
4. 依心情選曲風
5. 你附近的 KTV

---

## Tiếng Việt

### Name
```
SingSong: Karaoke Hàn Quốc
```

### Subtitle
```
Tìm mã bài hát K-pop dễ dàng
```

### Play short description
```
Tìm mã bài hát karaoke Hàn Quốc, nhập số trên điều khiển và hát ngay.
```

### Promotional text
```
Đi hát ở Hàn Quốc? Tìm bài K-pop bằng tên tiếng Anh, lấy mã bài hát, nhập số rồi nhấn Start. Xem thử không cần tài khoản.
```

### Keywords
```
noraebang,coin,idol,ballad,seoul,nhạc hàn,du lịch,ca hát,song ca,playlist,bxh,hangul
```

### Description
```
Bạn sắp đi karaoke xu (coin noraebang) ở Hàn Quốc? Máy cần mã bài hát, còn danh sách bài thì toàn tiếng Hàn. SingSong tìm mã đó giúp bạn.

■ Tìm bằng tên tiếng Anh
Gõ "Spring Day", "bomnal" hoặc tên tiếng Hàn. Bạn sẽ có mã để nhập trên điều khiển. Tên tiếng Hàn vẫn hiện trên màn hình để bạn so với máy. Có hơn 70.000 bài. Bài nào không có tên tiếng Anh chính thức thì hiện theo cách đọc.

■ Lần đầu đi karaoke ở Hàn?
Hướng dẫn ngắn chỉ bạn cách trả tiền, nhập mã, đặt trước bài tiếp theo và dừng bài hát.

■ Hỏi AI
Hãy nói bạn muốn hát gì, ví dụ "bài hát cho đêm mưa" hoặc "bài dễ hát cho giọng trầm". AI chọn bài và cho biết lý do.

■ Bài thịnh hành, bài mới và thể loại
Xem mọi người đang hát gì, hoặc chọn ballad, hip-hop, nhạc idol và nhiều thể loại khác.

■ Danh sách của bạn
Lưu những bài muốn hát và mở mã bài ngay trong phòng. Bạn cũng có thể ghi lại bài đã hát và tông hợp với mình.

■ Bản đồ karaoke
Tìm quán karaoke xu gần bạn ở Hàn Quốc. Xem giá và đánh giá của người khác về micro, âm thanh và độ sạch sẽ.

■ Hát cùng bạn bè
Mở phòng karaoke và để bạn bè vào bằng cách quét mã QR, không cần cài ứng dụng. Mọi người cùng thêm bài vào một hàng chờ chung. Có cả trò chơi để chọn ai hát tiếp theo.

■ Cần biết
- Mã bài hát dùng cho máy karaoke TJ. Máy khác dùng mã khác.
- Bạn có thể xem thử mà không cần tài khoản. Viết bình luận thì cần tài khoản.
- Bình luận và đánh giá của người khác phần lớn bằng tiếng Hàn.
- Ứng dụng miễn phí và có quảng cáo.

SingSong là dịch vụ độc lập, không liên kết với hãng sản xuất máy karaoke nào.
```

### What's new
```
SingSong nay có tiếng Anh, tiếng Trung, tiếng Nhật, tiếng Việt, tiếng Thái và tiếng Indonesia. Tìm bài hát Hàn Quốc bằng tên tiếng Anh hoặc theo cách đọc, rồi lấy mã karaoke.
```

### Screenshot captions
1. Hát bài gì ở Hàn Quốc đây?
2. Cứ hỏi, AI chọn bài cho bạn
3. Tìm bằng tên tiếng Anh, có ngay mã
4. Chọn thể loại theo tâm trạng
5. Quán karaoke gần bạn

---

## ภาษาไทย

### Name
```
SingSong: คาราโอเกะเกาหลี
```

### Subtitle
```
หาหมายเลขเพลง K-pop ได้ง่ายๆ
```

### Play short description
```
ค้นหาหมายเลขเพลงคาราโอเกะเกาหลี กดเลขบนรีโมตแล้วร้องได้เลย
```

### Promotional text
```
ไปร้องเพลงที่เกาหลีใช่ไหม ค้นหาเพลง K-pop ด้วยชื่อภาษาอังกฤษ ดูหมายเลขเพลง กดเลขแล้วกด Start ลองดูได้โดยไม่ต้องมีบัญชี
```

### Keywords
```
noraebang,coin,idol,ballad,seoul,karaoke,ร้องเพลง,เที่ยว
```

### Description
```
จะไปคาราโอเกะหยอดเหรียญ (คอยน์โนแรบัง) ที่เกาหลีใช่ไหม เครื่องต้องใช้หมายเลขเพลง แต่รายชื่อเพลงเป็นภาษาเกาหลี SingSong ช่วยหาหมายเลขให้คุณ

■ ค้นหาด้วยภาษาอังกฤษ
พิมพ์ "Spring Day", "bomnal" หรือชื่อภาษาเกาหลี แล้วจะได้หมายเลขไปกดบนรีโมต ชื่อภาษาเกาหลียังแสดงอยู่ จึงเทียบกับหน้าจอเครื่องได้ มีมากกว่า 70,000 เพลง เพลงที่ไม่มีชื่อภาษาอังกฤษอย่างเป็นทางการจะแสดงตามเสียงอ่าน

■ ครั้งแรกกับคาราโอเกะเกาหลีใช่ไหม
มีคู่มือสั้นๆ บอกวิธีจ่ายเงิน กดหมายเลข จองเพลงถัดไป และหยุดเพลง

■ ถาม AI
บอกว่าอยากร้องเพลงแบบไหน เช่น "เพลงสำหรับคืนฝนตก" หรือ "เพลงร้องง่ายสำหรับเสียงต่ำ" AI จะเลือกเพลงให้พร้อมบอกเหตุผล

■ เพลงฮิต เพลงใหม่ และแนวเพลง
ดูว่าตอนนี้คนร้องเพลงอะไรกัน หรือเลือกตามแนว เช่น บัลลาด ฮิปฮอป เพลงไอดอล และอื่นๆ

■ ลิสต์ของคุณ
บันทึกเพลงที่อยากร้อง แล้วเปิดดูหมายเลขตอนอยู่ในห้อง และจดเพลงที่ร้องแล้วกับคีย์ที่เหมาะกับคุณได้ด้วย

■ แผนที่คาราโอเกะ
หาร้านคาราโอเกะหยอดเหรียญใกล้คุณในเกาหลี ดูราคาและคะแนนที่คนอื่นให้เรื่องไมค์ เสียง และความสะอาด

■ ร้องกับเพื่อน
เปิดห้องคาราโอเกะแล้วให้เพื่อนสแกน QR เข้ามา เพื่อนไม่ต้องติดตั้งแอป ทุกคนเพิ่มเพลงลงคิวเดียวกันได้ และมีเกมปาร์ตี้ไว้เลือกว่าใครจะร้องคนต่อไป

■ ควรรู้
- หมายเลขเพลงใช้กับเครื่องคาราโอเกะ TJ เครื่องยี่ห้ออื่นใช้หมายเลขต่างกัน
- ลองดูได้โดยไม่ต้องมีบัญชี แต่การเขียนความคิดเห็นต้องมีบัญชี
- ความคิดเห็นและรีวิวของคนอื่นส่วนใหญ่เป็นภาษาเกาหลี
- แอปนี้ใช้ฟรีและมีโฆษณา

SingSong เป็นบริการอิสระ ไม่เกี่ยวข้องกับบริษัทผู้ผลิตเครื่องคาราโอเกะใดๆ
```

### What's new
```
SingSong ใช้ได้แล้วในภาษาอังกฤษ จีน ญี่ปุ่น เวียดนาม ไทย และอินโดนีเซีย ค้นหาเพลงเกาหลีด้วยชื่อภาษาอังกฤษหรือตามเสียงอ่าน แล้วดูหมายเลขคาราโอเกะได้เลย
```

### Screenshot captions
1. ร้องเพลงอะไรดีที่เกาหลี
2. แค่ถาม AI ก็เลือกเพลงให้
3. ค้นหาด้วยภาษาอังกฤษ ได้หมายเลขเลย
4. เลือกแนวเพลงตามอารมณ์
5. ร้านคาราโอเกะใกล้คุณ

---

## Bahasa Indonesia

### Name
```
SingSong: Karaoke Korea
```

### Subtitle
```
Cari nomor lagu K-pop di Korea
```

### Play short description
```
Cari nomor lagu karaoke Korea, ketik di remote, lalu langsung nyanyi.
```

### Promotional text
```
Mau karaoke di Korea? Cari lagu K-pop dengan judul bahasa Inggris, dapatkan nomornya, ketik, lalu tekan Start. Bisa lihat-lihat tanpa akun.
```

### Keywords
```
noraebang,koin,idol,ballad,seoul,nyanyi,liburan,wisata,duet,tangga lagu,playlist,hangul,musik
```

### Description
```
Mau ke karaoke koin (coin noraebang) di Korea? Mesinnya butuh nomor lagu, sedangkan daftar lagunya berbahasa Korea. SingSong mencarikan nomornya untukmu.

■ Cari dengan bahasa Inggris
Ketik "Spring Day", "bomnal", atau judul Koreanya. Kamu mendapat nomor untuk diketik di remote. Judul Koreanya tetap tampil, jadi bisa dicocokkan dengan layar mesin. Ada lebih dari 70.000 lagu. Lagu tanpa judul Inggris resmi ditampilkan sesuai cara bacanya.

■ Baru pertama karaoke di Korea?
Panduan singkat menunjukkan cara membayar, memasukkan nomor, mengantre lagu berikutnya, dan menghentikan lagu.

■ Tanya AI
Katakan kamu ingin menyanyi apa, misalnya "lagu untuk malam hujan" atau "lagu mudah untuk suara rendah". AI memilihkan lagu dan menjelaskan alasannya.

■ Lagu populer, lagu baru, dan genre
Lihat lagu yang sedang banyak dinyanyikan, atau jelajahi ballad, hip-hop, lagu idol, dan lainnya.

■ Daftarmu
Simpan lagu yang ingin dinyanyikan dan buka nomornya saat sudah di bilik. Kamu juga bisa mencatat lagu yang sudah dinyanyikan dan nada dasar yang cocok untukmu.

■ Peta karaoke
Cari karaoke koin di dekatmu di Korea. Lihat harga dan penilaian orang lain soal mikrofon, suara, dan kebersihan.

■ Nyanyi bareng teman
Buka ruang karaoke dan ajak teman masuk dengan memindai kode QR, tanpa perlu memasang aplikasi. Semua orang menambah lagu ke satu antrean bersama. Ada juga permainan untuk menentukan siapa yang nyanyi berikutnya.

■ Perlu diketahui
- Nomor lagu berlaku untuk mesin karaoke TJ. Mesin lain memakai nomor yang berbeda.
- Kamu bisa lihat-lihat tanpa akun. Untuk menulis komentar, kamu perlu akun.
- Komentar dan ulasan orang lain sebagian besar berbahasa Korea.
- Aplikasi ini gratis dan menampilkan iklan.

SingSong adalah layanan independen dan tidak berafiliasi dengan produsen mesin karaoke mana pun.
```

### What's new
```
SingSong kini tersedia dalam bahasa Inggris, Mandarin, Jepang, Vietnam, Thai, dan Indonesia. Cari lagu Korea lewat judul Inggris atau cara bacanya, lalu dapatkan nomor karaokenya.
```

### Screenshot captions
1. Nyanyi apa ya di Korea?
2. Tanya saja, AI yang memilihkan
3. Cari dengan bahasa Inggris, langsung dapat nomornya
4. Pilih genre sesuai suasana hati
5. Karaoke di dekatmu
---

## 日本語

### Name
```
SingSong：韓国カラオケ曲番号検索
```

### Subtitle
```
K-POPもJ-POPも曲番号をすぐ検索
```

### Play short description
```
韓国カラオケの曲番号を英語・日本語の曲名で検索。リモコンに入力してすぐ歌えます。
```

### Promotional text
```
韓国でカラオケに行くなら。K-POPは英語の曲名、J-POPは日本語の曲名で検索して、番号を入力してStartを押すだけ。ログインしなくても見られます。
```

### Keywords
```
noraebang,coin,idol,seoul,韓国旅行,韓国語,ソウル,ノレバン,アイドル,歌詞検索
```

### Description
```
韓国のコインカラオケ（コインノレバン）で歌いませんか？カラオケ機には曲番号を入力しますが、曲の一覧は韓国語です。SingSongがその番号を見つけます。

■ 英語・日本語の曲名で検索
K-POPは「Spring Day」「bomnal」のような英語の曲名や読み方、または韓国語の曲名で検索できます。J-POPは「夜に駆ける」のように日本語の曲名で検索できます。リモコンに入力する番号がすぐにわかります。韓国語の曲名も一緒に表示されるので、カラオケ機の画面と見比べられます。7万曲以上あり、公式の英語名がない曲は韓国語の読み方をローマ字で表示します。

■ 韓国のカラオケが初めてでも
お金の払い方、番号の入力、次の曲の予約、曲の止め方を短い説明で確認できます。

■ AIに聞く
「雨の夜に合う曲」「低い声でも歌いやすい曲」のように、歌いたい曲を伝えてください。AIが曲を選び、理由も教えます。

■ 人気の曲・新曲・ジャンル
今よく歌われている曲を見たり、バラード、ヒップホップ、アイドルなどのジャンルから探したりできます。

■ マイリスト
歌いたい曲を保存しておけば、部屋に入ってすぐに番号を見られます。歌った曲と自分に合うキーも記録できます。

■ カラオケマップ
韓国で近くのコインカラオケを探せます。料金や、ほかの人によるマイク・音響・清潔さの評価も見られます。

■ 友だちと一緒に
カラオケルームを開くと、友だちはQRコードを読み取るだけで入れます。アプリのインストールは不要です。みんなで歌いたい曲を1つの予約リストに入れられます。次に歌う人を決めるゲームもあります。

■ ご利用の前に
- 曲番号はTJのカラオケ機用です。ほかのメーカーの機械では番号が違います。
- K-POPの曲名や歌手名は、カタカナでは見つからないことがあります。英語か韓国語で検索してください。
- ログインしなくても見られます。コメントを書くにはログインが必要です。
- ほかの人が書いたコメントや評価は、ほとんどが韓国語です。
- アプリは無料で、広告が表示されます。

SingSongは独立したサービスで、カラオケ機メーカーとは関係ありません。
```

### What's new
```
SingSongが英語、中国語、日本語、ベトナム語、タイ語、インドネシア語に対応しました。K-POPは英語の曲名や読み方、J-POPは日本語の曲名で検索して、カラオケの曲番号を見つけられます。
```

### Screenshot captions
1. 韓国で何を歌う？
2. 聞くだけ。AIが曲を選びます
3. 英語で検索、番号がすぐわかる
4. 気分に合わせてジャンルを選ぶ
5. 近くのカラオケ

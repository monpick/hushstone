/* ============================================================
   HUSHSTONE — i18n.js
   Four languages (ko · en · ja · zh-Hans), one quiet voice each.
   Every row is [key, ko, en, ja, zh] so no language can drift
   out of step with the others.
   ============================================================ */
window.I18N = (function () {
  'use strict';

  const LS_KEY = 'hushstone.lang';
  const LANGS = ['ko', 'en', 'ja', 'zh'];
  const HTML_LANG = { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-Hans' };
  const SHORT = { ko: 'KO', en: 'EN', ja: 'JA', zh: '中文' };
  const NATIVE = { ko: '한국어', en: 'English', ja: '日本語', zh: '简体中文' };

  /* key · 한국어 · English · 日本語 · 简体中文 */
  const ROWS = [
    /* ---------- head ---------- */
    ['meta.title', 'Hushstone — 조용히 쌓는 마음의 돌탑', 'Hushstone — a cairn for quiet hearts', 'Hushstone — 静かに積む、心の石塔', 'Hushstone — 静静垒起心事的石塔'],
    ['meta.desc', '이름 없이 돌 하나를 얹고 세 단어를 남기는 곳. 네 언덕의 마음이 모여 하나의 돌탑이 됩니다. 가입 없이, 3초면 충분합니다.', 'Place one stone and leave three words, with no name. The hearts of four hills gather into one cairn. No sign-up, three seconds is enough.', '名前もなしに石をひとつ載せ、三つの言葉を残す場所。四つの丘の心が集まり、ひとつの石塔になります。登録はなく、三秒で足ります。', '不署名，放下一块石头，留下三个字。四座山丘的心意汇成一座石塔。无需注册，三秒足够。'],
    ['meta.ogDesc', '돌 하나를 얹으면, 마음 하나가 머뭅니다. 이름 없이 세 단어를 남겨 보세요.', 'Place one stone, and one heart stays a while. Leave three words, without a name.', '石をひとつ載せれば、心がひとつ、しばらくとどまります。名前もなしに三つの言葉を残してみてください。', '放下一块石头，一份心事便停留片刻。不署名，试着留下三个字。'],

    /* ---------- top bar ---------- */
    ['brand.sub', '돌탑', 'CAIRN', '石塔', '石塔'],
    ['nav.aria', '주요 화면', 'Main screens', '主な画面', '主要页面'],
    ['nav.hills', '언덕', 'Hills', '丘', '山丘'],
    ['nav.me', '나의 공간', 'My space', 'わたしの場所', '我的空间'],
    ['nav.history', '기록', 'History', '記録', '记录'],
    ['nav.place', '돌 하나 얹기', 'Place a stone', '石を載せる', '放一块石头'],
    ['lang.aria', '언어', 'Language', '言語', '语言'],
    ['count.stones', 'STONES PLACED', 'STONES PLACED', '積まれた石', '已放石头'],
    ['count.live', '지금 누군가 돌을 얹고 있어요', 'Someone is placing a stone right now', 'いま誰かが石を載せています', '此刻有人正在放石头'],
    ['count.today', '오늘 {n}개의 마음이 쌓였어요', '{n} hearts placed today', '今日 {n}個の心が積まれました', '今天有 {n} 份心事落下'],
    ['note.latest', '{n}번째 돌이 놓인 지 {ago}', 'stone No. {n}, {ago}', '{n}番目の石から {ago}', '第 {n} 块石头，{ago}'],
    ['sound.on', '소리 켜기', 'Turn sound on', '音を入れる', '打开声音'],
    ['sound.off', '소리 끄기', 'Turn sound off', '音を切る', '关闭声音'],
    ['sound.title', '소리', 'Sound', '音', '声音'],
    ['sound.onDone', '소리를 켰습니다', 'Sound is on', '音を入れました', '声音已打开'],
    ['sound.offDone', '소리를 껐습니다', 'Sound is off', '音を切りました', '声音已关闭'],
    ['sky.aria', '하늘 전환', 'Sky', '空の切り替え', '天空'],
    ['sky.auto', '자동', 'Auto', '自動', '自动'],
    ['sky.day', '낮', 'Day', '昼', '白天'],
    ['sky.sunset', '노을', 'Dusk', '夕暮れ', '黄昏'],
    ['sky.rain', '비', 'Rain', '雨', '雨'],
    ['sky.snow', '눈', 'Snow', '雪', '雪'],
    ['sky.dawn', '새벽', 'Dawn', '夜明け', '黎明'],

    /* ---------- 01 plaza ---------- */
    ['hero.eyebrow', 'A QUIET PLACE ON THE NIGHT HILL', 'A QUIET PLACE ON THE NIGHT HILL', '夜の丘の、静かな場所', '夜丘之上的静处'],
    ['hero.kicker', '허시스톤 <span>·</span> 네 언덕의 마음이 모이는 돌탑', 'Hushstone <span>·</span> where the hearts of four hills gather', 'ハッシュストーン <span>·</span> 四つの丘の心が集う石塔', 'Hushstone <span>·</span> 四座山丘的心意汇成一座石塔'],
    ['hero.sub', '돌 하나를 얹으면, 마음 하나가 머뭅니다.', 'Place one stone, and one heart stays a while.', '石をひとつ載せれば、心がひとつ、しばらくとどまります。', '放下一块石头，便有一份心事停留片刻。'],
    ['hero.cairnAria', '네 언덕의 돌이 쌓인 공동 돌탑', 'The shared cairn built from the stones of four hills', '四つの丘の石が積まれた共有の石塔', '四座山丘的石头垒成的共同石塔'],
    ['hero.altiTitle', '드래그하거나 스크롤해 탑을 오르내릴 수 있어요', 'Drag or scroll to climb up and down the cairn', 'ドラッグかスクロールで塔を上がり下がりできます', '拖动或滚动，可以上下看这座塔'],
    ['hero.stageHint', '탑 위의 돌을 눌러 마음을 읽어 보세요', 'Touch a stone on the cairn to read what it holds', '塔の上の石を押して、心を読んでみてください', '轻触塔上的石头，读一读它的心事'],
    ['hero.stageFirst', '첫 돌을 놓아 주세요', 'Place the first stone', '最初の石を置いてください', '请放下第一块石头'],
    ['hero.placeSmall', 'PLACE A STONE', 'PLACE A STONE', '載せる', '放上'],
    ['hero.hint', '3초면 탑 위에 놓입니다 · 놓은 돌은 지워지지 않아요', 'Three seconds and it rests on the cairn · placed stones stay', '三秒で塔の上に載ります · 置いた石は消えません', '三秒即可放上石塔 · 放下的石头不会消失'],
    ['found.tag', '오늘 우연히 마주친 마음', 'A heart met by chance today', '今日ふと出会った心', '今天偶然遇上的心意'],
    ['found.en', 'FOUND TODAY', 'FOUND TODAY', '今日の一石', '今日相遇'],
    ['found.words', '아직 여기 있어.', 'Still here.', 'まだ、ここにいるよ。', '还在这里。'],
    ['found.meta', '별의 언덕 · 백옥석 · No. 2,477', 'Hill of stars · jade · No. 2,477', '星の丘 · 白玉 · No. 2,477', '星之丘 · 白玉石 · No. 2,477'],
    ['found.mark', '징표 남기기', 'Leave a mark', 'しるしを残す', '留下记号'],
    ['found.next', '다른 마음 보기', 'Another heart', '別の心を見る', '看看别的心事'],
    ['found.note', '오늘 이 자리에 놓인 돌 하나를 골라 보여 줍니다. 하루에 한 번, 다른 마음이 도착해요.', 'One stone placed here today is shown. Once a day, another heart arrives.', '今日ここに置かれた石をひとつ選んで見せています。一日に一度、別の心が届きます。', '每天从这里挑一块今天放下的石头给你看。一天一次，会有另一份心意到来。'],
    ['line.sentence', '네 언덕의 마음이 모여 하나의 탑을 이룹니다', 'The hearts of four hills gather into one cairn', '四つの丘の心が集まり、ひとつの塔になります', '四座山丘的心意汇成一座塔'],
    ['hills.label', 'FOUR HILLS', 'FOUR HILLS', '四つの丘', '四座山丘'],
    ['hills.labelSub', '네 개의 언덕', '', '', ''],
    ['hills.sub', '마음이 가는 언덕을 골라 보세요', 'Choose the hill your heart leans toward', '心の向かう丘を選んでください', '选一座心之所向的山丘'],
    ['stream.aria', '세계의 세 단어', 'Three words from the world', '世界の三つの言葉', '世界的三个字'],
    ['stream.label', '지금, 세계 어딘가에서', 'Right now, somewhere in the world', 'いま、世界のどこかで', '此刻，在世界某处'],
    ['about.title', '여기는 무엇을 하는 곳인가요', 'What this place is for', 'ここは何をするところか', '这里是什么地方'],
    ['about.p1', 'Hushstone은 이름 없이 마음을 놓아두는 곳입니다. 가입도, 프로필도, 팔로우도 없습니다. 할 일은 하나뿐입니다. 돌을 고르고, 세 단어를 남기고, 탑 위에 얹는 것.', 'Hushstone is a place to set a heart down without a name. No sign-up, no profile, no follows. There is only one thing to do: choose a stone, leave three words, set it on the cairn.', 'Hushstone は、名前もなしに心を置いていく場所です。登録も、プロフィールも、フォローもありません。することはひとつだけ。石を選び、三つの言葉を残し、塔の上に載せること。', 'Hushstone 是一个不必署名、就能放下心事的所在。无需注册，没有个人资料，也没有关注。要做的事只有一件：选一块石头，留下三个字，放上石塔。'],
    ['about.p2', '별·소원·비움·사랑, 네 언덕은 서로 다른 하늘과 돌을 가지고 있지만 거기서 놓은 돌은 모두 광장의 하나의 탑에 쌓입니다. 누가 어디서 놓았는지는 남지 않고, 마음과 돌만 남습니다.', 'Remembrance, Wishes, Solace, Bonds — the four hills have their own skies and stones, but every stone placed there gathers into one cairn on the plaza. Who placed it, and where, is not kept. Only the heart and the stone remain.', '追悼・願い・慰め・絆。四つの丘はそれぞれの空と石を持っていますが、そこで置かれた石はすべて広場のひとつの塔に積まれます。誰がどこで置いたかは残らず、心と石だけが残ります。', '追思、心愿、放下、羁绊——四座山丘各有各的天空与石头，但在那里放下的石头都会垒进广场上同一座石塔。谁在哪里放下不会留下，留下的只有心意和石头。'],
    ['about.p3', '문구는 비속어·전화번호·이메일을 실시간으로 걸러 냅니다. 남에게 보이기 싫은 마음은 <b>나만 간직하기</b>로 두면 탑에는 그대로 남고 문구만 나만 봅니다.', 'Words are checked as you type for profanity, phone numbers and email. A heart you would rather keep can be set to <b>keep it to myself</b>: the stone stays on the cairn, and only you see the words.', '言葉は卑猥な語・電話番号・メールをその場で取り除きます。人に見せたくない心は<b>自分だけに</b>しておけば、塔にはそのまま残り、言葉は自分だけが見ます。', '文字会即时滤去脏话、电话号码和邮箱。不想让人看见的心事，设为<b>只留给自己</b>，石头照样留在塔上，只有你能看到文字。'],
    ['about.row1', '돌을 고르고 세 단어를 남깁니다', 'Choose a stone and leave three words', '石を選び、三つの言葉を残します', '选一块石头，留下三个字'],
    ['about.row2', '탑 위에 얹으면 3초의 장면이 지나갑니다', 'Set it on the cairn and a three-second scene passes', '塔に載せると、三秒の場面が流れます', '放上石塔，一段三秒的画面掠过'],
    ['about.row3', '남의 돌에는 들꽃·동전·물을 두고 갈 수 있습니다', 'On another stone you can leave a wildflower, a coin or water', '誰かの石には、野の花や硬貨、水を置いていけます', '可以在别人的石头上留一朵野花、一枚硬币或一点水'],
    ['about.say', '이곳에 바라는 점이 있다면', 'If there is something you wish for here', 'ここに望むことがあれば', '如果对这里有想说的'],
    ['about.sayBtn', '조용히 한 마디 남기기', 'Leave a quiet word', '静かにひとこと残す', '静静留一句话'],
    ['foot.tagline', '가입 없이 · 하루 한 개 · 마음은 이 탑에 남습니다', 'No sign-up · one a day · hearts stay on this cairn', '登録なし · 一日ひとつ · 心はこの塔に残ります', '无需注册 · 一天一块 · 心事留在这座塔上'],
    ['foot.backup', '내 기록 백업', 'Back up my record', '記録をバックアップ', '备份我的记录'],
    ['foot.say', '개선 의견 · 고객의 말', 'Feedback · a word for us', 'ご意見 · お客様の声', '改进意见 · 客户留言'],

    /* ---------- 02 hills ---------- */
    ['hills.eyebrow', 'FOUR HILLS · 네 개의 언덕', 'FOUR HILLS', '四つの丘', '四座山丘'],
    ['hills.title', '풍경은 넷, 탑은 하나', 'Four landscapes, one cairn', '風景は四つ、塔はひとつ', '风景有四，塔只有一座'],
    ['hills.pageSub', '언덕마다 하늘과 돌이 다릅니다. 어디서 놓든 돌은 광장의 같은 탑으로 모입니다.', 'Each hill has its own sky and stone. Wherever you place it, the stone gathers into the same cairn on the plaza.', '丘ごとに空と石が違います。どこで置いても、石は広場の同じ塔に集まります。', '每座山丘的天空与石头都不同。无论在哪里放下，石头都会汇入广场上同一座塔。'],
    ['hills.foot', '여기서 놓은 돌은 모두 광장의 하나의 탑으로 모입니다.', 'Every stone placed here gathers into the one cairn on the plaza.', 'ここで置いた石はすべて、広場のひとつの塔に集まります。', '在这里放下的石头，都会汇入广场的那一座塔。'],
    ['hill.meta.stone', '돌', 'Stone', '石', '石'],
    ['hill.meta.sky', '하늘', 'Sky', '空', '天空'],
    ['hill.meta.all', '모두', 'All', 'すべて', '全部'],
    ['hill.meta.bg', '배경', 'Scene', '背景', '场景'],
    ['hill.go', '이 언덕으로', 'Go to this hill', 'この丘へ', '去这座山丘'],
    ['hill.today', '오늘 {n}', 'today {n}', '今日 {n}', '今天 {n}'],
    ['hill.total', ' · 모두 {n}', ' · all {n}', ' · すべて {n}', ' · 共 {n}'],

    /* ---------- 03 place ---------- */
    ['place.back', '광장으로', 'To the plaza', '広場へ', '回广场'],
    ['place.alt', '고도 <b>{n}</b>', 'Altitude <b>{n}</b>', '高度 <b>{n}</b>', '海拔 <b>{n}</b>'],
    ['place.drop', '여기에 놓입니다', 'It will rest here', 'ここに載ります', '将放在这里'],
    ['place.weight', '무게중심', 'Balance', '重心', '重心'],
    ['place.left', '왼쪽', 'Left', '左', '左'],
    ['place.right', '오른쪽', 'Right', '右', '右'],
    ['place.balanceTry', '균형을 잡아 보세요', 'Find the balance', 'バランスを取ってみてください', '试着找平衡'],
    ['place.balanceGo', '균형 잡기', 'Balance it', 'バランスを取る', '找平衡'],
    ['place.balanceStop', '멈추기', 'Stop', '止める', '停下'],
    ['place.balanceAgain', '다시 잡기', 'Again', 'もう一度', '再来一次'],
    ['place.balanceOn', '균형을 잡는 중…', 'Finding the balance…', 'バランスを取っています…', '正在找平衡…'],
    ['place.balanceCenter', '중심에 가깝습니다', 'Close to the centre', '中心に近いです', '接近中心'],
    ['place.balanceLittle', '조금 기울었습니다', 'A little off', '少し傾いています', '有点偏'],
    ['place.balanceLot', '많이 기울었습니다', 'Far off balance', '大きく傾いています', '偏得较远'],
    ['place.s1', '돌 질감', 'Stone', '石の質感', '石头质地'],
    ['place.s1en', '8 STONES', '8 STONES', '八つの石', '八种石头'],
    ['place.s2', '새길 마음', 'The words', '刻む心', '刻下心事'],
    ['place.modeThree', '세 단어', 'Three words', '三つの言葉', '三个词'],
    ['place.modeLine', '한 줄 · 40자', 'One line · 40', '一行 · 40字', '一行 · 40字'],
    ['place.ph1', '첫 단어', 'first', 'ひとつ目', '第一个'],
    ['place.ph2', '둘째', 'second', 'ふたつ目', '第二个'],
    ['place.ph3', '셋째', 'third', 'みっつ目', '第三个'],
    ['place.linePh', '한 줄로 남겨도 좋아요. 40자까지.', 'A single line is fine too, up to 40 characters.', '一行で残しても大丈夫です。40字まで。', '也可以只留一行，最多 40 字。'],
    ['place.checkNote', '비속어·전화번호·이메일은 입력하는 즉시 확인합니다.', 'Profanity, phone numbers and email are checked as you type.', '卑猥な語・電話番号・メールは入力と同時に確認します。', '脏话、电话号码和邮箱会在输入时即时检查。'],
    ['place.s3', '놓을 자리', 'Where it rests', '置く場所', '放的位置'],
    ['place.s3en', 'AUTO BALANCE', 'AUTO BALANCE', '自動バランス', '自动平衡'],
    ['place.s3note', '균형을 잡으면 탑의 중심에 가깝게 놓입니다. 흔들려도 돌은 놓입니다.', 'Balanced, it rests near the centre of the cairn. Even if it sways, the stone is placed.', 'バランスが取れていれば塔の中心近くに載ります。揺れても石は置かれます。', '平衡之后会放在塔心附近。就算晃，石头也会放下。'],
    ['place.s4', '기록 공개', 'Who can see it', '公開範囲', '公开范围'],
    ['place.pubAll', '전체 공개', 'Public', '全体に公開', '公开'],
    ['place.pubPrivate', '나만 간직하기', 'Keep it to myself', '自分だけに', '只留给自己'],
    ['place.pubNoteAll', '세계의 세 단어 스트림과 돌 상세에 그대로 보입니다.', 'It shows in the world stream and on the stone’s page.', '世界の三つの言葉の流れと石の詳細にそのまま表示されます。', '会显示在世界三个字的流动里，以及石头的详情中。'],
    ['place.pubNotePrivate', '탑에는 그대로 남고, 다른 사람에게는 ‘비공개된 마음’으로 보입니다.', 'The stone stays on the cairn; others see it as a private heart.', '塔にはそのまま残り、ほかの人には「非公開の心」と表示されます。', '石头照样留在塔上，别人只会看到“未公开的心事”。'],
    ['place.submit', '탑에 얹기', 'Set it on the cairn', '塔に載せる', '放上石塔'],
    ['place.submitSmall', 'PLACE', 'PLACE', '載せる', '放上'],
    ['place.rule', '<b>하루 한 개</b> · 네 언덕을 통과해 한 번만 놓을 수 있습니다<br>한국 시간 매일 오전 9시에 새 돌이 열립니다', '<b>One a day</b> · one stone across all four hills<br>A new stone opens at 09:00 KST every day', '<b>一日ひとつ</b> · 四つの丘を通して一度だけ<br>韓国時間の毎朝9時に新しい石が開きます', '<b>一天一块</b> · 四座山丘合计只能放一次<br>韩国时间每天上午 9 点开放新的石头'],
    ['place.msgOk', '남길 수 있는 마음입니다', 'This heart can be left', '残せる心です', '这份心事可以留下'],
    ['place.needThree', '세 단어를 모두 채워 주세요.', 'Fill in all three words.', '三つの言葉をすべて入れてください。', '请把三个词都填好。'],
    ['place.wordMax', '한 단어는 6자까지 쓸 수 있어요.', 'Each word can be up to 6 characters.', '一語は6文字までです。', '每个词最多 6 个字。'],
    ['place.tooLong', '조금 짧게 남겨 주세요.', 'Please leave it a little shorter.', 'もう少し短くしてください。', '请再写短一点。'],

    /* ---------- 04 stone sheet ---------- */
    ['sheet.report', '신고', 'Report', '通報', '举报'],
    ['sheet.close', '닫기', 'Close', '閉じる', '关闭'],
    ['sheet.someone', '누군가의 마음', 'Someone’s heart', '誰かの心', '某人的心事'],
    ['sheet.mine', '내가 놓은 마음', 'A heart I placed', 'わたしが置いた心', '我放下的心事'],
    ['sheet.placed', 'PLACED {t}', 'PLACED {t}', '置いた日 {t}', '放下于 {t}'],
    ['sheet.hill', '언덕', 'Hill', '丘', '山丘'],
    ['sheet.stone', '재질', 'Stone', '素材', '材质'],
    ['sheet.when', '놓인 때', 'Placed', '置いたとき', '放下时间'],
    ['sheet.no', '번호', 'No.', '番号', '编号'],
    ['cnt.flower', '들꽃', 'Wildflower', '野の花', '野花'],
    ['cnt.coin', '동전', 'Coin', '硬貨', '硬币'],
    ['cnt.water', '물방울', 'Water', 'しずく', '水滴'],
    ['offer.flower', '들꽃 꽂기', 'Place a wildflower', '野の花を挿す', '插一朵野花'],
    ['offer.coin', '동전 얹기', 'Lay a coin', '硬貨を置く', '放一枚硬币'],
    ['offer.water', '물 뿌리기', 'Sprinkle water', '水をかける', '洒一点水'],
    ['sheet.mineLabel', '내가 놓은 돌', 'A stone I placed', 'わたしが置いた石', '我放下的石头'],
    ['sheet.togglePub', '공개 범위 바꾸기', 'Change who sees it', '公開範囲を変える', '更改公开范围'],
    ['badge.public', '전체 공개', 'Public', '全体に公開', '公开'],
    ['badge.private', '나만 간직하기', 'Just for me', '自分だけ', '只留给自己'],
    ['badge.mineShort', '나만', 'Mine', '自分だけ', '私密'],
    ['badge.pubShort', '공개', 'Public', '公開', '公开'],
    ['sheet.warn', '징표는 돌 하나에 하루 한 번씩 남길 수 있어요.', 'One mark per stone, once a day.', 'しるしは石ひとつに一日一度だけ残せます。', '每块石头每天可以留下一次记号。'],
    ['sheet.hidden', '비공개된 마음', 'A private heart', '非公開の心', '未公开的心事'],
    ['sheet.reportConfirm', '이 돌의 문구를 운영팀에 신고할까요? 신고한 내용은 되돌릴 수 없습니다.', 'Report this stone’s words to the team? A report cannot be undone.', 'この石の言葉を運営に通報しますか。通報した内容は取り消せません。', '要把这块石头的文字举报给运营团队吗？举报后无法撤回。'],
    ['sheet.reportDone', '신고가 접수되었습니다. 검토 후 조치합니다.', 'Your report was received. We will look into it.', '通報を受け付けました。確認のうえ対応します。', '举报已收到，我们会在查看后处理。'],
    ['sheet.already', '오늘은 이미 남겼어요. 내일 다시 올 수 있어요.', 'You already left one today. You can come back tomorrow.', '今日はもう残しました。明日また来てください。', '今天已经留过了，明天再来吧。'],
    ['sheet.flowerDone', '들꽃 한 송이를 꽂았습니다', 'A wildflower is placed', '野の花を一輪挿しました', '插上了一朵野花'],
    ['sheet.coinDone', '동전 하나를 얹었습니다', 'A coin is laid', '硬貨をひとつ置きました', '放上了一枚硬币'],
    ['sheet.waterDone', '물을 한 번 뿌렸습니다', 'A little water is sprinkled', '水をひと回しかけました', '洒了一点水'],
    ['sheet.nowPrivate', '이제 나만 봅니다', 'Now only you see it', 'これからは自分だけが見ます', '现在只有你能看到'],
    ['sheet.nowPublic', '이제 모두가 봅니다', 'Now everyone sees it', 'これからはみんなが見ます', '现在所有人都能看到'],

    /* ---------- 08 ceremony ---------- */
    ['cer.small', 'A STONE IS PLACED', 'A STONE IS PLACED', '石が置かれました', '一块石头放下了'],
    ['cer.side', '{h}의<br>마음 하나가', 'A heart from<br>{h}', '{h}の<br>心がひとつ', '来自{h}的<br>一份心事'],
    ['cer.aria', '{n}번째 돌이 놓였습니다.', 'Stone number {n} has been placed.', '{n}番目の石が置かれました。', '第 {n} 块石头已放下。'],
    ['cer.close', '광장으로', 'To the plaza', '広場へ', '回广场'],
    ['cer.mine', '나의 공간에서 보기 →', 'See it in my space →', 'わたしの場所で見る →', '在我的空间里看看 →'],
    ['cer.toast', '탑 위에 놓였습니다 · No. {n}', 'Placed on the cairn · No. {n}', '塔の上に載りました · No. {n}', '已放上石塔 · No. {n}'],

    /* ---------- 05 my space ---------- */
    ['me.eyebrow', 'MY SPACE · 05', 'MY SPACE · 05', 'わたしの場所 · 05', '我的空间 · 05'],
    ['me.title', '내가 놓은 돌과, 머문 마음들', 'The stones I placed, the hearts that stayed', 'わたしが置いた石と、とどまった心', '我放下的石头，与停留过的心事'],
    ['me.meta', '지금 함께 쌓는 중 <b>{n}</b>', 'Building together now <b>{n}</b>', 'いま一緒に積んでいます <b>{n}</b>', '此刻一起垒着 <b>{n}</b>'],
    ['me.sec1', '요약', 'Summary', 'まとめ', '概览'],
    ['me.sec1en', 'SUMMARY', '', '', ''],
    ['me.sec2', '기록 보관', 'Recovery', '記録の保管', '记录保管'],
    ['me.sec2en', 'RECOVERY', '', '', ''],
    ['me.sec3', '나의 흔적', 'My traces', 'わたしの跡', '我的痕迹'],
    ['me.sec3en', 'MY TRACES', '', '', ''],
    ['me.streak', '연속 기록', 'Streak', '連続記録', '连续记录'],
    ['me.streak0', '오늘 놓으면 시작됩니다', 'Place one today and it starts', '今日置けば始まります', '今天放下就开始了'],
    ['me.streakN', '오늘까지 이어지는 중', 'Running through today', '今日まで続いています', '一直延续到今天'],
    ['me.stones', '내가 쌓은 돌', 'Stones I placed', 'わたしが積んだ石', '我垒起的石头'],
    ['me.stonesSub', '공개 {a} · 비공개 {b}', '{a} public · {b} private', '公開 {a} · 非公開 {b}', '公开 {a} · 未公开 {b}'],
    ['me.marks', '받은 징표', 'Marks received', 'もらったしるし', '收到的记号'],
    ['me.marks0', '아직 다녀간 사람이 없어요', 'No one has come by yet', 'まだ誰も訪れていません', '还没有人来过'],
    ['me.marksN', '들꽃·동전·물방울', 'wildflowers · coins · water', '野の花・硬貨・しずく', '野花 · 硬币 · 水滴'],
    ['me.codeK', '복구 코드 · 16자리', 'Recovery code · 16 characters', '復元コード · 16桁', '恢复码 · 16 位'],
    ['me.copy', '복사', 'Copy', 'コピー', '复制'],
    ['me.codeNote', '로그인 없이 쓰는 공간이라 이 코드가 유일한 열쇠입니다. 화면을 캡처해 두거나 내보내 두세요.', 'There is no login here, so this code is the only key. Take a screenshot or export it.', 'ログインなしで使う場所なので、このコードが唯一の鍵です。画面を保存するか、書き出しておいてください。', '这里没有登录，这串代码就是唯一的钥匙。请截图或导出一份。'],
    ['me.export', '내보내기', 'Export', '書き出す', '导出'],
    ['me.import', '불러오기', 'Import', '読み込む', '导入'],
    ['me.mineTitle', '내가 쌓은 돌', 'Stones I placed', 'わたしが積んだ石', '我垒起的石头'],
    ['seg.all', '전체', 'All', 'すべて', '全部'],
    ['me.mini', '나만의 작은 돌탑', 'My own small cairn', 'わたしだけの小さな石塔', '我自己的小石塔'],
    ['me.miniEmpty', '아직 쌓은 돌이 없습니다', 'No stones yet', 'まだ石がありません', '还没有石头'],
    ['me.collect', '주운 돌 컬렉션', 'Stone collection', '集めた石', '收藏的石头'],
    ['me.foot', '비공개 돌도 탑에는 그대로 남습니다. 문구만 나만 보고, 다른 사람에게는 ‘비공개된 마음’으로 보여요.', 'Private stones stay on the cairn too. Only you see the words; others see a private heart.', '非公開の石も塔にはそのまま残ります。言葉は自分だけが見て、ほかの人には「非公開の心」と見えます。', '未公开的石头也照样留在塔上。只有你能看到文字，别人看到的是“未公开的心事”。'],
    ['me.month', '{y}년 {m}월', '{mon} {y}', '{y}年{m}月', '{y}年{m}月'],
    ['me.allPeriod', '전체 기간', 'All time', '全期間', '全部时间'],
    ['me.prev', '이전 달', 'Previous month', '前の月', '上个月'],
    ['me.next', '다음 달', 'Next month', '次の月', '下个月'],
    ['me.emptyRange', '이 구간에는 돌이 없습니다', 'No stones in this range', 'この範囲に石はありません', '这个区间没有石头'],
    ['me.emptyRangeSub', '다른 날짜를 골라 보세요.', 'Try another date.', '別の日を選んでみてください。', '换个日期看看。'],
    ['me.emptyNone', '아직 놓은 돌이 없습니다', 'No stones placed yet', 'まだ石を置いていません', '还没有放下石头'],
    ['me.emptyNoneSub', '첫 돌을 놓으면 이곳에 기록이 남습니다.<br>돌 하나는 하루에 한 개까지.', 'Place your first stone and it is kept here.<br>One stone a day.', '最初の石を置くと、ここに記録が残ります。<br>石は一日ひとつまで。', '放下第一块石头，这里就会留下记录。<br>一天一块石头。'],
    ['me.copyOk', '복구 코드를 복사했습니다', 'Recovery code copied', '復元コードをコピーしました', '已复制恢复码'],
    ['me.copyFail', '복사가 막혀 있습니다. 코드를 길게 눌러 복사해 주세요: {code}', 'Copying is blocked. Press and hold the code to copy it: {code}', 'コピーが止められています。コードを長押ししてコピーしてください: {code}', '复制被阻止了。请长按代码复制：{code}'],
    ['me.exported', '내보냈습니다 · {n}개의 돌', 'Exported · {n} stones', '書き出しました · {n}個の石', '已导出 · {n} 块石头'],
    ['me.importConfirm', '이 파일의 돌 {n}개로 이 기기의 기록을 바꿀까요? 지금 있는 내 돌 {m}개는 덮어씁니다.', 'Replace this device’s record with the {n} stones in this file? Your {m} stones here will be overwritten.', 'このファイルの石 {n}個で、この端末の記録を置きかえますか。いまの自分の石 {m}個は上書きされます。', '用这个文件里的 {n} 块石头替换本设备的记录吗？现有的 {m} 块会被覆盖。'],
    ['me.imported', '불러왔습니다 · {n}개의 돌', 'Imported · {n} stones', '読み込みました · {n}個の石', '已导入 · {n} 块石头'],
    ['me.importBad', '이 파일은 Hushstone 기록이 아닙니다', 'This file is not a Hushstone record', 'このファイルは Hushstone の記録ではありません', '这个文件不是 Hushstone 的记录'],
    ['me.unitStone', '{n} STONE', '{n} STONE', '{n}個', '{n} 块'],
    ['me.unitStones', '{n} STONES', '{n} STONES', '{n}個', '{n} 块'],
    ['unit.day', '일', 'day', '日', '天'],
    ['unit.days', '일', 'days', '日', '天'],
    ['unit.stone', '개', 'stone', '個', '块'],
    ['unit.stones', '개', 'stones', '個', '块'],
    ['unit.mark', '개', 'mark', '個', '个'],
    ['unit.marks', '개', 'marks', '個', '个'],
    ['city.device', '이 기기', 'this device', 'この端末', '这台设备'],

    /* ---------- 06 history ---------- */
    ['hist.eyebrow', 'ONE CAIRN · MAKING HISTORY', 'ONE CAIRN · MAKING HISTORY', 'ひとつの塔 · 積み重ね', '一座塔 · 层层往事'],
    ['hist.title', '하나의 탑, <b>{w}</b> 개의 층', 'One cairn, <b>{w}</b> floors', 'ひとつの塔、<b>{w}</b>層', '一座塔，<b>{w}</b>层'],
    ['hist.titleOne', '하나의 탑, <b>{w}</b> 개의 층', 'One cairn, <b>{w}</b> floor', 'ひとつの塔、<b>{w}</b>層', '一座塔，<b>{w}</b> 层'],
    ['hist.sub', '1,000개마다 새 층이 열립니다. 지금 <b>{n}</b>층을 쌓는 중입니다.', 'A new floor opens every 1,000 stones. Floor <b>{n}</b> is being built now.', '1,000個ごとに新しい層が開きます。いま<b>{n}</b>層を積んでいます。', '每 1,000 块石头开一层。现在正在垒第 <b>{n}</b> 层。'],
    ['hist.kept', 'STONES KEPT', 'STONES KEPT', '残した石', '留存石头'],
    ['hist.unified', '네 언덕의 마음이 모여 하나의 탑', 'The hearts of four hills, one cairn', '四つの丘の心が集まり、ひとつの塔', '四座山丘的心意，一座塔'],
    ['hist.growth', '성장의 기록', 'How it grew', '成長の記録', '成长的记录'],
    ['hist.growthSub', '누적된 돌', 'stones gathered', '積み重ねた石', '累积的石头'],
    ['hist.strata', '층별 단면', 'Floor by floor', '層の断面', '各层剖面'],
    ['hist.strataSub', 'FLOOR CORE', '', '層の芯', '层之核心'],
    ['hist.archive', '과거의 돌 감상', 'Stones from before', '過ぎた石を眺める', '回看过去的石头'],
    ['hist.archiveSub', 'ARCHIVE', '', 'アーカイブ', '档案'],
    ['hist.byFloor', '층별', 'By floor', '層ごと', '按层'],
    ['hist.byDate', '날짜별', 'By date', '日付ごと', '按日期'],
    ['hist.arcNoteFloor', '아래에서 층을 옮겨 지나간 돌을 꺼내 보세요.', 'Move the floor below to bring back older stones.', '下の層を動かして、過ぎた石を出してみてください。', '在下面换一层，翻出过去的石头。'],
    ['hist.arcNoteEmpty', '첫 돌이 놓이면 이곳에서 지나간 층을 꺼내 볼 수 있습니다.', 'Once the first stone rests, older floors can be brought back here.', '最初の石が載ると、ここで過ぎた層を出してみられます。', '第一块石头放下后，可以在这里翻看过去的楼层。'],
    ['hist.arcNoteDate', '날짜별로 그 달에 놓인 돌을 꺼내 봅니다.', 'Pick a month to bring back the stones placed in it.', '月ごとに、その月に置かれた石を出してみます。', '按月份，翻出那个月放下的石头。'],
    ['hist.count', '{n}개', '{n} stones', '{n}個', '{n} 块'],
    ['hist.countOne', '{n}개', '{n} stone', '{n}個', '{n} 块'],
    ['hist.floorAria', '층 선택', 'Choose a floor', '層を選ぶ', '选择楼层'],
    ['hist.floor', '{n}층', 'Floor {n}', '{n}層', '第 {n} 层'],
    ['hist.floorNow', '{n}층 · 쌓는 중', 'Floor {n} · building', '{n}層 · 積んでいる途中', '第 {n} 层 · 正在垒'],
    ['hist.firstStone', '첫 번째 돌', 'The first stone', '最初の石', '第一块石头'],
    ['hist.floorOpened', '{n}층이 열림', 'Floor {n} opens', '{n}層が開く', '第 {n} 层开启'],
    ['hist.empty', '이 구간에는 돌이 없습니다.', 'No stones in this range.', 'この範囲に石はありません。', '这个区间没有石头。'],
    ['hist.cardAria', 'No.{n} 마음 읽기', 'Read No.{n}', 'No.{n} の心を読む', '读第 No.{n} 份心事'],
    ['hist.growthAria', '누적 돌 성장 그래프', 'Cumulative stones over time', '積み重ねた石のグラフ', '石头累积增长图'],

    /* ---------- 09 a word for hushstone ---------- */
    ['say.crumb', 'A WORD FOR HUSHSTONE · 고객의 말', 'A WORD FOR HUSHSTONE', 'HUSHSTONE へのひとこと · お客様の声', '写给 HUSHSTONE · 客户留言'],
    ['say.aria', 'Hushstone에 한 마디', 'A word for Hushstone', 'Hushstone へのひとこと', '给 Hushstone 的一句话'],
    ['say.eyebrow', 'YOUR WORD', 'YOUR WORD', 'あなたのひとこと', '你的话'],
    ['say.title', 'Hushstone을 더 좋게 만드는 한 마디', 'A word that makes Hushstone better', 'Hushstone をもっとよくするひとこと', '让 Hushstone 更好的一句话'],
    ['say.sub', '불편했던 점, 있었으면 하는 것, 그냥 한마디. 무엇이든 조용히 남겨 주세요.', 'Something awkward, something you wish for, or just a word. Leave anything, quietly.', '不便だったこと、あったらいいなと思うこと、ただのひとこと。何でも静かに残してください。', '不方便的地方、希望有的东西，或者只是想说一句。什么都好，静静留下。'],
    ['say.kindLabel', '어떤 이야기인가요', 'What kind of note is this', 'どんな話ですか', '这是哪一类话'],
    ['say.kind.idea', '개선 아이디어', 'An idea', '改善のアイデア', '改进建议'],
    ['say.kind.bug', '불편·오류 제보', 'A problem', '不便・不具合の報告', '问题反馈'],
    ['say.kind.stone', '새 돌·배경 제안', 'A new stone or scene', '新しい石・背景の提案', '新石头或场景建议'],
    ['say.kind.cheer', '응원의 한 마디', 'A word of cheer', '励ましのひとこと', '一句鼓励'],
    ['say.textLabel', '남길 말', 'Your word', '残す言葉', '想写的话'],
    ['say.max', '최대 500자', 'up to 500', '最大500字', '最多 500 字'],
    ['say.textPh', '불편했던 점, 있었으면 하는 것, 그냥 한마디.', 'Something awkward, something you wish for, just a word.', '不便だったこと、あったらいいなと思うこと、ただのひとこと。', '不方便的地方、希望有的东西，或者只是想说一句。'],
    ['say.mailLabel', '답장받을 메일', 'Email for a reply', '返信を受け取るメール', '接收回复的邮箱'],
    ['say.mailOpt', '선택 · 답장이 필요할 때만', 'optional · only if you need a reply', '任意 · 返信が必要なときだけ', '选填 · 仅在需要回复时'],
    ['say.note', '남긴 말은 서버에 보관되고, 메일로도 보내면 운영하는 사람에게 바로 닿습니다. 주민등록번호·전화번호 같은 개인정보는 적지 마세요.', 'Your word is kept on the server; sending it by mail reaches the person who runs this place. Please do not write personal details such as ID or phone numbers.', '残した言葉はサーバーに保管され、メールでも送れば運営している人にすぐ届きます。身分証番号や電話番号のような個人情報は書かないでください。', '留下的话会保存在服务器上；再用邮件寄出，就能直接送到运营的人手里。请不要写身份证号、电话号码这类个人信息。'],
    ['say.submit', '남기기', 'Leave it', '残す', '留下'],
    ['say.submitSmall', 'LEAVE IT', 'LEAVE IT', '', ''],
    ['say.cancel', '닫기', 'Close', '閉じる', '关闭'],
    ['say.received', 'RECEIVED', 'RECEIVED', '届きました', '已收到'],
    ['say.doneTitle', '한 마디가 머물렀습니다', 'Your word has stayed', 'ひとことが、とどまりました', '一句话留下了'],
    ['say.doneSub', '고맙습니다. 남긴 말은 이 기기에 보관했습니다.', 'Thank you. What you left is kept on this device.', 'ありがとうございます。残した言葉はこの端末に保管しました。', '谢谢你。写下的话已保存在这台设备上。'],
    ['say.mailBtn', '메일로도 보내기', 'Also send by mail', 'メールでも送る', '也通过邮件发送'],
    ['say.doneNote', '메일로 보내면 운영하는 사람에게 바로 닿습니다. 메일 앱이 열리고, 보내기 전에 내용을 확인할 수 있습니다.', 'Sending by mail reaches the person who runs this place. Your mail app opens, and you can check it before sending.', 'メールで送れば運営している人にすぐ届きます。メールアプリが開き、送る前に内容を確認できます。', '用邮件寄出会直接送到运营的人手里。邮件应用会打开，发送前可以确认内容。'],
    ['say.again', '한 마디 더 남기기', 'Leave another word', 'もうひとこと残す', '再留一句'],
    ['say.past', '이 기기에 남긴 말', 'Words left on this device', 'この端末に残した言葉', '留在这台设备上的话'],
    ['say.toastDone', '한 마디를 남겼습니다', 'Your word is left', 'ひとことを残しました', '已留下一句话'],
    ['say.toastMail', '메일 앱을 열었습니다. 내용을 확인하고 보내 주세요.', 'The mail app is open. Check it and send.', 'メールアプリを開きました。内容を確認して送ってください。', '已打开邮件应用。请确认内容后发送。'],
    ['say.msgShort', '두 글자 이상 적어 주세요.', 'Two characters or more, please.', '二文字以上で書いてください。', '请写两个字以上。'],
    ['say.msgRRN', '주민등록번호로 보이는 숫자는 남길 수 없어요.', 'Numbers that look like an ID cannot be left.', '身分証番号らしき数字は残せません。', '看起来像身份证号的数字不能留下。'],
    ['say.msgMail', '메일 주소를 다시 확인해 주세요.', 'Please check the email address again.', 'メールアドレスをもう一度ご確認ください。', '请再确认一下邮箱地址。'],

    /* ---------- server, empty states, floors ---------- */
    ['count.quiet', '오늘은 아직 새 돌이 없어요', 'No new stone yet today', '今日はまだ新しい石はありません', '今天还没有新的石头'],
    ['count.first', '아직 첫 돌을 기다리고 있어요', 'Waiting for the first stone', 'まだ最初の石を待っています', '还在等第一块石头'],
    ['empty.cairn', '첫 번째 돌을 얹어 탑을 시작해 보세요!', 'Place the first stone and the cairn begins.', '最初の石を載せて、石塔を始めてみてください。', '放下第一块石头，开始这座石塔吧。'],
    ['empty.cairnSub', '이 자리에서 가장 낮은 돌 하나가 시작됩니다', 'The lowest stone of all starts right here.', 'ここから、いちばん低い石がひとつ始まります。', '这里，会从最低的一块石头开始。'],
    ['empty.found', '오늘은 아직 아무도 마음을 놓지 않았어요', 'No one has left a heart here yet today', '今日はまだ、誰の心も置かれていません', '今天还没有人放下心事'],
    ['empty.stream', '아직 세계는 조용합니다 · 첫 마음을 남겨 보세요', 'The world is still quiet · leave the first heart', '世界はまだ静かです · 最初の心を残してみてください', '世界还很安静 · 留下第一份心事吧'],
    ['empty.hill', '아직 이 언덕에는 돌이 없습니다', 'No stones on this hill yet', 'この丘にはまだ石がありません', '这座山丘还没有石头'],
    ['empty.history', '아직 쌓인 기록이 없습니다', 'No record has gathered yet', 'まだ積み重ねの記録はありません', '还没有累积的记录'],
    ['empty.historySub', '첫 돌을 놓으면 여기서부터 자라기 시작합니다', 'Place the first stone and it starts growing here', '最初の石を置けば、ここから育ち始めます', '放下第一块石头，就会从这里开始生长'],
    ['empty.milestone', '아직 완성된 층이 없습니다. 1,000개마다 한 층이 닫힙니다.', 'No floor has closed yet. One closes every 1,000 stones.', 'まだ完成した層はありません。1,000個ごとに一層が閉じます。', '还没有完成的楼层。每 1,000 块石头合上一层。'],
    ['empty.strata', '첫 돌이 놓이면 층의 단면이 여기에 그려집니다', 'Once the first stone rests, the floor core is drawn here', '最初の石が載ると、層の断面がここに描かれます', '第一块石头放下后，这里的楼层剖面会显现'],
    ['city.world', '세계 어딘가', 'somewhere in the world', '世界のどこか', '世界某处'],
    ['net.offline', '지금은 서버에 닿지 않아 읽기만 됩니다. 잠시 뒤 다시 시도해 주세요.', 'The server is out of reach for now, so this is read-only. Please try again in a moment.', 'いまサーバーに届かないため、読み取りのみです。しばらくしてからもう一度お試しください。', '现在联系不上服务器，只能查看。请稍后再试。'],
    ['net.fail', '잠시 후 다시 시도해 주세요.', 'Please try again in a moment.', 'しばらくしてからもう一度お試しください。', '请稍后再试。'],
    ['place.sending', '놓는 중…', 'Placing…', '載せています…', '正在放下…'],
    ['place.fail', '돌을 놓지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'The stone could not be placed. Please try again in a moment.', '石を載せられませんでした。しばらくしてからもう一度お試しください。', '石头没能放下。请稍后再试。'],
    ['limit.already', '오늘의 돌은 이미 놓았습니다. 다음 돌은 {t}에 놓을 수 있어요.', 'You have already placed today’s stone. The next one opens at {t}.', '今日の石はもう置きました。次の石は {t} に置けます。', '今天的石头已经放下了。下一块可以在 {t} 放下。'],
    ['offer.fail', '징표를 남기지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'The mark could not be left. Please try again in a moment.', 'しるしを残せませんでした。しばらくしてからもう一度お試しください。', '记号没能留下。请稍后再试。'],
    ['sheet.pubFixed', '공개 범위는 놓을 때 정해집니다', 'Who can see it is chosen when you place it', '公開範囲は載せるときに決まります', '公开范围在放下时决定'],
    ['say.toastStored', '한 마디가 보관되었습니다', 'Your word has been kept', 'ひとことが保管されました', '你的话已保存'],
    ['say.doneSubServer', '고맙습니다. 남긴 말은 서버에 보관했습니다.', 'Thank you. Your word is kept on the server.', 'ありがとうございます。残した言葉はサーバーに保管しました。', '谢谢你。你的话已保存在服务器上。'],
    ['say.doneSubLocal', '고맙습니다. 남긴 말은 이 기기에 보관했습니다.', 'Thank you. What you left is kept on this device.', 'ありがとうございます。残した言葉はこの端末に保管しました。', '谢谢你。写下的话已保存在这台设备上。'],

    ['floor.first.title', '첫 층이 완성되었습니다', 'The first floor is complete', '最初の層が完成しました', '第一层完成了'],
    ['floor.first.sub', '1,000개의 마음이 모여 탑의 첫 층이 되었습니다', 'One thousand hearts have become the first floor of the cairn', '1,000の心が集まり、石塔の最初の層になりました', '一千份心事汇成了石塔的第一层'],
    ['floor.small.title', '{n}층이 완성되었습니다', 'Floor {n} is complete', '{n}層が完成しました', '第 {n} 层完成了'],
    ['floor.small.sub', '탑이 한 층 더 자랐습니다. 여기까지 함께 쌓았습니다.', 'The cairn grew one floor more. We built this far together.', '石塔がまた一層伸びました。ここまで一緒に積みました。', '石塔又长高了一层。我们一同垒到了这里。'],
    ['floor.ten.title', '{n}층이 완성되었습니다', 'Floor {n} is complete', '{n}層が完成しました', '第 {n} 层完成了'],
    ['floor.ten.sub', '열 층의 마음이 한자리에 모였습니다. 오래 쌓인 시간이 여기까지 왔습니다.', 'Ten floors of hearts have gathered in one place. A long time of stacking has come this far.', '十層の心が一か所に集まりました。長く積んだ時間がここまで来ました。', '十层的心事聚在一处。漫长累积的时间走到了这里。'],
    ['floor.high.title', '{n}층이 완성되었습니다', 'Floor {n} is complete', '{n}層が完成しました', '第 {n} 层完成了'],
    ['floor.high.sub', '탑이 {n}층에 닿았습니다. 이 높이는 하루아침에 오지 않았습니다.', 'The cairn has reached floor {n}. A height like this does not come in a day.', '石塔が{n}層に届きました。この高さは一日では来ません。', '石塔抵达了第 {n} 层。这样的高度不是一天得来的。'],
    ['floor.hundred.title', '{n}층이 완성되었습니다', 'Floor {n} is complete', '{n}層が完成しました', '第 {n} 层完成了'],
    ['floor.hundred.sub', '{n}층의 탑이 되었습니다. 이름 없이도 여기까지 쌓였습니다.', 'A hundred floors and more. It was built this high without a single name.', '{n}層の塔になりました。名前もなしに、ここまで積まれました。', '成了一座 {n} 层之塔。没有名字，也垒到了这里。'],
    ['floor.card.eyebrow', 'WHILE YOU WERE AWAY', 'WHILE YOU WERE AWAY', '来なかったあいだに', '你不在的时候'],
    ['floor.card.title', '다시 오는 사이, 탑이 자랐습니다', 'While you were away, the cairn grew', '来ないあいだに、石塔は育っていました', '你没来的这段日子，石塔又长高了'],
    ['floor.card.sub', '새로 완성된 층 · {list}', 'New floors closed · {list}', '新しく完成した層 · {list}', '新完成的楼层 · {list}'],
    ['floor.card.close', '보러 가기', 'Go and see', '見に行く', '去看看'],

    /* ---------- 10 돌멍 모드 · stillness ---------- */
    ['still.enter', '돌멍', 'Stillness', '石まどろみ', '望石放空'],
    ['still.enterEn', 'STILLNESS', 'STILLNESS', 'STILLNESS', 'STILLNESS'],
    ['still.enterAria', '돌멍 모드 열기', 'Open Stillness mode', '石まどろみモードを開く', '打开望石放空模式'],
    ['still.name', '돌멍', 'Stillness', '石まどろみ', '望石放空'],
    ['still.paneAria', '돌멍 모드', 'Stillness mode', '石まどろみモード', '望石放空模式'],
    ['still.exit', '나가기', 'Leave', '出る', '离开'],
    ['still.close', '닫기', 'Close', '閉じる', '关闭'],
    ['still.mixer', '자연 소리', 'Nature sounds', '自然の音', '自然之声'],
    ['still.free', '자유', 'Free', '自由', '自由'],
    ['still.start', '시작', 'Start', 'はじめる', '开始'],
    ['still.pause', '잠시 멈춤', 'Pause', '一時停止', '暂停'],
    ['still.resume', '이어서', 'Resume', 'つづける', '继续'],
    ['still.restart', '다시 시작', 'Again', 'もう一度', '再来'],
    ['still.done', '여기까지 충분해요', 'That is enough for now', 'ここまでで十分です', '到这里就够了'],
    ['still.line', '숨을 고르면, 빛도 천천히 옮겨 갑니다', 'Breathe once, and the light moves a little slower', '息を整えれば、光もゆっくり移ろいます', '调匀呼吸，光也会慢慢移动'],
    ['still.lineRun', '화면을 누르면 조작이 다시 나타납니다', 'Touch the screen and the controls come back', '画面を触れると操作がまた現れます', '轻触屏幕，操作会再次出现'],
    ['still.dialAria', '돌멍 타이머 시작·멈춤', 'Start or pause the stillness timer', '石まどろみタイマーの開始・停止', '开始或暂停放空计时'],
    ['still.dursAria', '돌멍 시간 고르기', 'Choose a stillness length', '石まどろみの長さを選ぶ', '选择放空时长'],
    ['still.mute', '모두 끄기', 'Silence all', 'すべて消す', '全部静音'],
    ['still.unmute', '다시 켜기', 'Sound back on', 'もう一度鳴らす', '恢复声音'],
    ['still.mixNote', '슬라이더를 움직이면 그 소리가 천천히 깊어집니다. 소리는 화면을 처음 누를 때 열립니다.', 'Move a slider and that sound deepens slowly. Sound opens on your first touch of the screen.', 'スライダーを動かすと、その音がゆっくり深まります。音は画面を最初に触れたときに開きます。', '滑动滑块，那种声音会慢慢变深。声音会在你第一次触碰屏幕时打开。'],
    ['still.liveDone', '돌멍이 끝났습니다. 종이 한 번 울렸습니다.', 'Stillness is complete. The bowl rang once.', '石まどろみが終わりました。鐘が一度鳴りました。', '放空结束，碗铃响了一次。'],
    ['mix.wind', '바람', 'Wind', '風', '风'],
    ['mix.rain', '빗소리', 'Rain', '雨音', '雨声'],
    ['mix.waves', '파도', 'Waves', '波', '海浪'],
    ['mix.night', '밤귀뚜라미 · 모닥불', 'Crickets · embers', '夜の虫・焚き火', '夜虫·篝火'],

    /* ---------- 11 홈 화면에 앱으로 추가 ---------- */
    ['pwa.open', '홈 화면에 앱으로 추가', 'Add to home screen', 'ホーム画面にアプリを追加', '添加到主屏幕'],
    ['pwa.foot', '홈 화면에 앱으로 추가', 'Add to home screen', 'ホーム画面にアプリを追加', '添加到主屏幕'],
    ['pwa.title', '홈 화면에 앱으로 추가', 'Add Hushstone to your home screen', 'Hushstone をホーム画面に追加', '把 Hushstone 添加到主屏幕'],
    ['pwa.crumb', 'HUSHSTONE AS AN APP', 'HUSHSTONE AS AN APP', 'HUSHSTONE AS AN APP', 'HUSHSTONE AS AN APP'],
    ['pwa.sub', '주소창도, 브라우저 탭도 없이. 돌멍 모드가 앱처럼 열립니다.', 'No address bar, no tabs. Stillness opens like an app.', 'アドレスバーもタブもなし。石まどろみがアプリのように開きます。', '没有地址栏，没有标签页，望石放空像应用一样打开。'],
    ['pwa.s1', 'Safari 아래쪽의 공유 버튼을 누릅니다', 'Tap the Share button at the bottom of Safari', 'Safari の下にある共有ボタンを押します', '点按 Safari 底部的分享按钮'],
    ['pwa.s1note', '네모에서 위로 화살표가 나온 버튼이에요. 아이패드는 화면 위쪽에 있습니다.', 'The square with an arrow pointing up. On iPad it sits at the top.', '四角から上向きの矢印が出たボタンです。iPad では画面上部にあります。', '就是方框里向上箭头那个按钮。iPad 上它在顶部。'],
    ['pwa.s2', '목록에서 ‘홈 화면에 추가’를 고르고 ‘추가’를 누릅니다', 'Choose “Add to Home Screen”, then “Add”', '一覧から「ホーム画面に追加」を選び、「追加」を押します', '在列表中选择“添加到主屏幕”，再点“添加”'],
    ['pwa.s2note', '그다음부터는 홈 화면의 Hushstone 아이콘으로 바로 열립니다.', 'After that, open it from the Hushstone icon on your home screen.', 'それからはホーム画面の Hushstone アイコンから直接開けます。', '之后从主屏幕的 Hushstone 图标直接打开。'],
    ['pwa.o1', '브라우저 오른쪽 위의 메뉴(⋮ 또는 ···)를 엽니다', 'Open the browser menu (⋮ or ···) at the top right', 'ブラウザ右上のメニュー（⋮ または ···）を開きます', '打开浏览器右上角的菜单（⋮ 或 ···）'],
    ['pwa.o1note', '주소창 오른쪽에 설치 아이콘이 보이면 그것을 눌러도 됩니다.', 'If an install icon shows at the right of the address bar, you can tap that instead.', 'アドレスバーの右にインストールのアイコンが出ていれば、それを押してもかまいません。', '地址栏右侧若有安装图标，点它也可以。'],
    ['pwa.o2', '‘앱 설치’ 또는 ‘홈 화면에 추가’를 고릅니다', 'Choose “Install app” or “Add to Home screen”', '「アプリをインストール」または「ホーム画面に追加」を選びます', '选择“安装应用”或“添加到主屏幕”'],
    ['pwa.o2note', '한 번 설치하면 주소창 없이 전체 화면으로 열립니다.', 'Once installed, it opens full screen without an address bar.', '一度インストールすれば、アドレスバーなしの全画面で開きます。', '安装一次后，就会以无地址栏的全屏打开。'],
    ['pwa.installed', '이미 앱으로 열려 있어요. 홈 화면의 아이콘으로 언제든 다시 열 수 있습니다.', 'You are already in the app. Open it again any time from your home screen icon.', 'すでにアプリとして開いています。ホーム画面のアイコンからいつでも開けます。', '已经在应用中打开了。随时可以从主屏幕图标再次打开。'],
    ['pwa.native', '앱 설치', 'Install app', 'アプリをインストール', '安装应用'],
    ['pwa.got', '알겠어요', 'Got it', 'わかりました', '知道了'],
    ['pwa.note', '앱으로 열면 정적 파일이 기기에 저장되어, 비행기 모드에서도 돌탑과 돌멍 모드가 열립니다. 돌을 놓는 일만 서버로 갑니다.', 'Installed, the pages stay on your device, so the cairn and Stillness open even in airplane mode. Only placing a stone goes to the server.', 'アプリとして開くと静的ファイルが端末に保存され、機内モードでも石塔と石まどろみが開きます。石を載せることだけがサーバーへ行きます。', '作为应用打开后，页面会保存在设备上，飞行模式下也能打开石塔和望石放空。只有放下石头需要联网。'],
    ['pwa.installedNow', '홈 화면에 추가되었습니다', 'Added to your home screen', 'ホーム画面に追加しました', '已添加到主屏幕'],
    ['pwa.offline', '이제 오프라인에서도 열립니다', 'Now it opens offline too', 'これでオフラインでも開きます', '现在离线也能打开'],

    /* ---------- validation ---------- */
    ['chk.empty', '마음을 한 줄 남겨 주세요.', 'Leave a line of heart.', '心を一行残してください。', '请留下一行心事。'],
    ['chk.bad', '쓸 수 없는 표현이 들어 있어요. 마음을 조금 다듬어 주세요.', 'That word cannot be used here. Please soften it a little.', '使えない言葉が入っています。少し言葉を選んでください。', '里面有不能用的词，请稍微换个说法。'],
    ['chk.rrn', '주민등록번호로 보이는 숫자는 남길 수 없어요.', 'Numbers that look like an ID cannot be left.', '身分証番号らしき数字は残せません。', '看起来像身份证号的数字不能留下。'],
    ['chk.phone', '전화번호로 보이는 숫자는 남길 수 없어요.', 'Numbers that look like a phone number cannot be left.', '電話番号らしき数字は残せません。', '看起来像电话号码的数字不能留下。'],
    ['chk.email', '이메일 주소는 남길 수 없어요.', 'Email addresses cannot be left.', 'メールアドレスは残せません。', '不能留下邮箱地址。'],
    ['chk.url', '링크는 남길 수 없어요.', 'Links cannot be left.', 'リンクは残せません。', '不能留下链接。'],
    ['chk.handle', '계정 이름(@)은 남길 수 없어요.', 'Account names (@) cannot be left.', 'アカウント名（@）は残せません。', '不能留下账号名（@）。'],
    ['chk.repeat', '같은 글자가 너무 많이 반복돼요.', 'The same character repeats too much.', '同じ文字が繰り返されすぎています。', '相同的字重复得太多了。'],
    ['chk.digits', '숫자만으로는 남길 수 없어요.', 'Digits alone cannot be left.', '数字だけでは残せません。', '不能只写数字。'],

    /* ---------- misc ---------- */
    ['confirm.cancel', '취소', 'Cancel', 'キャンセル', '取消'],
    ['confirm.ok', '확인', 'OK', 'OK', '确认'],
    ['ago.sec', '{n}초 전', '{n}s ago', '{n}秒前', '{n} 秒前'],
    ['ago.min', '{n}분 전', '{n}m ago', '{n}分前', '{n} 分钟前'],
    ['ago.hour', '{n}시간 전', '{n}h ago', '{n}時間前', '{n} 小时前'],
    ['ago.day', '{n}일 전', '{n}d ago', '{n}日前', '{n} 天前'],
    ['date.weekday', '{w}요일', '{w}', '{w}曜日', '周{w}'],

    /* ---------- stones ---------- */
    ['stone.pebble', '몽돌', 'Pebble', '丸石', '鹅卵石'],
    ['stone.basalt', '현무암', 'Basalt', '玄武岩', '玄武岩'],
    ['stone.jade', '백옥석', 'Jade', '白玉', '白玉石'],
    ['stone.moss', '이끼돌', 'Moss stone', '苔石', '苔石'],
    ['stone.amethyst', '자수정', 'Amethyst', '紫水晶', '紫水晶'],
    ['stone.chert', '홍옥', 'Chert', '紅玉', '红玉'],
    ['stone.slate', '청석', 'Slate', '青石', '青石'],
    ['stone.sandstone', '금사암', 'Sandstone', '金砂岩', '金砂岩'],
    ['stone.pebble.note', '강가에서 오래 굴러 둥글어진 돌', 'A stone rounded by years in a river', '川で長く転がって丸くなった石', '在河边滚了很久才变圆的石头'],
    ['stone.basalt.note', '검고 숨구멍이 많은 화산의 돌', 'A dark volcanic stone full of small holes', '黒く、穴の多い火山の石', '黑色、布满气孔的火山石'],
    ['stone.jade.note', '우유처럼 뿌옇고 매끄러운 돌', 'A stone smooth as milky glass', '牛乳のように濁って、なめらかな石', '像牛奶一样浑白光滑的石头'],
    ['stone.moss.note', '이끼가 앉아 초록이 된 돌', 'A stone gone green with moss', '苔が住みついて緑になった石', '生了苔、变成绿色的石头'],
    ['stone.amethyst.note', '보랏빛 결정이 모인 돌', 'A stone of gathered violet crystals', '紫の結晶が集まった石', '紫色晶体聚在一起的石头'],
    ['stone.chert.note', '붉은 기가 도는 단단한 돌', 'A hard stone with a red cast', '赤みを帯びた硬い石', '带一点红、很硬的石头'],
    ['stone.slate.note', '푸른 회색으로 층이 진 돌', 'A bluish grey stone in thin layers', '青灰色に層をなす石', '青灰色、一层层的石头'],
    ['stone.sandstone.note', '모래가 굳어 금빛이 된 돌', 'Sand pressed hard until it turned gold', '砂が固まり、金色になった石', '砂子结硬后变成金色的石头'],

    /* ---------- hills ---------- */
    ['hill.star.name', '별의 언덕', 'Hill of Stars', '星の丘', '星之丘'],
    ['hill.star.tag', 'REMEMBRANCE', 'REMEMBRANCE', '追悼', '追思'],
    ['hill.star.short', '별', 'stars', '星', '星'],
    ['hill.star.copy', '떠난 사람 곁에 남겨 두는 자리.', 'A place kept beside someone who has gone.', '去った人のそばに残しておく場所。', '留在一个已经离开的人身边的位置。'],
    ['hill.star.motto', 'for what remains', 'for what remains', '残るもののために', '为了留下来的'],
    ['hill.star.weather', '반딧불', 'fireflies', '蛍', '萤火'],
    ['hill.star.place', '밤하늘 아래 산 정상 능선', 'a summit ridge under the night sky', '夜空の下の山の稜線', '夜空之下的山脊'],
    ['hill.wish.name', '소원의 언덕', 'Hill of Wishes', '願いの丘', '愿之丘'],
    ['hill.wish.tag', 'WISHES', 'WISHES', '願い', '心愿'],
    ['hill.wish.short', '소원', 'wishes', '願い', '心愿'],
    ['hill.wish.copy', '아직 오지 않은 날을 위해 빕니다.', 'For days that have not come yet.', 'まだ来ない日のために願います。', '为还没到来的日子许愿。'],
    ['hill.wish.motto', 'for the days to come', 'for the days to come', 'これからの日のために', '为了往后的日子'],
    ['hill.wish.weather', '빛입자', 'light motes', '光の粒', '光尘'],
    ['hill.wish.place', '여명이 내려앉는 능선', 'a ridge where dawn settles', '夜明けが降りる稜線', '黎明落下的山脊'],
    ['hill.empty.name', '비움의 언덕', 'Hill of Solace', '空の丘', '放下之丘'],
    ['hill.empty.tag', 'SOLACE', 'SOLACE', '慰め', '放下'],
    ['hill.empty.short', '비움', 'solace', '空', '放下'],
    ['hill.empty.copy', '아무것도 묻지 않는 밤.', 'A night that asks nothing.', '何も訊かない夜。', '什么都不问的夜。'],
    ['hill.empty.motto', 'for the quiet hours', 'for the quiet hours', '静かな時間のために', '为了安静的时刻'],
    ['hill.empty.weather', '안개', 'mist', '霧', '雾'],
    ['hill.empty.place', '블루아워의 몽돌 해변', 'a pebble beach at the blue hour', 'ブルーアワーの丸石の浜', '蓝色时刻的卵石海滩'],
    ['hill.love.name', '사랑의 언덕', 'Hill of Bonds', '愛の丘', '爱之丘'],
    ['hill.love.tag', 'BONDS', 'BONDS', '絆', '羁绊'],
    ['hill.love.short', '사랑', 'bonds', '愛', '爱'],
    ['hill.love.copy', '누군가의 이름과 함께 놓이는 돌.', 'A stone placed with someone’s name.', '誰かの名前といっしょに置かれる石。', '和一个名字一起放下的石头。'],
    ['hill.love.motto', 'for the ones we keep', 'for the ones we keep', '手放さない人のために', '为了留在心上的人'],
    ['hill.love.weather', '꽃잎', 'petals', '花びら', '花瓣'],
    ['hill.love.place', '노을빛이 드는 숲길', 'a forest path in evening light', '夕暮れの光が入る森の道', '落着夕光的林间小路'],
    /* ---------- Hushstone collection · monetization ---------- */
    ['nav.collection', '컬렉션', 'Collection', 'コレクション', '收藏'],
    ['foot.privacy', '개인정보처리방침', 'Privacy', 'プライバシー', '隐私政策'],
    ['nav.settings', '설정', 'Settings', '設定', '设置'],

    ['stone.geode', '자수정 원석', 'Amethyst geode', '紫水晶の原石', '紫水晶原石'],
    ['stone.obsidian', '별빛 흑요석', 'Starlight obsidian', '星明かりの黒曜石', '星光黑曜石'],
    ['stone.celadon', '청자 옥돌', 'Celadon jade', '青磁の玉', '青瓷玉'],
    ['stone.gilded', '금박 백옥석', 'Gilded jade', '金箔の白玉', '金箔白玉'],
    ['stone.geode.note', '보랏빛 결정이 안쪽에서 빛나는 돌', 'A stone whose violet crystals glow within', '紫の結晶が内側で光る石', '紫色晶体在内部发亮的石头'],
    ['stone.obsidian.note', '밤하늘을 머금은 듯 검고 반짝이는 돌', 'Black and glinting, as if it held a night sky', '夜空を抱いたように黒く光る石', '像含着夜空一样乌黑发亮的石头'],
    ['stone.celadon.note', '고려 청자빛이 도는 매끈한 돌', 'A smooth stone in Goryeo celadon green', '高麗青磁の色を帯びたなめらかな石', '带高丽青瓷色的光滑石头'],
    ['stone.gilded.note', '금빛 가루가 잔잔히 내려앉은 흰 돌', 'A white stone dusted with gold', '金の粉が静かに降りた白い石', '落着金粉的白石'],

    ['mix.temple', '사찰 풍경 · 싱잉볼', 'Temple chime · bowl', '寺院の風鈴・シンギングボール', '寺院风铃·颂钵'],
    ['mix.forestrain', '깊은 숲 소나기', 'Deep forest rain', '深い森の通り雨', '深林阵雨'],
    ['mix.hearth', '새벽 벽난로', 'Dawn fireplace', '夜明けの暖炉', '黎明壁炉'],
    ['mix.deepsea', '심해 물결', 'Deep sea swell', '深海のうねり', '深海涌动'],
    ['still.pro', 'PRO', 'PRO', 'PRO', 'PRO'],
    ['still.premium', '프리미엄 사운드', 'Premium sound', 'プレミアムサウンド', '高级音效'],
    ['still.locked', '상점에서 열기', 'Open in shop', 'ショップで開く', '在商店开启'],

    ['shop.crumb', 'HUSHSTONE COLLECTION', 'HUSHSTONE COLLECTION', 'HUSHSTONE COLLECTION', 'HUSHSTONE COLLECTION'],
    ['shop.title', 'Hushstone 컬렉션', 'The Hushstone collection', 'Hushstone コレクション', 'Hushstone 收藏'],
    ['shop.sub', '소리를 더 깊게, 돌을 더 오래. 한 번 사면 이 기기에서 계속 쓸 수 있습니다.', 'Deeper sound, stones that stay. Buy once and keep them on this device.', '音をより深く、石をより長く。一度買えばこの端末で使い続けられます。', '让声音更深，让石头更久。一次购买，在这台设备上一直可用。'],
    ['shop.close', '닫기', 'Close', '閉じる', '关闭'],
    ['shop.owned', '보유 중', 'Owned', '所持中', '已拥有'],
    ['shop.buy', '구매', 'Buy', '購入', '购买'],
    ['shop.open', '열기', 'Open', '開く', '打开'],
    ['shop.soundsTitle', '프리미엄 사운드 4종', 'Four premium sounds', 'プレミアムサウンド4種', '四种高级音效'],
    ['shop.soundsSub', '사찰 풍경·싱잉볼, 깊은 숲 소나기, 새벽 벽난로, 심해 물결', 'Temple chime and bowl, deep forest rain, dawn fireplace, deep-sea swell', '寺院の風鈴とシンギングボール、深い森の通り雨、夜明けの暖炉、深海のうねり', '寺院风铃与颂钵、深林阵雨、黎明壁炉、深海涌动'],
    ['shop.stonesTitle', '특별한 돌 4종', 'Four special stones', '特別な石4種', '四种特别石头'],
    ['shop.stonesSub', '자수정 원석, 별빛 흑요석, 청자 옥돌, 금박 백옥석', 'Amethyst geode, starlight obsidian, celadon jade, gilded jade', '紫水晶の原石、星明かりの黒曜石、青磁の玉、金箔の白玉', '紫水晶原石、星光黑曜石、青瓷玉、金箔白玉'],
    ['shop.passTitle', '올인원 패스', 'All-in-one pass', 'オールインパス', '全能通行证'],
    ['shop.passSub', '프리미엄 사운드 4종과 특별한 돌 4종을 한 번에', 'All four premium sounds and all four special stones at once', 'プレミアムサウンド4種と特別な石4種をまとめて', '四种高级音效与四种特别石头一次拥有'],
    ['shop.passBadge', '가장 이득', 'Best value', 'いちばん得', '最划算'],
    ['shop.each', '단품', 'Single', '単品', '单件'],
    ['shop.buySounds', '사운드팩 · {p}', 'Sound pack · {p}', 'サウンドパック · {p}', '音效包 · {p}'],
    ['shop.buyStones', '돌 컬렉션 · {p}', 'Stone collection · {p}', '石コレクション · {p}', '石头收藏 · {p}'],
    ['shop.buyPass', '패스 · {p}', 'Pass · {p}', 'パス · {p}', '通行证 · {p}'],
    ['shop.preview', '미리 듣기', 'Preview', '試聴', '试听'],
    ['shop.previewStop', '멈추기', 'Stop', '止める', '停止'],
    ['shop.adSound', '광고 한 편 보고 24시간 열기', 'Watch one ad, open for 24 hours', '広告を1本見て24時間開く', '看一则广告，开启24小时'],
    ['shop.adStone', '광고 한 편 보고 오늘 1회 체험', 'Watch one ad, try one today', '広告を1本見て今日1回体験', '看一则广告，今天体验一次'],
    ['shop.adNote', '광고는 스스로 누를 때만 재생됩니다. 돌멍 모드에서는 광고가 없습니다.', 'Ads play only when you tap. There are no ads in Stillness.', '広告は自分で押したときだけ流れます。石まどろみモードに広告はありません。', '只有你自己点击时才会播放广告。放空模式里没有广告。'],
    ['shop.testMode', '테스트 모드 · 실제 결제가 이루어지지 않습니다', 'Test mode · no real payment is made', 'テストモード · 実際の決済は行われません', '测试模式 · 不会发生真实付款'],
    ['shop.testConfirm', '테스트 구매로 열겠습니다: {p}\n실제 결제는 되지 않습니다.', 'Open with a test purchase: {p}\nNo real payment is made.', 'テスト購入で開きます: {p}\n実際の決済は行われません。', '以测试购买开启：{p}\n不会发生真实付款。'],
    ['shop.nativeOnly', '구매는 앱에서 할 수 있어요. 지금은 미리 보기입니다.', 'Buying happens in the app. This is a preview.', '購入はアプリでできます。いまはプレビューです。', '购买可以在 App 里完成。现在是预览。'],
    ['shop.soldDone', '열렸습니다. 이제 쓸 수 있어요.', 'It is open. You can use it now.', '開きました。もう使えます。', '已开启，现在可以使用了。'],
    ['shop.fail', '결제를 마치지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'The purchase did not finish. Please try again in a moment.', '購入を完了できませんでした。しばらくしてからお試しください。', '没能完成购买。请稍后再试。'],
    ['shop.adFail', '광고를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'The ad could not be loaded. Please try again in a moment.', '広告を読み込めませんでした。しばらくしてからお試しください。', '广告载入失败。请稍后再试。'],
    ['shop.adSoundDone', '프리미엄 사운드가 24시간 열렸습니다', 'Premium sounds are open for 24 hours', 'プレミアムサウンドが24時間開きました', '高级音效已开启24小时'],
    ['shop.adStoneDone', '특별한 돌 1회 체험권을 받았습니다', 'You have one special stone to try', '特別な石を1回試せます', '已获得一次特别石头体验'],
    ['shop.trialSound', '체험 · {t}까지', 'Trial · until {t}', '体験 · {t}まで', '体验 · 至 {t}'],
    ['shop.trialStone', '오늘 1회 체험 남음', 'One trial left today', '今日あと1回体験できます', '今天还可体验一次'],
    ['shop.restore', '구매 복원', 'Restore purchases', '購入を復元', '恢复购买'],
    ['shop.restoreDone', '구매를 복원했습니다', 'Purchases restored', '購入を復元しました', '已恢复购买'],
    ['shop.restoreNone', '복원할 구매가 없습니다', 'Nothing to restore', '復元する購入はありません', '没有可恢复的购买'],
    ['shop.priceNote', '가격은 스토어에서 지역에 맞게 표시됩니다.', 'Prices are shown by the store for your region.', '価格はストアが地域に合わせて表示します。', '价格由商店按地区显示。'],
    ['shop.enter', '컬렉션 열기', 'Open the collection', 'コレクションを開く', '打开收藏'],
    ['shop.enterAria', 'Hushstone 컬렉션 열기', 'Open the Hushstone collection', 'Hushstone コレクションを開く', '打开 Hushstone 收藏'],
    ['shop.passOwned', '패스 보유 중 · 모든 컬렉션이 열려 있습니다', 'Pass owned · the whole collection is open', 'パス所持中 · すべてのコレクションが開いています', '已拥有通行证 · 全部收藏已开启'],
    ['shop.stonePackOwned', '특별한 돌 4종이 열려 있습니다', 'All four special stones are open', '特別な石4種が開いています', '四种特别石头已开启'],
    ['shop.soundPackOwned', '프리미엄 사운드 4종이 열려 있습니다', 'All four premium sounds are open', 'プレミアムサウンド4種が開いています', '四种高级音效已开启'],

    ['set.crumb', 'SETTINGS', 'SETTINGS', 'SETTINGS', 'SETTINGS'],
    ['set.title', '설정', 'Settings', '設定', '设置'],
    ['set.sub', '알림과 컬렉션, 이 기기에만 남는 것들', 'Notifications and your collection, kept on this device', '通知とコレクション、この端末だけに残るもの', '通知与收藏，只留在这台设备上'],
    ['set.close', '닫기', 'Close', '閉じる', '关闭'],
    ['set.reminder', '매일 한 돌 알림', 'A daily stone reminder', '毎日ひとつの石の通知', '每日一石提醒'],
    ['set.reminderSub', '하루 한 번, 조용히 알려 드립니다. 기본 21:00.', 'Once a day, quietly. 21:00 by default.', '1日1回、静かに知らせます。既定は21:00。', '每天一次，安静提醒。默认 21:00。'],
    ['set.time', '시간', 'Time', '時刻', '时间'],
    ['set.on', '켜짐', 'On', 'オン', '开'],
    ['set.off', '꺼짐', 'Off', 'オフ', '关'],
    ['set.reminderSaved', '매일 {t}에 알려 드릴게요', 'I will remind you at {t} every day', '毎日 {t} にお知らせします', '每天 {t} 提醒你'],
    ['set.reminderOffDone', '알림을 껐습니다', 'The reminder is off', '通知をオフにしました', '已关闭提醒'],
    ['set.reminderDenied', '알림 권한이 꺼져 있어요. 휴대폰 설정에서 Hushstone 알림을 허용해 주세요.', 'Notifications are not allowed. Please allow Hushstone in your phone settings.', '通知が許可されていません。端末の設定で Hushstone の通知を許可してください。', '通知权限已关闭。请在手机设置中允许 Hushstone 通知。'],
    ['set.reminderWeb', '앱을 설치하면 매일 알림을 받을 수 있어요.', 'Install the app to receive the daily reminder.', 'アプリにすると毎日通知を受け取れます。', '安装 App 后即可收到每日提醒。'],
    ['set.ads', '광장 배너', 'Plaza banner', '広場のバナー', '广场横幅'],
    ['set.adsSub', '광장과 기록 아래에만 조용히 보입니다. 돌멍 모드에는 광고가 없습니다.', 'A quiet strip only under the plaza and history. No ads in Stillness.', '広場と記録の下だけに静かに表示されます。石まどろみに広告はありません。', '只在广场和记录下方安静显示。放空模式没有广告。'],
    ['set.collection', 'Hushstone 컬렉션', 'The Hushstone collection', 'Hushstone コレクション', 'Hushstone 收藏'],
    ['set.collectionSub', '프리미엄 사운드와 특별한 돌', 'Premium sounds and special stones', 'プレミアムサウンドと特別な石', '高级音效与特别石头'],
    ['set.lang', '언어', 'Language', '言語', '语言'],
    ['set.about', 'Hushstone 앱', 'Hushstone app', 'Hushstone アプリ', 'Hushstone App'],
    ['set.version', '버전 {v}', 'Version {v}', 'バージョン {v}', '版本 {v}'],
    ['set.nativeNote', '하루 한 개, 이름 없이. 알림과 결제는 이 기기에서만.', 'One a day, without a name. Notifications and purchases stay on this device.', '1日ひとつ、名前もなく。通知と購入はこの端末だけに。', '每天一个，不署名。通知与购买只留在这台设备。'],

    ['notif.title', '돌 하나 놓을 시간', 'Time for one stone', '石をひとつ置く時間', '该放一块石头了'],
    ['notif.body', '오늘의 마음을 세 단어로 남겨 보세요.', 'Leave the heart of today in three words.', '今日の心を三つの言葉で残してみてください。', '把今天的心情写成三个词吧。'],

    ['place.stoneLocked', '특별한 돌 · 상점', 'Special stone · Shop', '特別な石 · ショップ', '特别石头 · 商店'],
    ['place.trialLeft', '체험 1회 남음', 'One trial left', '体験あと1回', '还可体验一次'],
    ['place.lockedToast', '이 돌은 상점에서 열 수 있어요', 'This stone opens in the shop', 'この石はショップで開けます', '这块石头可以在商店开启'],
    ['place.fallback', '서버에 아직 이 돌이 없어 기본 재질로 놓았습니다', 'The server does not know this stone yet, so it was placed as its base stone', 'サーバーにまだこの石がないため、基本の材質で置きました', '服务器还没有这块石头，已用基础材质放下'],

    ['ad.simTitle', '광고를 준비하고 있어요', 'Preparing the ad', '広告を準備しています', '正在准备广告'],
    ['ad.simBody', '실제 앱에서는 Google AdMob 보상형 광고가 재생됩니다. 여기서는 3초 뒤 보상이 지급됩니다.', 'In the real app a Google AdMob rewarded ad plays here. In this preview the reward arrives after three seconds.', '実際のアプリでは Google AdMob のリワード広告が流れます。ここでは3秒後に報酬が届きます。', '在真实 App 里会播放 Google AdMob 激励广告；这里 3 秒后发放奖励。'],
    ['ad.simNote', '미리보기 화면 · 실제 광고가 아닙니다', 'Preview · not a real ad', 'プレビュー画面 · 実際の広告ではありません', '预览画面 · 并非真实广告'],
    ['ad.demoTag', '테스트 광고', 'Test ad', 'テスト広告', '测试广告'],

  ];

  /* ---------- build ---------- */
  const D = { ko: {}, en: {}, ja: {}, zh: {} };
  const MISSING = [];
  ROWS.forEach(r => {
    ['ko', 'en', 'ja', 'zh'].forEach((l, i) => {
      const v = r[i + 1];
      if (typeof v !== 'string') MISSING.push(l + ':' + r[0]);
      else D[l][r[0]] = v;
    });
  });

  let lang = 'ko';

  function normalize(code) {
    const c = String(code || '').toLowerCase();
    if (c.startsWith('ko')) return 'ko';
    if (c.startsWith('ja')) return 'ja';
    if (c.startsWith('zh')) return 'zh';
    return 'en';
  }
  function detected() {
    let q = null;
    try { q = new URLSearchParams(location.search).get('lang'); } catch (e) { q = null; }
    if (q && /^(ko|en|ja|zh)/i.test(q)) {
      const n = normalize(q);
      try { localStorage.setItem(LS_KEY, n); } catch (e) { /* private mode */ }
      return n;
    }
    let saved = null;
    try { saved = localStorage.getItem(LS_KEY); } catch (e) { /* private mode */ }
    if (saved && LANGS.indexOf(saved) >= 0) return saved;
    const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'en'];
    for (const l of list) {
      const n = normalize(l);
      if (n !== 'en' || String(l).toLowerCase().startsWith('en')) return n;
    }
    return 'en';
  }

  function t(key, vars) {
    let s = D[lang][key];
    if (s == null) s = D.ko[key];
    if (s == null) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return s;
  }

  /* apply every marked node under root */
  function apply(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    scope.querySelectorAll('[data-i18n-html]').forEach(el => {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    scope.querySelectorAll('[data-i18n-ph]').forEach(el => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
    });
    scope.querySelectorAll('[data-i18n-aria]').forEach(el => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });
    scope.querySelectorAll('[data-i18n-alt]').forEach(el => {
      el.setAttribute('alt', t(el.getAttribute('data-i18n-alt')));
    });
  }

  function applyMeta() {
    document.title = t('meta.title');
    const set = (sel, attr, val) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, val); };
    set('meta[name="description"]', 'content', t('meta.desc'));
    set('meta[property="og:title"]', 'content', t('meta.title'));
    set('meta[property="og:description"]', 'content', t('meta.ogDesc'));
    set('meta[name="twitter:title"]', 'content', t('meta.title'));
    set('meta[name="twitter:description"]', 'content', t('meta.ogDesc'));
    const lg = document.querySelector('meta[property="og:locale"]');
    if (lg) lg.setAttribute('content', { ko: 'ko_KR', en: 'en_US', ja: 'ja_JP', zh: 'zh_CN' }[lang]);
  }

  function setLang(code, opts) {
    lang = LANGS.indexOf(code) >= 0 ? code : 'en';
    document.documentElement.setAttribute('lang', HTML_LANG[lang]);
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
    applyMeta();
    apply(document);
    document.querySelectorAll('[data-lang]').forEach(b => {
      const on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('is-on', on);
      if (b.getAttribute('role') === 'option') b.setAttribute('aria-selected', String(on));
    });
    const now = document.getElementById('langNow');
    if (now) now.textContent = SHORT[lang];
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
    if (opts && opts.silent) return lang;
    return lang;
  }

  /* number word for the floor headline */
  const NUMERALS = {
    ko: ['한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'],
    en: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
    ja: ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'],
    zh: ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
  };
  function numeral(n) {
    const a = NUMERALS[lang] || NUMERALS.en;
    return a[Math.min(a.length - 1, Math.max(0, n - 1))];
  }

  const MONTHS = {
    ko: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    ja: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    zh: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
  };
  const WEEK_MON = {
    ko: ['월', '화', '수', '목', '금', '토', '일'],
    en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    ja: ['月', '火', '水', '木', '金', '土', '日'],
    zh: ['一', '二', '三', '四', '五', '六', '日']
  };
  const WEEK_SUN = {
    ko: ['일', '월', '화', '수', '목', '금', '토'],
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    ja: ['日', '月', '火', '水', '木', '金', '土'],
    zh: ['日', '一', '二', '三', '四', '五', '六']
  };

  function monthName(m) { return (MONTHS[lang] || MONTHS.en)[m]; }
  function weekNames(sundayFirst) { return (sundayFirst ? WEEK_SUN : WEEK_MON)[lang] || WEEK_MON.en; }
  function weekday(d) { return weekNames(true)[d.getDay()]; }

  function num(n) { return Number(n).toLocaleString('en-US'); }

  function fmtDate(ts, withTime) {
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    let s;
    if (lang === 'en') s = monthName(d.getMonth()) + ' ' + d.getDate() + ', ' + d.getFullYear();
    else s = d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
    return withTime ? s + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : s;
  }
  function fmtDay(ts) {
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    return lang === 'en' ? monthName(d.getMonth()) + ' ' + d.getDate() : pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }
  function timeAgo(ts) {
    const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return t('ago.sec', { n: s });
    if (s < 3600) return t('ago.min', { n: Math.floor(s / 60) });
    if (s < 86400) return t('ago.hour', { n: Math.floor(s / 3600) });
    return t('ago.day', { n: Math.floor(s / 86400) });
  }

  lang = detected();

  return {
    LANGS, SHORT, NATIVE, t, apply, applyMeta, setLang, num, numeral,
    monthName, weekNames, weekday, fmtDate, fmtDay, timeAgo, normalize, detected,
    get lang() { return lang; },
    missing: MISSING,
    has: k => !!D.ko[k]
  };
})();

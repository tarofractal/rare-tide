// Weights describe the assumed distribution among valid answers, before normalization.
// Add a new scoring revision instead of changing the published data for an existing day.
const answer = (name, weight, ...aliases) => ({ name, weight, aliases });
const question = (id, prompt, answers, affixes = {}) => ({ id, prompt, answers, affixes });
const prefecture = (name, reading, weight) => answer(name + '県', weight, name, reading, reading + 'けん');
const prefectures = rows => rows.map(row => prefecture(...row));

const mountains = question('mountain-prefecture', '名前に「山」が入る日本の都道府県を1つ答えよ。', prefectures([
  ['山梨', 'やまなし', 30], ['山形', 'やまがた', 25], ['山口', 'やまぐち', 20],
  ['富山', 'とやま', 15], ['岡山', 'おかやま', 8], ['和歌山', 'わかやま', 2]
]));

const inland = question('landlocked-prefecture', '海に面していない日本の都道府県を1つ答えよ。', prefectures([
  ['長野', 'ながの', 29], ['群馬', 'ぐんま', 17], ['栃木', 'とちぎ', 13], ['埼玉', 'さいたま', 14],
  ['山梨', 'やまなし', 12], ['岐阜', 'ぎふ', 7], ['奈良', 'なら', 5], ['滋賀', 'しが', 3]
]));

const elements = question('one-letter-element', '元素記号が英字1文字の元素を1つ答えよ。', [
  answer('水素', 29, 'すいそ', 'H', 'hydrogen'),
  answer('炭素', 15, 'たんそ', 'C', 'carbon'),
  answer('窒素', 9, 'ちっそ', 'N', 'nitrogen'),
  answer('酸素', 17, 'さんそ', 'O', 'oxygen'),
  answer('ホウ素', 4, '硼素', 'ほうそ', 'B', 'boron'),
  answer('フッ素', 5, '弗素', 'ふっそ', 'ふつそ', 'F', 'fluorine'),
  answer('リン', 5, '燐', 'P', 'phosphorus'),
  answer('硫黄', 5, 'いおう', 'S', 'sulfur', 'sulphur'),
  answer('カリウム', 3, 'K', 'potassium', 'kalium'),
  answer('バナジウム', 1, 'V', 'vanadium'),
  answer('イットリウム', 1, 'Y', 'yttrium'),
  answer('ヨウ素', 2, '沃素', 'I', 'iodine'),
  answer('タングステン', 1, 'W', 'tungsten', 'wolfram'),
  answer('ウラン', 3, 'U', 'uranium')
]);

const yamanote = question('yamanote', 'JR山手線の電車が停車する駅を1つ答えよ。', [
  answer('東京', 24, 'とうきょう'), answer('神田', 2, 'かんだ'),
  answer('秋葉原', 10, 'あきはばら', 'アキバ'), answer('御徒町', 1, 'おかちまち'),
  answer('上野', 11, 'うえの'), answer('鶯谷', 1, 'うぐいすだに', '鴬谷'),
  answer('日暮里', 3, 'にっぽり'), answer('西日暮里', 1, 'にしにっぽり'),
  answer('田端', 1, 'たばた'), answer('駒込', 1, 'こまごめ'), answer('巣鴨', 2, 'すがも'),
  answer('大塚', 1, 'おおつか'), answer('池袋', 12, 'いけぶくろ'),
  answer('目白', 1, 'めじろ'), answer('高田馬場', 2, 'たかだのばば', 'ばば'),
  answer('新大久保', 2, 'しんおおくぼ'), answer('新宿', 45, 'しんじゅく'),
  answer('代々木', 2, 'よよぎ', '代代木'), answer('原宿', 7, 'はらじゅく'),
  answer('渋谷', 28, 'しぶや'), answer('恵比寿', 3, 'えびす', '恵比須'),
  answer('目黒', 2, 'めぐろ'), answer('五反田', 2, 'ごたんだ'), answer('大崎', 1, 'おおさき'),
  answer('品川', 12, 'しながわ'), answer('高輪ゲートウェイ', 4, 'たかなわげーとうぇい', '高輪ゲートウエイ', '高輪GW', 'Takanawa Gateway'),
  answer('田町', 1, 'たまち'), answer('浜松町', 2, 'はままつちょう'),
  answer('新橋', 3, 'しんばし'), answer('有楽町', 2, 'ゆうらくちょう')
], { prefix: ['JR山手線', '山手線', 'JR東日本', 'JR'], suffix: ['駅', 'えき'] });

const shoguns = [
  ['家康', 'いえやす', 42, '松平元康', 'まつだいらもとやす', '松平竹千代'],
  ['秀忠', 'ひでただ', 5], ['家光', 'いえみつ', 7], ['家綱', 'いえつな', 2],
  ['綱吉', 'つなよし', 13], ['家宣', 'いえのぶ', 1], ['家継', 'いえつぐ', 1],
  ['吉宗', 'よしむね', 10], ['家重', 'いえしげ', 1], ['家治', 'いえはる', 1],
  ['家斉', 'いえなり', 2, '家齊', '徳川家齊'], ['家慶', 'いえよし', 1],
  ['家定', 'いえさだ', 2], ['家茂', 'いえもち', 2, '徳川慶福', 'とくがわよしとみ'],
  ['慶喜', 'よしのぶ', 10, '一橋慶喜', 'ひとつばしよしのぶ', 'けいき', 'とくがわけいき']
];
const edo = question('edo-shogun', '江戸幕府の歴代将軍の名前を1人答えよ。', shoguns.map(
  ([name, reading, weight, ...aliases]) => answer('徳川' + name, weight, name, reading, 'とくがわ' + reading, ...aliases)
), { suffix: ['将軍', 'しょうぐん'] });

const shikoku = question('shikoku', '四国地方の県を1つ答えよ。', prefectures([
  ['愛媛', 'えひめ', 30], ['香川', 'かがわ', 42], ['高知', 'こうち', 24], ['徳島', 'とくしま', 4]
]));
const parks = question('hokkaido-parks', '北海道内にある国立公園を1つ答えよ。', [
  answer('知床国立公園', 39, '知床', 'しれとこ', 'しれとここくりつこうえん'),
  answer('大雪山国立公園', 18, '大雪山', 'だいせつざん', 'たいせつざん', 'だいせつざんこくりつこうえん'),
  answer('阿寒摩周国立公園', 14, '阿寒摩周', 'あかんましゅう', 'あかんましゅうこくりつこうえん', '阿寒国立公園', '阿寒'),
  answer('釧路湿原国立公園', 14, '釧路湿原', 'くしろしつげん', 'くしろしつげんこくりつこうえん'),
  answer('支笏洞爺国立公園', 8, '支笏洞爺', 'しこつとうや', 'しこつとうやこくりつこうえん', '支笏・洞爺国立公園'),
  answer('利尻礼文サロベツ国立公園', 4, '利尻礼文サロベツ', 'りしりれぶんさろべつ', 'りしりれぶんさろべつこくりつこうえん', '利尻・礼文・サロベツ'),
  answer('日高山脈襟裳十勝国立公園', 3, '日高山脈襟裳十勝', 'ひだかさんみゃくえりもとかち', 'ひだかさんみゃくえりもとかちこくりつこうえん', '日高山脈')
]);
const planets = question('solar-planets', '太陽系の8つの惑星のうち、1つを答えよ。', [
  answer('地球', 30, 'ちきゅう', 'earth', 'アース'),
  answer('火星', 21, 'かせい', 'mars', 'マーズ'),
  answer('木星', 13, 'もくせい', 'jupiter', 'ジュピター'),
  answer('土星', 12, 'どせい', 'saturn', 'サターン'),
  answer('金星', 11, 'きんせい', 'venus', 'ヴィーナス', 'ビーナス'),
  answer('水星', 7, 'すいせい', 'mercury', 'マーキュリー'),
  answer('天王星', 4, 'てんのうせい', 'uranus', 'ウラヌス'),
  answer('海王星', 2, 'かいおうせい', 'neptune', 'ネプチューン')
]);
const spring = question('spring-herbs', '七草がゆに入れる「春の七草」を1種類答えよ。', [
  answer('セリ', 33, '芹', 'せり'),
  answer('ナズナ', 23, '薺', 'なずな', 'ぺんぺん草', 'ペンペングサ'),
  answer('ゴギョウ', 9, '御形', 'ごぎょう', 'おぎょう', 'ハハコグサ', '母子草'),
  answer('ハコベラ', 7, '繁縷', 'はこべら', 'ハコベ', 'コハコベ'),
  answer('ホトケノザ', 4, '仏の座', '仏座', 'コオニタビラコ', '小鬼田平子'),
  answer('スズナ', 12, '菘', 'すずな', '蕪', 'かぶ', 'かぶら'),
  answer('スズシロ', 12, '蘿蔔', 'すずしろ', '大根', 'だいこん')
]);
const zodiac = question('japanese-zodiac', '日本の十二支を1つ答えよ。漢字・読み・動物名でも可。', [
  answer('子', 25, 'ね', 'ねずみ', '鼠'), answer('丑', 9, 'うし', '牛'),
  answer('寅', 13, 'とら', '虎'), answer('卯', 13, 'う', 'うさぎ', '兎'),
  answer('辰', 14, 'たつ', 'りゅう', '竜', '龍', 'ドラゴン'),
  answer('巳', 5, 'み', 'へび', '蛇'), answer('午', 4, 'うま', '馬'),
  answer('未', 3, 'ひつじ', '羊'), answer('申', 3, 'さる', '猿'),
  answer('酉', 3, 'とり', 'にわとり', '鶏', '鳥'),
  answer('戌', 4, 'いぬ', '犬'), answer('亥', 4, 'い', 'いのしし', '猪')
], { suffix: ['年', 'どし', 'とし'] });

const kyushu = question('kyushu', '九州地方の県を1つ答えよ。沖縄県は除く。', prefectures([
  ['福岡', 'ふくおか', 31], ['長崎', 'ながさき', 16], ['熊本', 'くまもと', 18],
  ['鹿児島', 'かごしま', 13], ['大分', 'おおいた', 9], ['宮崎', 'みやざき', 9], ['佐賀', 'さが', 4]
]));
const coins = question('yen-coins', '現在発行されている日本の硬貨の額面を1つ答えよ。記念硬貨は除く。', [
  answer('1円', 16, '1', '一円', 'いちえん'),
  answer('5円', 8, '5', '五円', 'ごえん'),
  answer('10円', 29, '10', '十円', 'じゅうえん'),
  answer('50円', 4, '50', '五十円', 'ごじゅうえん'),
  answer('100円', 30, '100', '百円', 'ひゃくえん'),
  answer('500円', 13, '500', '五百円', 'ごひゃくえん')
], { suffix: ['硬貨', '貨幣', '貨', '玉', 'だま', 'こうか'] });
const luck = question('seven-lucky-gods', '日本で親しまれている七福神の神様を1柱答えよ。', [
  answer('恵比寿', 29, '恵比須', '恵比寿神', '恵比須神', 'えびす', '戎', '夷', 'えべっさん'),
  answer('大黒天', 24, 'だいこくてん', '大黒様', '大黒', 'だいこくさま'),
  answer('弁財天', 16, 'べんざいてん', '弁才天', '辨財天', '弁天', 'べんてん'),
  answer('毘沙門天', 12, 'びしゃもんてん', '毘沙門', '毗沙門天', '多聞天'),
  answer('布袋', 10, 'ほてい', '布袋尊', '布袋和尚', 'ほていそん'),
  answer('福禄寿', 5, 'ふくろくじゅ', '福祿寿'),
  answer('寿老人', 4, 'じゅろうじん', '寿老神', '寿老', '壽老人')
]);
const languages = question('un-languages', '国際連合（国連）の公用語を1つ答えよ。', [
  answer('英語', 44, 'えいご', 'English'),
  answer('中国語', 17, 'ちゅうごくご', '中文', 'Chinese', '北京語', '標準中国語', 'Mandarin'),
  answer('フランス語', 14, 'ふらんすご', '仏語', 'French', 'français'),
  answer('スペイン語', 13, 'すぺいんご', '西語', 'Spanish', 'español'),
  answer('ロシア語', 8, 'ろしあご', '露語', 'Russian', 'русский'),
  answer('アラビア語', 4, 'あらびあご', 'Arabic', 'العربية')
]);
const seasons = question('solar-terms', '二十四節気の名前を1つ答えよ。', [
  answer('立春', 27, 'りっしゅん'), answer('雨水', 3, 'うすい'), answer('啓蟄', 4, 'けいちつ'),
  answer('春分', 15, 'しゅんぶん', '春分の日', 'しゅんぶんのひ'), answer('清明', 1, 'せいめい'), answer('穀雨', 1, 'こくう'),
  answer('立夏', 2, 'りっか'), answer('小満', 1, 'しょうまん'), answer('芒種', 1, 'ぼうしゅ'),
  answer('夏至', 17, 'げし'), answer('小暑', 1, 'しょうしょ'), answer('大暑', 4, 'たいしょ'),
  answer('立秋', 4, 'りっしゅう'), answer('処暑', 1, 'しょしょ'), answer('白露', 1, 'はくろ'),
  answer('秋分', 9, 'しゅうぶん', '秋分の日', 'しゅうぶんのひ'), answer('寒露', 1, 'かんろ'), answer('霜降', 1, 'そうこう'),
  answer('立冬', 4, 'りっとう'), answer('小雪', 1, 'しょうせつ'), answer('大雪', 1, 'たいせつ'),
  answer('冬至', 18, 'とうじ'), answer('小寒', 1, 'しょうかん'), answer('大寒', 7, 'だいかん')
]);

const suits = question('card-suits', 'トランプのスート（マーク）を1種類答えよ。', [
  answer('スペード', 36, '♠', '♤', 'spade', 'spades'),
  answer('ハート', 35, '♥', '♡', 'heart', 'hearts'),
  answer('ダイヤ', 25, 'ダイア', 'ダイヤモンド', 'ダイアモンド', '♦', '♢', 'diamond', 'diamonds'),
  answer('クラブ', 4, 'クローバー', '♣', '♧', 'club', 'clubs')
], { suffix: ['のマーク', 'マーク'] });

const squares = question('square-numbers', '1から100までの平方数を1つ答えよ。1と100も含む。', [
  [1, 19, '一', 'いち'], [4, 20, '四', 'よん', 'し'], [9, 17, '九', 'きゅう', 'く'],
  [16, 14, '十六', 'じゅうろく'], [25, 10, '二十五', 'にじゅうご'], [36, 6, '三十六', 'さんじゅうろく'],
  [49, 4, '四十九', 'よんじゅうきゅう'], [64, 3, '六十四', 'ろくじゅうよん'],
  [81, 3, '八十一', 'はちじゅういち'], [100, 4, '百', '一百', 'ひゃく']
].map(([number, weight, ...aliases]) => answer(String(number), weight, ...aliases)));

const notes = question('music-notes', '「ドレミ」で1オクターブに使う7つの音から、1つ答えよ。シャープ・フラットのつかないもの。', [
  answer('ド', 34, 'do', 'C', 'ハ'), answer('レ', 17, 're', 'D', 'ニ'),
  answer('ミ', 15, 'mi', 'E', 'ホ'), answer('ファ', 11, 'fa', 'F', 'ヘ'),
  answer('ソ', 12, 'sol', 'so', 'G', 'ト'), answer('ラ', 7, 'la', 'A', 'イ'),
  answer('シ', 4, 'si', 'ti', 'B', 'ロ')
], { suffix: ['の音', '音'] });

const solids = question('platonic-solids', '正多面体（プラトンの立体）を1種類答えよ。', [
  answer('正四面体', 30, '正4面体', 'せいしめんたい', 'tetrahedron'),
  answer('正六面体', 36, '正6面体', '立方体', 'せいろくめんたい', 'りっぽうたい', '立方', 'cube'),
  answer('正八面体', 21, '正8面体', 'せいはちめんたい', 'octahedron'),
  answer('正十二面体', 9, '正12面体', 'せいじゅうにめんたい', 'dodecahedron'),
  answer('正二十面体', 4, '正20面体', 'せいにじゅうめんたい', 'icosahedron')
]);

const oldMonths = question('japanese-months', '睦月から師走までの「和風月名」を1つ答えよ。', [
  answer('睦月', 11, 'むつき'), answer('如月', 6, 'きさらぎ'), answer('弥生', 13, 'やよい', '彌生'),
  answer('卯月', 5, 'うづき', 'うずき'), answer('皐月', 13, 'さつき', '五月'),
  answer('水無月', 8, 'みなづき', 'みなずき'), answer('文月', 5, 'ふみづき', 'ふづき', 'ふみずき', 'ふずき'),
  answer('葉月', 5, 'はづき', 'はつき', 'はずき'), answer('長月', 4, 'ながつき'),
  answer('神無月', 10, 'かんなづき', 'かんなずき', 'かみなづき', 'かみなしづき', '神在月', 'かみありづき', 'かみありつき'),
  answer('霜月', 4, 'しもつき'), answer('師走', 16, 'しわす')
]);

const romans = question('roman-numerals', 'ローマ数字の基本記号を、アルファベット1文字で答えよ。', [
  answer('I', 34, 'Ⅰ', 'アイ'), answer('V', 18, 'Ⅴ', 'ブイ'),
  answer('X', 21, 'Ⅹ', 'エックス'), answer('L', 8, 'Ⅼ', 'エル'),
  answer('C', 7, 'Ⅽ', 'シー'), answer('D', 4, 'Ⅾ', 'ディー'),
  answer('M', 8, 'Ⅿ', 'エム')
]);

const chess = question('chess-pieces', '一般的なチェスで使われる駒を1種類答えよ。', [
  answer('キング', 31, '王', '王様', 'おう', 'おうさま', 'king', 'K', '♔', '♚'),
  answer('クイーン', 27, 'クィーン', '女王', 'じょおう', 'queen', 'Q', '♕', '♛'),
  answer('ナイト', 17, '馬', 'うま', 'knight', 'N', '♘', '♞'),
  answer('ルーク', 13, '城', 'しろ', 'rook', 'R', '♖', '♜'),
  answer('ビショップ', 8, '僧正', 'そうじょう', 'bishop', 'B', '♗', '♝'),
  answer('ポーン', 4, '歩兵', 'ほへい', 'pawn', 'P', '♙', '♟')
], { suffix: ['の駒', '駒', 'のこま'] });

const islands = question('island-prefecture', '「県」を省いた名前が「島」で終わる日本の都道府県を1つ答えよ。', prefectures([
  ['広島', 'ひろしま', 44], ['福島', 'ふくしま', 29], ['鹿児島', 'かごしま', 23], ['徳島', 'とくしま', 4]
]));

const rings = question('ring-colors', '5色で描かれるオリンピックの五輪マークで、輪に使われる色を1つ答えよ。', [
  answer('青', 32, 'あお', '青色', 'あおいろ', 'ブルー', 'blue'),
  answer('赤', 31, 'あか', '赤色', 'あかいろ', 'レッド', 'red'),
  answer('緑', 19, 'みどり', '緑色', 'みどりいろ', 'グリーン', 'green'),
  answer('黄', 14, 'き', '黄色', 'きいろ', 'イエロー', 'yellow'),
  answer('黒', 4, 'くろ', '黒色', 'くろいろ', 'ブラック', 'black')
]);

export const QUESTION_PACKS = [
  [mountains, inland, elements, yamanote, edo, suits, squares, notes],
  [shikoku, parks, planets, spring, zodiac, solids, oldMonths, romans],
  [kyushu, coins, luck, languages, seasons, chess, islands, rings]
];

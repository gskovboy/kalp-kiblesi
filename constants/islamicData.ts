export interface EsmaName {
  id: number;
  arabic: string;
  turkish: string;
  meaning: string;
  description: string;
}

export interface QuranVerse {
  id: number;
  surah: string;
  surahNumber: number;
  ayah: number;
  arabic: string;
  turkish: string;
  category: 'sabir' | 'sukur' | 'umut' | 'rahmet' | 'genel';
}

export interface DailyDua {
  id: number;
  title: string;
  arabic: string;
  turkish: string;
  when: string;
}

export interface ZikirPhrase {
  arabic: string;
  turkish: string;
  virtue: string;
}

export interface IslamicFact {
  id: number;
  title: string;
  content: string;
  category: string;
}

export interface FridayMessage {
  id: number;
  message: string;
  arabicQuote?: string;
  gradient: [string, string];
}

export const ESMAUL_HUSNA: EsmaName[] = [
  { id: 1, arabic: 'الرَّحْمَنُ', turkish: 'Er-Rahmân', meaning: 'Çok Merhametli', description: 'Allah\'ın dünya ve ahirette bütün kullarına merhametini ifade eder. Rahmet sıfatının en yüce tezahürüdür.' },
  { id: 2, arabic: 'الرَّحِيمُ', turkish: 'Er-Rahîm', meaning: 'Çok Bağışlayan', description: 'Allah\'ın ahirette yalnızca müminlere özel merhametini ifade eder.' },
  { id: 3, arabic: 'الْمَلِكُ', turkish: 'El-Melik', meaning: 'Mutlak Hükümdar', description: 'Her şeyin gerçek sahibi ve hükümdarı olan Allah\'ı ifade eder.' },
  { id: 4, arabic: 'الْقُدُّوسُ', turkish: 'El-Kuddûs', meaning: 'Her Türlü Eksiklikten Münezzeh', description: 'Allah\'ın her türlü noksanlık ve kusurdan tamamen uzak olduğunu ifade eder.' },
  { id: 5, arabic: 'السَّلاَمُ', turkish: 'Es-Selâm', meaning: 'Esenlik Kaynağı', description: 'Her türlü tehlike ve beladan emin eden, kullarına selamet veren.' },
  { id: 6, arabic: 'الْعَزِيزُ', turkish: 'El-Azîz', meaning: 'Üstün ve Güçlü', description: 'Hiçbir şeyin karşı koyamayacağı mutlak güç ve üstünlüğe sahip.' },
  { id: 7, arabic: 'الْغَفَّارُ', turkish: 'El-Gaffâr', meaning: 'Çok Bağışlayıcı', description: 'Kulların günahlarını defalarca bağışlayan, affı bol olan.' },
  { id: 8, arabic: 'الْوَهَّابُ', turkish: 'El-Vehhâb', meaning: 'Çok Lütufkâr', description: 'Karşılıksız ve sürekli olarak nimetler bağışlayan.' },
  { id: 9, arabic: 'الرَّزَّاقُ', turkish: 'Er-Razzâk', meaning: 'Rızık Veren', description: 'Her canlının rızkını yaratan ve veren, zenginlik kaynağı.' },
  { id: 10, arabic: 'الْفَتَّاحُ', turkish: 'El-Fettâh', meaning: 'Her Şeyi Açan', description: 'Kapalı kapıları açan, zorlukları gideren, zafer veren.' },
  { id: 11, arabic: 'الْعَلِيمُ', turkish: 'El-Alîm', meaning: 'Her Şeyi Bilen', description: 'Geçmiş, gelecek ve gizli-açık her şeyi bilen.' },
  { id: 12, arabic: 'الْقَابِضُ', turkish: 'El-Kâbid', meaning: 'Tutan ve Sıkan', description: 'Dilediğini sıkıntıya sokan, rızkı daraltan.' },
  { id: 13, arabic: 'الْبَاسِطُ', turkish: 'El-Bâsit', meaning: 'Genişleten', description: 'Rızkı genişleten, rahatlatıcı olan.' },
  { id: 14, arabic: 'الْحَكِيمُ', turkish: 'El-Hakîm', meaning: 'Hikmet Sahibi', description: 'Her işini hikmetle yapan, mutlak ilim ve hikmete sahip.' },
  { id: 15, arabic: 'السَّمِيعُ', turkish: 'Es-Semî', meaning: 'Her Şeyi İşiten', description: 'En gizli sesleri bile işiten, duaları kabul eden.' },
  { id: 16, arabic: 'الْبَصِيرُ', turkish: 'El-Basîr', meaning: 'Her Şeyi Gören', description: 'Görünen ve görünmeyen her şeyi gören.' },
  { id: 17, arabic: 'اللَّطِيفُ', turkish: 'El-Latîf', meaning: 'Lütuf Sahibi', description: 'Kullarına karşı son derece ince ve nazik davranan.' },
  { id: 18, arabic: 'الْخَبِيرُ', turkish: 'El-Habîr', meaning: 'Her Şeyden Haberdar', description: 'Her şeyin iç yüzünü ve özünü bilen.' },
  { id: 19, arabic: 'الشَّكُورُ', turkish: 'Eş-Şekûr', meaning: 'Şükrü Kabul Eden', description: 'Az amele çok karşılık veren, şükrün karşılığını veren.' },
  { id: 20, arabic: 'الْعَلِيُّ', turkish: 'El-Alî', meaning: 'Yüce', description: 'Sonsuz yücelik ve ululuğa sahip.' },
  { id: 21, arabic: 'الْكَبِيرُ', turkish: 'El-Kebîr', meaning: 'Büyük', description: 'Her şeyden büyük ve azametli.' },
  { id: 22, arabic: 'الْحَفِيظُ', turkish: 'El-Hafîz', meaning: 'Koruyan', description: 'Her şeyi koruyan ve saklayan.' },
  { id: 23, arabic: 'الْمُقِيتُ', turkish: 'El-Mukit', meaning: 'Her Şeyin Gıdasını Veren', description: 'Her canlının geçimini sağlayan.' },
  { id: 24, arabic: 'الْحَسِيبُ', turkish: 'El-Hasîb', meaning: 'Hesap Soran', description: 'Her şeyin hesabını tutan ve soran.' },
  { id: 25, arabic: 'الْجَلِيلُ', turkish: 'El-Celîl', meaning: 'Celal Sahibi', description: 'Büyüklük ve ihtişam sahibi.' },
  { id: 26, arabic: 'الْكَرِيمُ', turkish: 'El-Kerîm', meaning: 'Cömert', description: 'Sonsuz cömertlik ve iyilik sahibi.' },
  { id: 27, arabic: 'الرَّقِيبُ', turkish: 'Er-Rakîb', meaning: 'Gözetleyen', description: 'Her şeyi sürekli gözeten ve kontrol eden.' },
  { id: 28, arabic: 'الْمُجِيبُ', turkish: 'El-Mücîb', meaning: 'Duaları Kabul Eden', description: 'Her çağrıya ve duaya cevap veren.' },
  { id: 29, arabic: 'الْوَاسِعُ', turkish: 'El-Vâsi', meaning: 'Geniş Lütuf Sahibi', description: 'Rahmeti ve lütfu geniş olan.' },
  { id: 30, arabic: 'الْوَدُودُ', turkish: 'El-Vedûd', meaning: 'Seven', description: 'Müminleri seven ve sevilen.' },
];

export const QURAN_VERSES: QuranVerse[] = [
  {
    id: 1,
    surah: 'Bakara',
    surahNumber: 2,
    ayah: 286,
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    turkish: 'Allah hiçbir nefse taşıyamayacağı yükü yüklemez.',
    category: 'sabir',
  },
  {
    id: 2,
    surah: 'İnşirah',
    surahNumber: 94,
    ayah: 5,
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    turkish: 'Şüphesiz güçlükle birlikte kolaylık vardır.',
    category: 'sabir',
  },
  {
    id: 3,
    surah: 'Zümer',
    surahNumber: 39,
    ayah: 53,
    arabic: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ',
    turkish: 'Allah\'ın rahmetinden umudunuzu kesmeyin.',
    category: 'umut',
  },
  {
    id: 4,
    surah: 'Talak',
    surahNumber: 65,
    ayah: 3,
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    turkish: 'Kim Allah\'a tevekkül ederse O ona yeter.',
    category: 'umut',
  },
  {
    id: 5,
    surah: 'İbrahim',
    surahNumber: 14,
    ayah: 7,
    arabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    turkish: 'Şükrederseniz şüphesiz size nimetimi artırırım.',
    category: 'sukur',
  },
  {
    id: 6,
    surah: 'Bakara',
    surahNumber: 2,
    ayah: 152,
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    turkish: 'Beni zikredin, ben de sizi zikredeyim; bana şükredin, nankörlük etmeyin.',
    category: 'sukur',
  },
  {
    id: 7,
    surah: 'Ali İmrân',
    surahNumber: 3,
    ayah: 200,
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اصْبِرُوا وَصَابِرُوا',
    turkish: 'Ey iman edenler! Sabredin, (düşmana karşı) sebat edin.',
    category: 'sabir',
  },
  {
    id: 8,
    surah: 'Rad',
    surahNumber: 13,
    ayah: 28,
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    turkish: 'İyi bilin ki kalpler ancak Allah\'ı zikretmekle tatmin olur.',
    category: 'genel',
  },
  {
    id: 9,
    surah: 'Bakara',
    surahNumber: 2,
    ayah: 153,
    arabic: 'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ',
    turkish: 'Sabır ve namazla yardım isteyin.',
    category: 'sabir',
  },
  {
    id: 10,
    surah: 'Hucurât',
    surahNumber: 49,
    ayah: 13,
    arabic: 'إِنَّ أَكْرَمَكُمْ عِندَ اللَّهِ أَتْقَاكُمْ',
    turkish: 'Allah katında en değerli olanınız takva sahibi olanınızdır.',
    category: 'genel',
  },
  {
    id: 11,
    surah: 'Nahl',
    surahNumber: 16,
    ayah: 18,
    arabic: 'وَإِن تَعُدُّوا نِعْمَةَ اللَّهِ لَا تُحْصُوهَا',
    turkish: 'Allah\'ın nimetlerini saymaya kalksanız bitiremezsiniz.',
    category: 'sukur',
  },
  {
    id: 12,
    surah: 'Baqara',
    surahNumber: 2,
    ayah: 45,
    arabic: 'وَإِنَّهَا لَكَبِيرَةٌ إِلَّا عَلَى الْخَاشِعِينَ',
    turkish: 'Şüphesiz bu (namaz), Allah\'a saygıyla boyun eğenlerden başkasına ağır gelir.',
    category: 'genel',
  },
  {
    id: 13,
    surah: 'Âl-i İmrân',
    surahNumber: 3,
    ayah: 139,
    arabic: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ',
    turkish: 'Gevşemeyin, üzülmeyin; eğer (gerçekten) inanıyorsanız en üstün sizsiniz.',
    category: 'umut',
  },
  {
    id: 14,
    surah: 'Fussilet',
    surahNumber: 41,
    ayah: 30,
    arabic: 'إِنَّ الَّذِينَ قَالُوا رَبُّنَا اللَّهُ ثُمَّ اسْتَقَامُوا تَتَنَزَّلُ عَلَيْهِمُ الْمَلَائِكَةُ',
    turkish: '"Rabbimiz Allah\'tır" deyip doğru yolda yürüyenlerin üzerine melekler iner.',
    category: 'genel',
  },
  {
    id: 15,
    surah: 'Mülk',
    surahNumber: 67,
    ayah: 2,
    arabic: 'الَّذِي خَلَقَ الْمَوْتَ وَالْحَيَاةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا',
    turkish: 'O, hanginizin daha güzel iş yapacağını sınamak için ölümü ve hayatı yarattı.',
    category: 'genel',
  },
  {
    id: 16,
    surah: 'Duhâ',
    surahNumber: 93,
    ayah: 11,
    arabic: 'وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ',
    turkish: 'Rabbinin nimetini anlat.',
    category: 'sukur',
  },
  {
    id: 17,
    surah: 'Nebe',
    surahNumber: 78,
    ayah: 8,
    arabic: 'وَخَلَقْنَاكُمْ أَزْوَاجًا',
    turkish: 'Sizi çiftler olarak yarattık.',
    category: 'rahmet',
  },
  {
    id: 18,
    surah: 'Yûsuf',
    surahNumber: 12,
    ayah: 87,
    arabic: 'لَا تَيْأَسُوا مِن رَّوْحِ اللَّهِ',
    turkish: 'Allah\'ın rahmetinden umut kesmeyin.',
    category: 'umut',
  },
  {
    id: 19,
    surah: 'Âl-i İmrân',
    surahNumber: 3,
    ayah: 133,
    arabic: 'وَسَارِعُوا إِلَىٰ مَغْفِرَةٍ مِّن رَّبِّكُمْ',
    turkish: 'Rabbinizden bir bağışlanmaya ve genişliği gökler ile yer kadar olan cennete koşun.',
    category: 'rahmet',
  },
  {
    id: 20,
    surah: 'Taha',
    surahNumber: 20,
    ayah: 132,
    arabic: 'وَأْمُرْ أَهْلَكَ بِالصَّلَاةِ وَاصْطَبِرْ عَلَيْهَا',
    turkish: 'Ailene namazı emret, kendin de ona sabırla devam et.',
    category: 'genel',
  },
];

export const DAILY_DUAS: DailyDua[] = [
  {
    id: 1,
    title: 'Sabah Duası',
    arabic: 'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا',
    turkish: 'Allah\'ım! Senin adınla sabaha eriştik, senin adınla akşamladık.',
    when: 'Sabah uyanışında',
  },
  {
    id: 2,
    title: 'Akşam Duası',
    arabic: 'اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا',
    turkish: 'Allah\'ım! Senin adınla akşamladık, senin adınla sabaha eriştik.',
    when: 'Akşamleyin',
  },
  {
    id: 3,
    title: 'Yemek Duası',
    arabic: 'بِسْمِ اللَّهِ وَعَلَى بَرَكَةِ اللَّهِ',
    turkish: 'Allah\'ın adıyla ve Allah\'ın bereketi üzerine (yiyoruz).',
    when: 'Yemekten önce',
  },
  {
    id: 4,
    title: 'Yemek Sonrası',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا',
    turkish: 'Bizi yediren ve içiren Allah\'a hamdolsun.',
    when: 'Yemekten sonra',
  },
  {
    id: 5,
    title: 'Uyku Duası',
    arabic: 'اللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا',
    turkish: 'Allah\'ım! Senin adınla ölür ve dirilir (uyur ve uyanırım).',
    when: 'Uyumadan önce',
  },
  {
    id: 6,
    title: 'Uyanış Duası',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا',
    turkish: 'Bizi öldürdükten sonra dirilten Allah\'a hamdolsun.',
    when: 'Uyanıştaki',
  },
  {
    id: 7,
    title: 'Eve Girerken',
    arabic: 'بِسْمِ اللَّهِ وَلَجْنَا وَبِسْمِ اللَّهِ خَرَجْنَا',
    turkish: 'Allah\'ın adıyla girdik, Allah\'ın adıyla çıktık.',
    when: 'Eve girerken',
  },
  {
    id: 8,
    title: 'Yolculuk Duası',
    arabic: 'اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى',
    turkish: 'Allah\'ım! Bu yolculuğumuzda senden iyilik ve takva istiyoruz.',
    when: 'Yolculukta',
  },
  {
    id: 9,
    title: 'Dua için Dua',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً',
    turkish: 'Rabbimiz! Bize dünyada da güzellik ver, ahirette de güzellik ver.',
    when: 'Her zaman',
  },
  {
    id: 10,
    title: 'Tövbe Duası',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ',
    turkish: 'Allah\'ım! Sen benim Rabbimsin. Senden başka ilah yoktur.',
    when: 'Tövbe ederken',
  },
];

export const ZIKIR_PHRASES: ZikirPhrase[] = [
  { arabic: 'سُبْحَانَ اللَّهِ', turkish: 'Subhanallah', virtue: 'Allah\'ı tüm eksikliklerden tenzih ederim' },
  { arabic: 'الْحَمْدُ لِلَّهِ', turkish: 'Elhamdülillah', virtue: 'Allah\'a hamd olsun' },
  { arabic: 'اللَّهُ أَكْبَرُ', turkish: 'Allahu Ekber', virtue: 'Allah en büyüktür' },
  { arabic: 'لَا إِلَهَ إِلَّا اللَّهُ', turkish: 'La ilahe illallah', virtue: 'Allah\'tan başka ilah yoktur' },
  { arabic: 'أَسْتَغْفِرُ اللَّهَ', turkish: 'Estağfirullah', virtue: 'Allah\'tan bağışlanma dilerim' },
  { arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', turkish: 'La havle vela kuvvete', virtue: 'Güç ve kuvvet ancak Allah\'tadır' },
  { arabic: 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ', turkish: 'Sallallahu Aleyhi Vessellem', virtue: 'Hz. Peygamber\'e salavat' },
];

export const ISLAMIC_FACTS: IslamicFact[] = [
  { id: 1, title: 'Beş Vakit Namaz', content: 'İslam\'ın beş şartından biri olan namaz, günde beş vakit kılınır: Sabah, Öğle, İkindi, Akşam ve Yatsı.', category: 'İbadet' },
  { id: 2, title: 'Kur\'an-ı Kerim', content: 'Kur\'an-ı Kerim 114 sure ve 6236 ayetten oluşmaktadır. Allah tarafından Hz. Muhammed\'e vahyedilmiştir.', category: 'Bilgi' },
  { id: 3, title: 'Cuma Günü', content: 'Cuma, İslam\'da haftanın en mübarek günüdür. Hz. Peygamber Cuma\'yı "Günlerin efendisi" olarak tanımlamıştır.', category: 'Gün' },
  { id: 4, title: 'Esmaül Hüsna', content: 'Allah\'ın 99 ismi vardır. Her isim Allah\'ın bir sıfatını ve özelliğini ifade eder.', category: 'İsimler' },
  { id: 5, title: 'Sadaka', content: 'Sadaka vermek Müslümanlara teşvik edilen en güzel davranışlardan biridir. Sadaka verirken sol el sağ elin ne verdiğini bilmemelidir.', category: 'Ahlak' },
  { id: 6, title: 'Tefekkür', content: 'Hz. Peygamber: "Bir saat tefekkür, yetmiş yıllık ibadetten hayırlıdır" buyurmuştur.', category: 'Hadis' },
  { id: 7, title: 'Sıla-i Rahim', content: 'Akrabalarla ilişkiyi sürdürmek İslam\'da büyük önem taşır. Hz. Peygamber akraba ziyaretini ömrü uzatan bir davranış olarak tanımlamıştır.', category: 'Ahlak' },
  { id: 8, title: 'Gülümsemek', content: 'Hz. Peygamber "Kardeşinin yüzüne gülmen sadakadır" buyurmuştur. Gülümsemek en kolay ve en güzel sadakadır.', category: 'Hadis' },
  { id: 9, title: 'Sabır', content: 'Kur\'an\'da sabırla ilgili 90\'dan fazla ayet bulunmaktadır. Allah sabredenlerle beraberdir.', category: 'Ahlak' },
  { id: 10, title: 'Temizlik', content: 'Hz. Peygamber "Temizlik imanın yarısıdır" buyurmuştur. İslam\'da maddi ve manevi temizlik büyük önem taşır.', category: 'Hadis' },
];

export const FRIDAY_MESSAGES: FridayMessage[] = [
  {
    id: 1,
    message: 'Cuma hayırlı mübarek olsun. Allah\'ın rahmeti ve bereketi üzerinize olsun.',
    arabicQuote: 'جُمُعَةٌ مُبَارَكَةٌ',
    gradient: ['#1B6B4A', '#2D9B6A'],
  },
  {
    id: 2,
    message: 'Bu mübarek Cuma gününde dualarınız kabul olsun. Cuma hayırlı olsun!',
    arabicQuote: 'يَوْمُ الْجُمُعَةِ',
    gradient: ['#2C5364', '#0F3460'],
  },
  {
    id: 3,
    message: 'Cuma, haftanın en güzel günü. Dualarınızı eksik etmeyin. Hayırlı Cumalar!',
    gradient: ['#C9A84C', '#A07830'],
  },
  {
    id: 4,
    message: 'Allah sizin dualarınızı kabul etsin. Bu güzel Cuma gününde ailenizi ve sevdiklerinizi aramayı unutmayın.',
    arabicQuote: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    gradient: ['#5C4033', '#8D6E63'],
  },
  {
    id: 5,
    message: 'Hayırlı Cumalar! Allahu Ekber, tüm günahlara tövbe et ve yeni bir başlangıç yap.',
    gradient: ['#1B6B4A', '#0D3D2A'],
  },
  {
    id: 6,
    message: 'Rabbim, bu mübarek Cuma gününde kalplerimizi imanla, evlerimizi huzurla doldur. Hayırlı Cumalar!',
    arabicQuote: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً',
    gradient: ['#6B48C8', '#4A3090'],
  },
  {
    id: 7,
    message: 'Cuma günü yapılan dualar kabul olunur. Sevdiklerinize dua etmeyi unutmayın. Hayırlı Cumalar!',
    arabicQuote: 'وَاسْتَغْفِرْهُ إِنَّهُ كَانَ تَوَّابًا',
    gradient: ['#3A7BD5', '#2A5BAA'],
  },
  {
    id: 8,
    message: 'Peygamber Efendimiz (s.a.v) buyurdu: "Günlerin en hayırlısı Cuma günüdür." Cumanız mübarek olsun!',
    arabicQuote: 'خَيْرُ يَوْمٍ طَلَعَتْ فِيهِ الشَّمْسُ يَوْمُ الْجُمُعَةِ',
    gradient: ['#0D3D2A', '#1B6B4A'],
  },
  {
    id: 9,
    message: 'Cuma namazınızı kılmayı, bol bol salavat getirmeyi ve Kehf suresini okumayı unutmayın. Cumanız hayırlı olsun!',
    gradient: ['#8B5E3C', '#5C4033'],
  },
  {
    id: 10,
    message: 'Allah\'ım, bu Cuma gününde bize sabır, şükür ve hidayet nasip eyle. Sevdiklerinize hayırlı Cumalar dileyin!',
    arabicQuote: 'اللَّهُمَّ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
    gradient: ['#2176AE', '#14567E'],
  },
];

export const PRAYER_NAMES = ['Sabah', 'Öğle', 'İkindi', 'Akşam', 'Yatsı'];
export const KAZA_PRAYERS = ['Sabah', 'Öğle', 'İkindi', 'Akşam', 'Yatsı', 'Vitir'];

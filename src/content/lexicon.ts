import type { Lexicon, PowerWord } from './types';

/*
 * Power words by topic. Mandarin: simplified Hanzi + tone-marked Pinyin.
 * Punjabi: Gurmukhi + one romanisation used everywhere in this app:
 *   long vowels ā ī ū; ਐ = ai, ਔ = au, ਏ = e, ਓ = o; retroflex ṭ ṭh ḍ ḍh ṇ ṛ;
 *   aspirates with h (kh gh ch jh th dh ph bh); tippi/bindi before a consonant = n (or m before p/b),
 *   nasal vowel at the end of a syllable = ṃ; addak doubles the next consonant.
 * NEEDS NATIVE-SPEAKER REVIEW before launch (Mandarin and Punjabi).
 */

const w = (script: string, translit: string, meaning: string): PowerWord => ({ script, translit, meaning });
const e = (script: string, meaning: string): PowerWord => ({ script, translit: '', meaning });

const lexicon: Lexicon = {
  general: {
    en: [e('perspective', 'a particular way of seeing something'), e('crucial', 'extremely important'), e('nuance', 'a small, subtle difference'), e('vivid', 'clear and full of life'), e('ultimately', 'in the end, when everything is considered')],
    zh: [w('观点', 'guāndiǎn', 'point of view'), w('关键', 'guānjiàn', 'key, crucial'), w('细节', 'xìjié', 'detail'), w('生动', 'shēngdòng', 'vivid, lively'), w('归根结底', 'guīgēn jiédǐ', 'in the final analysis')],
    pa: [w('ਨਜ਼ਰੀਆ', 'nazrīā', 'point of view'), w('ਜ਼ਰੂਰੀ', 'zarūrī', 'necessary, important'), w('ਵੇਰਵਾ', 'vervā', 'detail'), w('ਜੀਵੰਤ', 'jīvant', 'lively, vivid'), w('ਆਖ਼ਰਕਾਰ', 'ākhirkār', 'in the end')],
  },
  food: {
    en: [e('savour', 'to enjoy a taste slowly'), e('aroma', 'a pleasant smell, often of food'), e('hearty', 'large, warm and satisfying'), e('acquired taste', 'something you learn to like over time'), e('comfort food', 'food that makes you feel safe and happy')],
    zh: [w('美味', 'měiwèi', 'delicious'), w('香味', 'xiāngwèi', 'aroma'), w('家常菜', 'jiāchángcài', 'home-style cooking'), w('口味', 'kǒuwèi', 'taste, flavour preference'), w('营养', 'yíngyǎng', 'nutrition')],
    pa: [w('ਸੁਆਦ', 'suād', 'taste, flavour'), w('ਖ਼ੁਸ਼ਬੂ', 'khushbū', 'fragrance, aroma'), w('ਘਰ ਦਾ ਖਾਣਾ', 'ghar dā khāṇā', 'home cooking'), w('ਲੰਗਰ', 'langar', 'community kitchen meal'), w('ਮਸਾਲੇਦਾਰ', 'masāledār', 'spicy')],
  },
  family: {
    en: [e('upbringing', 'how you were raised as a child'), e('bond', 'a close connection between people'), e('generation', 'people born around the same time'), e('cherish', 'to love and protect something'), e('resemble', 'to look or act like someone')],
    zh: [w('亲情', 'qīnqíng', 'family love'), w('长辈', 'zhǎngbèi', 'elders'), w('团聚', 'tuánjù', 'to reunite'), w('传承', 'chuánchéng', 'to pass down'), w('照顾', 'zhàogù', 'to take care of')],
    pa: [w('ਪਰਿਵਾਰ', 'parivār', 'family'), w('ਬਜ਼ੁਰਗ', 'bazurag', 'elders'), w('ਪਿਆਰ', 'piār', 'love'), w('ਸਾਂਝ', 'sānjh', 'togetherness, shared bond'), w('ਸੰਸਕਾਰ', 'sanskār', 'values instilled in upbringing')],
  },
  travel: {
    en: [e('wanderlust', 'a strong wish to travel'), e('itinerary', 'a plan of a journey'), e('breathtaking', 'extremely beautiful'), e('off the beaten track', 'away from tourist places'), e('immerse', 'to involve yourself deeply')],
    zh: [w('旅行', 'lǚxíng', 'to travel'), w('风景', 'fēngjǐng', 'scenery'), w('难忘', 'nánwàng', 'unforgettable'), w('文化差异', 'wénhuà chāyì', 'cultural difference'), w('冒险', 'màoxiǎn', 'adventure, to take a risk')],
    pa: [w('ਸਫ਼ਰ', 'safar', 'journey'), w('ਨਜ਼ਾਰਾ', 'nazārā', 'view, scenery'), w('ਯਾਦਗਾਰ', 'yādgār', 'memorable'), w('ਪਰਦੇਸ', 'pardes', 'foreign land'), w('ਤਜਰਬਾ', 'tajrabā', 'experience')],
  },
  work: {
    en: [e('ambitious', 'wanting strongly to succeed'), e('burnout', 'exhaustion from too much work'), e('collaborate', 'to work together'), e('fulfilling', 'making you feel satisfied'), e('trade-off', 'giving up one thing to gain another')],
    zh: [w('事业', 'shìyè', 'career'), w('压力', 'yālì', 'pressure, stress'), w('合作', 'hézuò', 'to cooperate'), w('成就感', 'chéngjiùgǎn', 'sense of achievement'), w('平衡', 'pínghéng', 'balance')],
    pa: [w('ਮਿਹਨਤ', 'mihnat', 'hard work'), w('ਕਾਮਯਾਬੀ', 'kāmyābī', 'success'), w('ਜ਼ਿੰਮੇਵਾਰੀ', 'zimmevārī', 'responsibility'), w('ਤਣਾਅ', 'taṇāa', 'stress'), w('ਸੰਤੁਲਨ', 'santulan', 'balance')],
  },
  school: {
    en: [e('curiosity', 'a strong wish to know or learn'), e('discipline', 'training yourself to follow rules or habits'), e('mentor', 'an experienced person who guides you'), e('setback', 'a problem that delays progress'), e('breakthrough', 'a sudden important success')],
    zh: [w('学习', 'xuéxí', 'to study, learn'), w('好奇心', 'hàoqíxīn', 'curiosity'), w('老师', 'lǎoshī', 'teacher'), w('进步', 'jìnbù', 'progress'), w('坚持', 'jiānchí', 'to persist')],
    pa: [w('ਪੜ੍ਹਾਈ', 'paṛhāī', 'studies'), w('ਅਧਿਆਪਕ', 'adhiāpak', 'teacher'), w('ਗਿਆਨ', 'giān', 'knowledge'), w('ਉਤਸੁਕਤਾ', 'utsuktā', 'curiosity'), w('ਤਰੱਕੀ', 'tarakkī', 'progress')],
  },
  technology: {
    en: [e('innovation', 'a new idea or method'), e('addictive', 'hard to stop using'), e('convenience', 'being easy and useful'), e('privacy', 'keeping personal things to yourself'), e('double-edged sword', 'something with both good and bad effects')],
    zh: [w('科技', 'kējì', 'technology'), w('方便', 'fāngbiàn', 'convenient'), w('隐私', 'yǐnsī', 'privacy'), w('依赖', 'yīlài', 'to depend on'), w('创新', 'chuàngxīn', 'innovation')],
    pa: [w('ਤਕਨੀਕ', 'taknīk', 'technology'), w('ਸਹੂਲਤ', 'sahūlat', 'convenience'), w('ਨਿੱਜਤਾ', 'nijjtā', 'privacy'), w('ਆਦਤ', 'ādat', 'habit'), w('ਖੋਜ', 'khoj', 'invention, discovery')],
  },
  nature: {
    en: [e('serene', 'calm and peaceful'), e('fragile', 'easily damaged'), e('sustainable', 'able to continue without harm'), e('awe', 'wonder mixed with respect'), e('lush', 'green and full of plants')],
    zh: [w('大自然', 'dà zìrán', 'nature'), w('宁静', 'níngjìng', 'tranquil'), w('环境', 'huánjìng', 'environment'), w('保护', 'bǎohù', 'to protect'), w('壮观', 'zhuàngguān', 'magnificent')],
    pa: [w('ਕੁਦਰਤ', 'kudrat', 'nature'), w('ਹਰਿਆਲੀ', 'hariālī', 'greenery'), w('ਸ਼ਾਂਤੀ', 'shāntī', 'peace'), w('ਵਾਤਾਵਰਣ', 'vātāvaraṇ', 'environment'), w('ਦਰਿਆ', 'dariā', 'river')],
  },
  city: {
    en: [e('bustling', 'busy and full of activity'), e('anonymous', 'not known by name'), e('commute', 'the daily trip to work or school'), e('vibrant', 'full of energy and colour'), e('overwhelming', 'too much to deal with')],
    zh: [w('热闹', 'rènao', 'lively, bustling'), w('拥挤', 'yōngjǐ', 'crowded'), w('节奏', 'jiézòu', 'pace, rhythm'), w('机会', 'jīhuì', 'opportunity'), w('邻居', 'línjū', 'neighbour')],
    pa: [w('ਸ਼ਹਿਰ', 'shahir', 'city'), w('ਰੌਣਕ', 'raunak', 'lively atmosphere'), w('ਭੀੜ', 'bhīṛ', 'crowd'), w('ਮੌਕਾ', 'maukā', 'opportunity'), w('ਗੁਆਂਢੀ', 'guāṇḍhī', 'neighbour')],
  },
  sport: {
    en: [e('resilience', 'the ability to recover quickly'), e('underdog', 'the one expected to lose'), e('teamwork', 'working well as a group'), e('adrenaline', 'the rush of excitement'), e('sportsmanship', 'fair and respectful play')],
    zh: [w('锻炼', 'duànliàn', 'to exercise'), w('比赛', 'bǐsài', 'match, competition'), w('团队', 'tuánduì', 'team'), w('毅力', 'yìlì', 'willpower'), w('输赢', 'shūyíng', 'winning and losing')],
    pa: [w('ਖੇਡ', 'kheḍ', 'game, sport'), w('ਹੌਸਲਾ', 'hauslā', 'courage, spirit'), w('ਮੁਕਾਬਲਾ', 'mukāblā', 'competition'), w('ਟੀਮ', 'ṭīm', 'team'), w('ਜਿੱਤ', 'jitt', 'victory')],
  },
  music: {
    en: [e('melody', 'a tune'), e('nostalgic', 'remembering the past with fondness'), e('rhythm', 'a regular beat'), e('soulful', 'full of deep feeling'), e('resonate', 'to feel meaningful to someone')],
    zh: [w('旋律', 'xuánlǜ', 'melody'), w('歌词', 'gēcí', 'lyrics'), w('怀旧', 'huáijiù', 'nostalgic'), w('感动', 'gǎndòng', 'to be moved'), w('节拍', 'jiépāi', 'beat')],
    pa: [w('ਸੰਗੀਤ', 'sangīt', 'music'), w('ਸੁਰ', 'sur', 'musical note, tune'), w('ਬੋਲ', 'bol', 'lyrics'), w('ਢੋਲ', 'ḍhol', 'drum'), w('ਰੂਹਾਨੀ', 'rūhānī', 'soulful, spiritual')],
  },
  festival: {
    en: [e('festive', 'cheerful, like a celebration'), e('ritual', 'actions done the same way each time'), e('gathering', 'people coming together'), e('heritage', 'traditions passed down'), e('anticipation', 'excited waiting')],
    zh: [w('节日', 'jiérì', 'festival'), w('传统', 'chuántǒng', 'tradition'), w('团圆', 'tuányuán', 'family reunion'), w('热闹', 'rènao', 'lively'), w('习俗', 'xísú', 'custom')],
    pa: [w('ਤਿਉਹਾਰ', 'tiuhār', 'festival'), w('ਪਰੰਪਰਾ', 'paramparā', 'tradition'), w('ਮੇਲਾ', 'melā', 'fair, gathering'), w('ਰੌਣਕ', 'raunak', 'lively atmosphere'), w('ਖ਼ੁਸ਼ੀ', 'khushī', 'joy')],
  },
  friendship: {
    en: [e('loyal', 'always supporting someone'), e('drift apart', 'to slowly lose contact'), e('genuine', 'real and sincere'), e('rapport', 'an easy, friendly understanding'), e('confide', 'to tell someone a secret')],
    zh: [w('友谊', 'yǒuyì', 'friendship'), w('信任', 'xìnrèn', 'trust'), w('真诚', 'zhēnchéng', 'sincere'), w('知己', 'zhījǐ', 'close friend who truly understands you'), w('陪伴', 'péibàn', 'to keep company')],
    pa: [w('ਦੋਸਤੀ', 'dostī', 'friendship'), w('ਯਾਰ', 'yār', 'close friend'), w('ਭਰੋਸਾ', 'bharosā', 'trust'), w('ਵਫ਼ਾਦਾਰ', 'vafādār', 'loyal'), w('ਸਾਥ', 'sāth', 'companionship')],
  },
  health: {
    en: [e('well-being', 'being healthy and happy'), e('routine', 'a usual way of doing things'), e('mindful', 'paying calm attention'), e('energised', 'full of energy'), e('balance', 'the right amount of each thing')],
    zh: [w('健康', 'jiànkāng', 'health'), w('习惯', 'xíguàn', 'habit'), w('睡眠', 'shuìmián', 'sleep'), w('放松', 'fàngsōng', 'to relax'), w('心态', 'xīntài', 'mindset')],
    pa: [w('ਸਿਹਤ', 'sihat', 'health'), w('ਆਰਾਮ', 'ārām', 'rest'), w('ਕਸਰਤ', 'kasrat', 'exercise'), w('ਨੀਂਦ', 'nīnd', 'sleep'), w('ਤੰਦਰੁਸਤ', 'tandrust', 'fit, healthy')],
  },
  money: {
    en: [e('frugal', 'careful not to waste money'), e('splurge', 'to spend a lot on something special'), e('worthwhile', 'worth the time or money'), e('priority', 'what matters most'), e('security', 'feeling safe and protected')],
    zh: [w('省钱', 'shěngqián', 'to save money'), w('消费', 'xiāofèi', 'to consume, spending'), w('价值', 'jiàzhí', 'value'), w('值得', 'zhídé', 'worth it'), w('安全感', 'ānquángǎn', 'sense of security')],
    pa: [w('ਪੈਸਾ', 'paisā', 'money'), w('ਬੱਚਤ', 'bachchat', 'savings'), w('ਖ਼ਰਚ', 'kharach', 'expense'), w('ਕੀਮਤ', 'kīmat', 'price, value'), w('ਲਾਲਚ', 'lālach', 'greed')],
  },
  time: {
    en: [e('fleeting', 'lasting a very short time'), e('procrastinate', 'to delay doing something'), e('in hindsight', 'looking back later'), e('timeless', 'never going out of date'), e('pace', 'speed of movement or change')],
    zh: [w('时间', 'shíjiān', 'time'), w('珍惜', 'zhēnxī', 'to treasure'), w('拖延', 'tuōyán', 'to procrastinate'), w('瞬间', 'shùnjiān', 'an instant'), w('回顾', 'huígù', 'to look back')],
    pa: [w('ਸਮਾਂ', 'samāṃ', 'time'), w('ਪਲ', 'pal', 'moment'), w('ਕਦਰ', 'kadar', 'appreciation, value'), w('ਦੇਰੀ', 'derī', 'delay'), w('ਬੀਤਿਆ', 'bītiā', 'passed, gone by')],
  },
  memory: {
    en: [e('vivid', 'clear and detailed'), e('vaguely', 'not clearly'), e('formative', 'having a big effect on who you become'), e('bittersweet', 'happy and sad at once'), e('relive', 'to experience again in your mind')],
    zh: [w('回忆', 'huíyì', 'memory, to recall'), w('童年', 'tóngnián', 'childhood'), w('印象', 'yìnxiàng', 'impression'), w('深刻', 'shēnkè', 'deep, profound'), w('怀念', 'huáiniàn', 'to miss, cherish the memory of')],
    pa: [w('ਯਾਦ', 'yād', 'memory'), w('ਬਚਪਨ', 'bachpan', 'childhood'), w('ਪੁਰਾਣਾ', 'purāṇā', 'old'), w('ਅਹਿਸਾਸ', 'ahisās', 'feeling'), w('ਮਿੱਠੀ', 'miṭṭhī', 'sweet (fem.)')],
  },
  change: {
    en: [e('adapt', 'to change to fit a new situation'), e('inevitable', 'certain to happen'), e('transformation', 'a complete change'), e('comfort zone', 'where you feel safe and easy'), e('turning point', 'a moment when things change')],
    zh: [w('变化', 'biànhuà', 'change'), w('适应', 'shìyìng', 'to adapt'), w('转折点', 'zhuǎnzhédiǎn', 'turning point'), w('挑战', 'tiǎozhàn', 'challenge'), w('成长', 'chéngzhǎng', 'to grow up, growth')],
    pa: [w('ਬਦਲਾਅ', 'badlāa', 'change'), w('ਚੁਣੌਤੀ', 'chuṇautī', 'challenge'), w('ਹਿੰਮਤ', 'himmat', 'courage'), w('ਨਵਾਂ', 'navāṃ', 'new'), w('ਵਿਕਾਸ', 'vikās', 'growth, development')],
  },
  freedom: {
    en: [e('autonomy', 'the right to decide for yourself'), e('constraint', 'something that limits you'), e('liberating', 'making you feel free'), e('responsibility', 'a duty you must take care of'), e('choice', 'the chance to choose')],
    zh: [w('自由', 'zìyóu', 'freedom'), w('选择', 'xuǎnzé', 'choice'), w('责任', 'zérèn', 'responsibility'), w('限制', 'xiànzhì', 'restriction'), w('独立', 'dúlì', 'independent')],
    pa: [w('ਆਜ਼ਾਦੀ', 'āzādī', 'freedom'), w('ਚੋਣ', 'choṇ', 'choice'), w('ਫ਼ਰਜ਼', 'farz', 'duty'), w('ਪਾਬੰਦੀ', 'pābandī', 'restriction'), w('ਮਰਜ਼ੀ', 'marzī', 'one’s own will')],
  },
  truth: {
    en: [e('honest', 'telling the truth'), e('white lie', 'a small lie told to be kind'), e('integrity', 'being honest and having strong principles'), e('subjective', 'based on personal feelings'), e('evidence', 'facts that show something is true')],
    zh: [w('真相', 'zhēnxiàng', 'the truth (of a matter)'), w('诚实', 'chéngshí', 'honest'), w('谎言', 'huǎngyán', 'lie'), w('主观', 'zhǔguān', 'subjective'), w('证据', 'zhèngjù', 'evidence')],
    pa: [w('ਸੱਚ', 'sachch', 'truth'), w('ਝੂਠ', 'jhūṭh', 'lie'), w('ਇਮਾਨਦਾਰ', 'imāndār', 'honest'), w('ਸਬੂਤ', 'sabūt', 'evidence'), w('ਭਰੋਸੇਯੋਗ', 'bharoseyog', 'trustworthy')],
  },
  happiness: {
    en: [e('content', 'happy with what you have'), e('fulfilment', 'deep satisfaction'), e('gratitude', 'being thankful'), e('fleeting', 'lasting only a short time'), e('simple pleasures', 'small things that bring joy')],
    zh: [w('幸福', 'xìngfú', 'happiness, well-being'), w('满足', 'mǎnzú', 'satisfied'), w('感恩', 'gǎn’ēn', 'grateful'), w('快乐', 'kuàilè', 'joyful'), w('意义', 'yìyì', 'meaning')],
    pa: [w('ਖ਼ੁਸ਼ੀ', 'khushī', 'happiness'), w('ਸੰਤੋਖ', 'santokh', 'contentment'), w('ਸ਼ੁਕਰਾਨਾ', 'shukrānā', 'gratitude'), w('ਚੜ੍ਹਦੀ ਕਲਾ', 'chaṛhdī kalā', 'eternal optimism, high spirits'), w('ਸਕੂਨ', 'sakūn', 'peace of mind')],
  },
  home: {
    en: [e('cosy', 'warm and comfortable'), e('belonging', 'feeling you are part of a place'), e('sanctuary', 'a safe, peaceful place'), e('clutter', 'too many things, untidy'), e('homesick', 'missing home')],
    zh: [w('温暖', 'wēnnuǎn', 'warm'), w('归属感', 'guīshǔgǎn', 'sense of belonging'), w('舒适', 'shūshì', 'comfortable'), w('想家', 'xiǎngjiā', 'homesick'), w('布置', 'bùzhì', 'to arrange, decorate')],
    pa: [w('ਘਰ', 'ghar', 'home'), w('ਆਪਣਾਪਨ', 'āpṇāpan', 'sense of belonging'), w('ਨਿੱਘ', 'niggh', 'warmth'), w('ਵਿਹੜਾ', 'vihṛā', 'courtyard'), w('ਸੁਖ', 'sukh', 'comfort, ease')],
  },
  art: {
    en: [e('expressive', 'showing feelings clearly'), e('interpretation', 'a way of explaining meaning'), e('masterpiece', 'an outstanding work'), e('provocative', 'causing strong reactions'), e('craft', 'skill in making things')],
    zh: [w('艺术', 'yìshù', 'art'), w('创作', 'chuàngzuò', 'to create (art)'), w('灵感', 'línggǎn', 'inspiration'), w('表达', 'biǎodá', 'to express'), w('欣赏', 'xīnshǎng', 'to appreciate')],
    pa: [w('ਕਲਾ', 'kalā', 'art'), w('ਪ੍ਰੇਰਨਾ', 'prernā', 'inspiration'), w('ਰਚਨਾ', 'rachnā', 'creation, composition'), w('ਸੁੰਦਰਤਾ', 'sundartā', 'beauty'), w('ਕਾਰੀਗਰ', 'kārīgar', 'craftsman')],
  },
  language: {
    en: [e('fluent', 'able to speak easily and well'), e('articulate', 'able to express ideas clearly'), e('accent', 'a way of pronouncing words'), e('idiom', 'a phrase with a special meaning'), e('mother tongue', 'the first language you learned')],
    zh: [w('语言', 'yǔyán', 'language'), w('流利', 'liúlì', 'fluent'), w('口音', 'kǒuyīn', 'accent'), w('沟通', 'gōutōng', 'to communicate'), w('母语', 'mǔyǔ', 'mother tongue')],
    pa: [w('ਬੋਲੀ', 'bolī', 'language, dialect'), w('ਮਾਂ-ਬੋਲੀ', 'māṃ-bolī', 'mother tongue'), w('ਲਹਿਜਾ', 'lahijā', 'accent, tone'), w('ਮੁਹਾਵਰਾ', 'muhāvarā', 'idiom'), w('ਗੱਲਬਾਤ', 'gallbāt', 'conversation')],
  },
  future: {
    en: [e('optimistic', 'expecting good things'), e('uncertain', 'not known or decided'), e('aspire', 'to hope to achieve'), e('foresee', 'to know beforehand'), e('legacy', 'what you leave behind')],
    zh: [w('未来', 'wèilái', 'future'), w('梦想', 'mèngxiǎng', 'dream'), w('计划', 'jìhuà', 'plan'), w('希望', 'xīwàng', 'hope'), w('目标', 'mùbiāo', 'goal')],
    pa: [w('ਭਵਿੱਖ', 'bhavikkh', 'future'), w('ਸੁਪਨਾ', 'supnā', 'dream'), w('ਉਮੀਦ', 'umīd', 'hope'), w('ਟੀਚਾ', 'ṭīchā', 'goal'), w('ਯੋਜਨਾ', 'yojnā', 'plan')],
  },
  tradition: {
    en: [e('custom', 'a usual way of behaving in a group'), e('preserve', 'to keep something as it is'), e('outdated', 'no longer useful or modern'), e('roots', 'where you or your family come from'), e('evolve', 'to change slowly over time')],
    zh: [w('传统', 'chuántǒng', 'tradition'), w('文化', 'wénhuà', 'culture'), w('保留', 'bǎoliú', 'to preserve'), w('现代', 'xiàndài', 'modern'), w('根', 'gēn', 'root')],
    pa: [w('ਪਰੰਪਰਾ', 'paramparā', 'tradition'), w('ਸਭਿਆਚਾਰ', 'sabhiāchār', 'culture'), w('ਵਿਰਸਾ', 'virsā', 'heritage'), w('ਰੀਤ', 'rīt', 'custom'), w('ਜੜ੍ਹਾਂ', 'jaṛhāṃ', 'roots')],
  },
  community: {
    en: [e('solidarity', 'support among a group'), e('volunteer', 'to work without being paid'), e('inclusive', 'welcoming everyone'), e('neighbourly', 'friendly and helpful to neighbours'), e('give back', 'to help the people who helped you')],
    zh: [w('社区', 'shèqū', 'community'), w('互相帮助', 'hùxiāng bāngzhù', 'to help each other'), w('志愿者', 'zhìyuànzhě', 'volunteer'), w('包容', 'bāoróng', 'inclusive, tolerant'), w('贡献', 'gòngxiàn', 'contribution')],
    pa: [w('ਭਾਈਚਾਰਾ', 'bhāīchārā', 'community, brotherhood'), w('ਸੇਵਾ', 'sevā', 'selfless service'), w('ਮਦਦ', 'madad', 'help'), w('ਏਕਤਾ', 'ektā', 'unity'), w('ਸਾਂਝੀਵਾਲਤਾ', 'sānjhīvāltā', 'shared fellowship')],
  },
  courage: {
    en: [e('daunting', 'making you feel afraid or unsure'), e('vulnerable', 'easily hurt'), e('bold', 'brave and confident'), e('overcome', 'to succeed against a difficulty'), e('step up', 'to take responsibility when needed')],
    zh: [w('勇气', 'yǒngqì', 'courage'), w('害怕', 'hàipà', 'to be afraid'), w('克服', 'kèfú', 'to overcome'), w('冒险', 'màoxiǎn', 'to take a risk'), w('信心', 'xìnxīn', 'confidence')],
    pa: [w('ਹਿੰਮਤ', 'himmat', 'courage'), w('ਡਰ', 'ḍar', 'fear'), w('ਬਹਾਦਰ', 'bahādar', 'brave'), w('ਹੌਸਲਾ', 'hauslā', 'spirit, morale'), w('ਜਿੱਤਣਾ', 'jittṇā', 'to win, overcome')],
  },
  ethics: {
    en: [e('dilemma', 'a hard choice between two options'), e('justify', 'to show something is reasonable'), e('consequence', 'a result of an action'), e('fairness', 'treating people equally'), e('moral compass', 'your sense of right and wrong')],
    zh: [w('道德', 'dàodé', 'morality'), w('公平', 'gōngpíng', 'fair'), w('后果', 'hòuguǒ', 'consequence'), w('两难', 'liǎngnán', 'dilemma'), w('良心', 'liángxīn', 'conscience')],
    pa: [w('ਨੈਤਿਕਤਾ', 'naitiktā', 'ethics'), w('ਇਨਸਾਫ਼', 'insāf', 'justice'), w('ਨਤੀਜਾ', 'natījā', 'result, consequence'), w('ਜ਼ਮੀਰ', 'zamīr', 'conscience'), w('ਦੁਬਿਧਾ', 'dubidhā', 'dilemma')],
  },
  mind: {
    en: [e('consciousness', 'being aware of yourself and the world'), e('paradox', 'something that seems to contradict itself'), e('identity', 'who you are'), e('perception', 'how you notice and understand things'), e('profound', 'very deep and serious')],
    zh: [w('意识', 'yìshí', 'consciousness'), w('矛盾', 'máodùn', 'contradiction'), w('身份', 'shēnfèn', 'identity'), w('存在', 'cúnzài', 'existence'), w('深奥', 'shēn’ào', 'profound, abstruse')],
    pa: [w('ਚੇਤਨਾ', 'chetnā', 'consciousness'), w('ਪਛਾਣ', 'pachhāṇ', 'identity'), w('ਹੋਂਦ', 'hond', 'existence'), w('ਵਿਰੋਧਾਭਾਸ', 'virodhābhās', 'paradox'), w('ਡੂੰਘਾ', 'ḍūnghā', 'deep')],
  },
};

export default lexicon;

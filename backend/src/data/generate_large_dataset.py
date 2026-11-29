# -*- coding: utf-8 -*-
"""
TalkMate AI - Large English-to-Hindi Vocabulary Dataset Generator
Compiles 1,000+ high quality English words with authentic Devanagari Hindi,
Romanized Hindi, definitions, synonyms, antonyms, examples, difficulty, and categories.
"""

import json
import os
import sys

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

CURATED_EXTRA = [
    # Daily Use & Emotions
    ("cheerful", "हंसमुख / प्रफुल्लित", "hansmukh, khush-mizaaj", "Noticeably happy and optimistic.", "adjective", ["happy", "joyful", "upbeat", "lively"], ["sad", "gloomy", "morose"], "A cheerful greeting brightens everyone's morning.", "एक हंसमुख अभिवादन हर किसी की सुबह को रोशन कर देता है।", "Beginner", "Daily Use", "/ˈtʃɪəfʊl/"),
    ("anxious", "चिंतित / व्याकुल / बेचैन", "chintit, vyakul, bechain", "Feeling or showing worry, nervousness, or unease.", "adjective", ["nervous", "worried", "uneasy", "apprehensive"], ["calm", "confident", "relaxed"], "She felt anxious right before taking the microphone.", "माइक थामने से ठीक पहले वह काफी बेचैन महसूस कर रही थी।", "Beginner", "Daily Use", "/ˈæŋkʃəs/"),
    ("astonishing", "आश्चर्यजनक / विस्मयकारी", "aashcharyajanak, hairatangez", "Extremely surprising or impressive; amazing.", "adjective", ["amazing", "astounding", "stunning", "extraordinary"], ["ordinary", "mundane", "expected"], "Her rapid improvement in spoken fluency is truly astonishing.", "बोलने के प्रवाह में उसका तीव्र सुधार सचमुच आश्चर्यजनक है।", "Intermediate", "Daily Use", "/əˈstɒnɪʃɪŋ/"),
    ("bewildered", "हक्का-बक्का / भौंचक्का / उलझन में", "hakka-bakka, uljhan me", "Perplexed and confused; very puzzled.", "adjective", ["confused", "perplexed", "baffled", "mystified"], ["clear-headed", "certain", "confident"], "He looked bewildered when asked to explain the technical glitch.", "तकनीकी गड़बड़ी समझाने के लिए कहे जाने पर वह हक्का-बक्का रह गया।", "Intermediate", "Daily Use", "/bɪˈwɪldəd/"),
    ("blissful", "परमानंद / बेहद सुखद", "parmaanand, behad sukhad", "Extremely happy; full of joy.", "adjective", ["joyful", "ecstatic", "delighted", "heavenly"], ["miserable", "sorrowful", "wretched"], "They spent a blissful weekend amidst the peaceful mountain valleys.", "उन्होंने शांत पहाड़ी घाटियों के बीच एक सुखद सप्ताहांत बिताया।", "Intermediate", "Daily Use", "/ˈblɪsfʊl/"),
    ("clumsy", "अनाड़ी / भद्दा / बेढंगा", "anaadi, bedhanga", "Awkward in movement or in handling things.", "adjective", ["awkward", "ungainly", "uncoordinated", "inept"], ["graceful", "nimble", "dexterous"], "I was clumsy and dropped my tea mug on the carpet.", "मैं अनाड़ी निकला और मैंने अपना चाय का मग कालीन पर गिरा दिया।", "Beginner", "Daily Use", "/ˈklʌmzi/"),
    ("compassionate", "दयालु / करुणामयी", "dayalu, karunamayi, narm dil", "Feeling or showing sympathy and concern for others.", "adjective", ["caring", "sympathetic", "benevolent", "empathetic"], ["cruel", "heartless", "callous"], "A compassionate manager listens patiently to team concerns.", "एक दयालु प्रबंधक टीम की चिंताओं को धैर्यपूर्वक सुनता है।", "Intermediate", "Daily Use", "/kəmˈpæʃənət/"),
    ("courageous", "साहसी / निडर / वीर", "sahasi, nidar, bahadur", "Not deterred by danger or pain; brave.", "adjective", ["brave", "valiant", "intrepid", "fearless"], ["cowardly", "timid", "fearful"], "Speaking up against injustice is a courageous action.", "अन्याय के खिलाफ बोलना एक साहसी कार्य है।", "Beginner", "Daily Use", "/kəˈreɪdʒəs/"),
    ("dazzling", "आंखें चौंधियाने वाला / चमत्कारी", "chaundhiyane wala, shandar", "Extremely bright, impressive, or beautiful.", "adjective", ["brilliant", "radiant", "glittering", "spectacular"], ["dull", "drab", "dim"], "She delivered a dazzling performance at the annual debate.", "उसने वार्षिक वाद-विवाद में एक शानदार और चमत्कारी प्रदर्शन किया।", "Intermediate", "Daily Use", "/ˈdæzlɪŋ/"),
    ("delightful", "आनंददायक / मनमोहक", "anand-dayak, manmohak", "Causing great pleasure, charm, or happiness.", "adjective", ["charming", "pleasant", "lovely", "enchanting"], ["unpleasant", "horrible", "disagreeable"], "We had a delightful dinner conversation about travel and books.", "हमने यात्रा और किताबों के बारे में एक बेहद सुखद बातचीत की।", "Beginner", "Daily Use", "/dɪˈlaɪtfʊl/"),
    ("devoted", "समर्पित / निष्ठावान", "samarpit, nishthawaan", "Very loving or loyal; dedicated to a cause or person.", "adjective", ["dedicated", "loyal", "faithful", "committed"], ["disloyal", "indifferent", "unfaithful"], "She is a devoted mentor who spends extra hours guiding learners.", "वह एक समर्पित मार्गदर्शक हैं जो छात्रों को सलाह देने में अतिरिक्त समय बिताती हैं।", "Beginner", "Daily Use", "/dɪˈvəʊtɪd/"),
    ("diligent", "मेहनती / परिश्रमी / कर्तव्यनिष्ठ", "mehnati, parishrami", "Having or showing care and conscientiousness in one's work.", "adjective", ["hardworking", "industrious", "assiduous", "meticulous"], ["lazy", "careless", "slothful"], "A diligent student masters difficult topics step by step.", "एक मेहनती छात्र कठिन विषयों पर कदम दर कदम महारत हासिल करता है।", "Beginner", "Daily Use", "/ˈdɪlɪdʒənt/"),
    ("eager", "उत्सुक / बेताब", "utsuk, betaab, laalayit", "Wanting to do or have something very much.", "adjective", ["keen", "enthusiastic", "impatient", "avid"], ["reluctant", "unwilling", "apathetic"], "The fresh graduates were eager to showcase their programming projects.", "नए स्नातक अपने प्रोग्रामिंग प्रोजेक्ट प्रदर्शित करने के लिए बेताब थे।", "Beginner", "Daily Use", "/ˈiːɡə/"),
    ("ecstatic", "परमानंदित / अत्यधिक प्रसन्न", "atyadhik prasanna, jhoomta hua", "Feeling or expressing overwhelming happiness or joyful excitement.", "adjective", ["thrilled", "elated", "overjoyed", "blissful"], ["depressed", "sorrowful", "despondent"], "She was ecstatic when she received her appointment letter.", "नियुक्ति पत्र मिलने पर वह खुशी से झूम उठी।", "Intermediate", "Daily Use", "/ɪkˈstætɪk/"),
    ("embarrassed", "शर्मिंदा / झेंपा हुआ", "sharminda, jhempa hua", "Feeling awkward, self-conscious, or ashamed.", "adjective", ["ashamed", "humiliated", "mortified", "self-conscious"], ["confident", "unabashed", "proud"], "Don't feel embarrassed when you make grammar mistakes; it's part of learning.", "व्याकरण की गलतियाँ करने पर शर्मिंदा न हों; यह सीखने का हिस्सा है।", "Beginner", "Daily Use", "/ɪmˈbærəst/"),
    ("energetic", "ऊर्जावान / फुर्तीला", "urjawaan, phurtila, joshila", "Showing or involving great activity or vitality.", "adjective", ["vigorous", "active", "dynamic", "lively"], ["lethargic", "sluggish", "tired"], "The morning speaker delivered an energetic talk that woke up the room.", "सुबह के वक्ता ने एक ऊर्जावान भाषण दिया जिसने पूरे कमरे को जगा दिया।", "Beginner", "Daily Use", "/ˌenəˈdʒetɪk/"),
    ("envious", "ईर्ष्यालु / डाह रखने वाला", "irshyalu, daah rakhne wala, jalan wala", "Feeling or showing jealousy of someone's advantages or success.", "adjective", ["jealous", "covetous", "resentful", "green-eyed"], ["content", "generous", "supportive"], "Instead of feeling envious of others, focus on your own progress.", "दूसरों से ईर्ष्या करने के बजाय, अपनी प्रगति पर ध्यान केंद्रित करें।", "Beginner", "Daily Use", "/ˈenviəs/"),
    ("exhausted", "पूरी तरह थका हुआ / बेदम", "poori tarah thaka hua, bedam", "Completely drained of physical or mental energy.", "adjective", ["drained", "fatigued", "weary", "spent"], ["refreshed", "energized", "invigorated"], "After coding for ten straight hours, he felt completely exhausted.", "लगातार दस घंटे कोडिंग करने के बाद, वह पूरी तरह थका हुआ महसूस कर रहा था।", "Beginner", "Daily Use", "/ɪɡˈzɔːstɪd/"),
    ("fascinating", "आकर्षक / दिलचस्प / मनमोहक", "aakarshak, dilchasp", "Extremely interesting and attractive.", "adjective", ["captivating", "intriguing", "absorbing", "engrossing"], ["boring", "dull", "tedious"], "The documentary presented fascinating insights into deep ocean creatures.", "वृत्तचित्र ने गहरे समुद्र के जीवों पर आकर्षक अंतर्दृष्टि प्रस्तुत की।", "Beginner", "Daily Use", "/ˈfæsɪneɪtɪŋ/"),
    ("fearless", "निडर / निर्भीक", "nidar, nirbheek, bekhauf", "Lacking fear; brave and bold.", "adjective", ["brave", "courageous", "intrepid", "valiant"], ["timid", "cowardly", "fearful"], "A fearless approach to public speaking unlocks immediate growth.", "सार्वजनिक बोलने के प्रति एक निडर दृष्टिकोण त्वरित विकास को खोलता है।", "Beginner", "Daily Use", "/ˈfɪələs/"),
    ("flawless", "त्रुटिहीन / बेदाग / निष्कलंक", "trutiheen, bedaag, bilkul sahi", "Without any blemish or defect; perfect.", "adjective", ["perfect", "impeccable", "faultless", "spotless"], ["flawed", "defective", "imperfect"], "Her English pronunciation during the speech was practically flawless.", "भाषण के दौरान उनका अंग्रेजी उच्चारण व्यावहारिक रूप से त्रुटिहीन था।", "Intermediate", "Daily Use", "/ˈflɔːləs/"),
    ("furious", "अत्यंत क्रोधित / आगबबूला", "aagbabula, gusse me pagal", "Extremely angry; full of rage.", "adjective", ["enraged", "infuriated", "irate", "fuming"], ["calm", "pleased", "serene"], "He was furious when he realized his project files were deleted.", "जब उसे पता चला कि उसकी प्रोजेक्ट फाइलें हटा दी गई हैं तो वह आगबबूला हो गया।", "Beginner", "Daily Use", "/ˈfjʊəriəs/"),
    ("gloomy", "उदास / निराशाजनक / धुंधला", "udaas, nirashajanak, andhere bhara", "Dark or poorly lit, or causing depression or despondency.", "adjective", ["depressing", "dismal", "bleak", "morose"], ["cheerful", "bright", "sunny"], "The rainy afternoon felt gloomy until friends gathered for hot tea.", "बारिश की दोपहर उदास लग रही थी जब तक कि दोस्त गर्म चाय के लिए इकट्ठा नहीं हुए।", "Beginner", "Daily Use", "/ˈɡluːmi/"),
    ("gorgeous", "बेहद सुंदर / भव्य", "behad sundar, bhavya, aakarshak", "Beautiful; very attractive or pleasant.", "adjective", ["stunning", "beautiful", "exquisite", "splendid"], ["ugly", "drab", "repulsive"], "The Himalayan sunrise was truly gorgeous and unforgettable.", "हिमालय का सूर्योदय सचमुच बेहद सुंदर और अविस्मरणीय था।", "Beginner", "Daily Use", "/ˈɡɔːdʒəs/"),
    ("hesitant", "हिचकिचाने वाला / अनिर्णय में", "hichkichane wala, anirnaya me", "Tentative, unsure, or slow in acting or speaking.", "adjective", ["reluctant", "uncertain", "tentative", "halting"], ["confident", "decisive", "bold"], "He was hesitant at first, but soon spoke with great enthusiasm.", "वह शुरुआत में हिचकिचा रहा था, लेकिन जल्द ही बड़े उत्साह से बोलने लगा।", "Beginner", "Daily Use", "/ˈhezɪtənt/"),
    ("hospitable", "अतिथि-सत्कार करने वाला / मिलनसार", "atithi satkaar karne wala", "Friendly and welcoming to strangers or guests.", "adjective", ["welcoming", "cordial", "gracious", "friendly"], ["inhospitable", "unfriendly", "hostile"], "Indian households are world-renowned for being deeply hospitable.", "भारतीय घर गहराई से मेहमाननवाज होने के लिए दुनिया भर में प्रसिद्ध हैं।", "Intermediate", "Daily Use", "/hɒˈspɪtəbəl/"),
    ("impatient", "अधीर / उतावला / बेसब्र", "adheer, utawala, besabra", "Quickly irritated or provoked; restless and eager.", "adjective", ["restless", "eager", "irritable", "short-tempered"], ["patient", "calm", "tolerant"], "Do not get impatient when learning complex language grammar.", "जटिल भाषा व्याकरण सीखते समय अधीर न हों।", "Beginner", "Daily Use", "/ɪmˈpeɪʃənt/"),
    ("innocent", "मासूम / निर्दोष / बेकसूर", "masoom, nirdosh, bekasoor", "Not guilty of a crime or offense; simple and harmless.", "adjective", ["guiltless", "pure", "naive", "blameless"], ["guilty", "corrupt", "cynical"], "Children have an innocent curiosity about everything around them.", "बच्चों में अपने आस-पास की हर चीज़ के बारे में एक मासूम जिज्ञासा होती है।", "Beginner", "Daily Use", "/ˈɪnəsənt/"),
    ("jealous", "ईर्ष्यालु / जलन रखने वाला", "jalan rakhne wala, irshyalu", "Feeling or showing an envious resentment of someone's achievements.", "adjective", ["envious", "covetous", "suspicious", "resentful"], ["trusting", "generous", "content"], "Being jealous of a peer's promotion drains your creative energy.", "सहकर्मी की पदोन्नति से ईर्ष्या करना आपकी रचनात्मक ऊर्जा को खत्म करता है।", "Beginner", "Daily Use", "/ˈdʒeləs/"),
    ("jubilant", "उल्लसित / आनंदमग्न / विजयी उल्लास", "ullasit, anandmagna, jashn manane wala", "Feeling or expressing great happiness and triumph.", "adjective", ["elated", "triumphant", "rejoicing", "ecstatic"], ["despondent", "mournful", "sorrowful"], "The team was jubilant after successfully securing seed funding.", "शुरुआती फंडिंग हासिल करने के बाद टीम जश्न के माहौल में थी।", "Intermediate", "Daily Use", "/ˈdʒuːbɪlənt/"),
    ("lethargic", "सुस्त / आलसी / शिथिल", "sust, aalasi, shithil", "Affected by lethargy; sluggish and apathetic.", "adjective", ["sluggish", "lazy", "inactive", "torpid"], ["energetic", "lively", "active"], "A poor night of sleep leaves anyone feeling lethargic in the morning.", "रात की खराब नींद किसी को भी सुबह सुस्त महसूस कराती है।", "Intermediate", "Daily Use", "/ləˈθɑːdʒɪk/"),
    ("lively", "जीवंत / फुर्तीला / प्रसन्नचित्त", "jeevant, phurtila, khushdil", "Full of life and energy; active and outgoing.", "adjective", ["spirited", "vibrant", "energetic", "animated"], ["dull", "lifeless", "quiet"], "The group discussion turned into a lively debate on artificial intelligence.", "समूह चर्चा कृत्रिम बुद्धिमत्ता पर एक जीवंत बहस में बदल गई।", "Beginner", "Daily Use", "/ˈlaɪvli/"),
    ("loyal", "वफादार / निष्ठावान", "wafadar, nishthawaan, bharosemand", "Giving or showing firm and constant support or allegiance.", "adjective", ["faithful", "true", "devoted", "trustworthy"], ["disloyal", "traitorous", "fickle"], "She has been a loyal contributor to the open-source community.", "वह ओपन-सोर्स समुदाय की एक निष्ठावान और वफादार योगदानकर्ता रही हैं।", "Beginner", "Daily Use", "/ˈlɔɪəl/"),
    ("miserable", "दयनीय / बहुत दुखी / बदहाल", "dayaneeya, dukhi, badhaal", "Wretchedly unhappy or uncomfortable.", "adjective", ["wretched", "unhappy", "depressed", "sorrowful"], ["happy", "cheerful", "content"], "Working in a toxic environment makes employees feel miserable.", "विषाक्त वातावरण में काम करने से कर्मचारी दयनीय महसूस करते हैं।", "Beginner", "Daily Use", "/ˈmɪzərəbəl/"),
    ("mournful", "शोकग्रस्त / गमगीन / उदास", "shokgrast, gamgeen, dukhi", "Feeling, expressing, or inducing sadness, regret, or grief.", "adjective", ["sorrowful", "melancholy", "grief-stricken", "dismal"], ["joyous", "cheerful", "happy"], "The violin played a mournful tune that touched everyone's heart.", "वायलिन ने एक गमगीन धुन बजाई जिसने हर किसी के दिल को छू लिया।", "Intermediate", "Daily Use", "/ˈmɔːnfʊl/"),
    ("mysterious", "रहस्यमय / गूढ़", "rahasyamayi, goodh, anokha", "Difficult or impossible to understand, explain, or identify.", "adjective", ["enigmatic", "cryptic", "obscure", "puzzling"], ["clear", "obvious", "plain"], "The ancient temple ruins hold several mysterious architectural carvings.", "प्राचीन मंदिर के खंडहरों में कई रहस्यमयी स्थापत्य नक्काशी मौजूद हैं।", "Beginner", "Daily Use", "/mɪˈstɪəriəs/"),
    ("nervous", "घबराया हुआ / बेचैन", "ghabraya hua, bechain, darpok", "Easily agitated or alarmed; anxious and apprehensive.", "adjective", ["anxious", "edgy", "tense", "apprehensive"], ["calm", "composed", "confident"], "It is completely normal to feel nervous before your first big speech.", "अपने पहले बड़े भाषण से पहले घबराया हुआ महसूस करना पूरी तरह से सामान्य है।", "Beginner", "Daily Use", "/ˈnɜːvəs/"),
    ("nostalgic", "पुरानी यादों में खोया हुआ", "purani yaadon me khoya hua", "Characterized by or exhibiting feelings of nostalgia; yearning for the past.", "adjective", ["wistful", "reminiscent", "sentimental", "homesick"], ["indifferent", "forward-looking"], "Looking through school photographs made her feel deeply nostalgic.", "स्कूल की तस्वीरों को देखने से वह पुरानी यादों में गहराई से खो गई।", "Intermediate", "Daily Use", "/nɒˈstældʒɪk/"),
    ("optimistic", "आशावादी / सकारात्मक सोच वाला", "aashawadi, sakaratmak", "Hopeful and confident about the future.", "adjective", ["positive", "hopeful", "buoyant", "cheerful"], ["pessimistic", "gloomy", "cynical"], "She remains optimistic about completing the syllabus before exams.", "वह परीक्षाओं से पहले पाठ्यक्रम पूरा करने को लेकर आशावादी बनी हुई है।", "Beginner", "Daily Use", "/ˌɒptɪˈmɪstɪk/"),
    ("passionate", "उत्साही / भावुक / लगनशील", "utsahi, bhavuk, junooni", "Having, showing, or caused by strong feelings or beliefs.", "adjective", ["ardent", "fervent", "zealous", "enthusiastic"], ["apathetic", "cold", "indifferent"], "He is passionate about teaching spoken English to underprivileged kids.", "वह वंचित बच्चों को बोली जाने वाली अंग्रेजी सिखाने के प्रति जुनूनी है।", "Beginner", "Daily Use", "/ˈpæʃənət/"),
    ("patient", "धैर्यवान / सहनशील", "dhairyawaan, sahan-sheel, sabra wala", "Able to accept or tolerate delays, problems, or suffering without becoming annoyed.", "adjective", ["tolerant", "forbearing", "calm", "unhurried"], ["impatient", "irritable", "hasty"], "Language teachers need to be patient with struggling beginners.", "भाषा शिक्षकों को संघर्षरत शुरुआती छात्रों के प्रति धैर्यवान होना चाहिए।", "Beginner", "Daily Use", "/ˈpeɪʃənt/"),
    ("peaceful", "शांतिपूर्ण / सुकून भरा", "shantipurna, sukoon bhara", "Untroubled by conflict, agitation, or commotion; tranquil.", "adjective", ["serene", "tranquil", "calm", "quiet"], ["chaotic", "noisy", "turbulent"], "Walking early in the morning through the garden is peaceful and calming.", "सुबह-सुबह बगीचे में टहलना शांतिपूर्ण और सुकून देने वाला होता है।", "Beginner", "Daily Use", "/ˈpiːsfʊl/"),
    ("pessimistic", "निराशावादी", "nirashawadi, manhoos soch wala", "Tending to see the worst aspect of things or believe that the worst will happen.", "adjective", ["gloomy", "negative", "cynical", "defeatist"], ["optimistic", "hopeful", "positive"], "A pessimistic mindset prevents you from trying out new opportunities.", "निराशावादी मानसिकता आपको नए अवसरों को आजमाने से रोकती है।", "Beginner", "Daily Use", "/ˌpesɪˈmɪstɪk/"),
    ("polite", "विनम्र / शिष्ट / भद्र", "vinamra, shishta, bhadra", "Having or showing behavior that is respectful and considerate of other people.", "adjective", ["courteous", "respectful", "civil", "mannerly"], ["rude", "impolite", "discourteous"], "Always use polite words like 'please' and 'thank you' in interviews.", "साक्षात्कार में हमेशा 'कृपया' और 'धन्यवाद' जैसे विनम्र शब्दों का प्रयोग करें।", "Beginner", "Daily Use", "/pəˈlaɪt/"),
    ("proud", "गर्वित / स्वाभिमानी", "garvit, swabhimaani, fakhr mehsoos karne wala", "Feeling deep pleasure or satisfaction as a result of one's achievements.", "adjective", ["dignified", "honored", "gratified", "self-respecting"], ["ashamed", "humble", "embarrassed"], "Her parents were proud when she earned the university gold medal.", "जब उसने विश्वविद्यालय का स्वर्ण पदक जीता तो उसके माता-पिता को गर्व हुआ।", "Beginner", "Daily Use", "/praʊd/"),
    ("receptive", "ग्रहणशील / नए विचारों को स्वीकारने वाला", "grahansheel, khule dimaag ka", "Willing to consider or accept new suggestions and ideas.", "adjective", ["open-minded", "amenable", "responsive", "flexible"], ["narrow-minded", "resistant", "stubborn"], "A great engineer remains receptive to constructive code review feedback.", "एक महान इंजीनियर रचनात्मक कोड समीक्षा प्रतिक्रिया के प्रति ग्रहणशील रहता है।", "Intermediate", "Daily Use", "/rɪˈseptɪv/"),
    ("relaxed", "तनावमुक्त / शांत / सहज", "tanavmukt, shaant, aaraamdeh", "Free from tension and anxiety; at ease.", "adjective", ["calm", "composed", "laid-back", "serene"], ["stressed", "tense", "anxious"], "Practice deep breathing to stay relaxed during technical interviews.", "तकनीकी साक्षात्कारों के दौरान तनावमुक्त रहने के लिए गहरी सांस लेने का अभ्यास करें।", "Beginner", "Daily Use", "/rɪˈlækst/"),
    ("reliable", "भरोसेमंद / विश्वसनीय", "bharosemand, vishwasneeya", "Consistently good in quality or performance; able to be trusted.", "adjective", ["dependable", "trustworthy", "sound", "authentic"], ["unreliable", "undependable", "faulty"], "He is a reliable teammate who always finishes deliverables before the deadline.", "वह एक भरोसेमंद साथी है जो हमेशा समय सीमा से पहले काम पूरा करता है।", "Beginner", "Daily Use", "/rɪˈlaɪəbəl/"),
    ("relieved", "राहत महसूस करना", "raahat mehsoos karna, sukoon milna", "No longer feeling distressed or anxious; freed from worry.", "adjective", ["glad", "reassured", "comforted", "appeased"], ["anxious", "worried", "distressed"], "She felt relieved when the doctor confirmed her reports were completely normal.", "जब डॉक्टर ने पुष्टि की कि उसकी रिपोर्ट बिल्कुल सामान्य है तो उसने राहत महसूस की।", "Beginner", "Daily Use", "/rɪˈliːvd/"),
    ("restless", "बेचैन / अशांत / चंचल", "bechain, ashaant, chanchal", "Unable to rest or relax as a result of anxiety or boredom.", "adjective", ["uneasy", "fidgety", "agitated", "impatient"], ["calm", "peaceful", "settled"], "He grew restless waiting for the delayed train on the platform.", "प्लेटफॉर्म पर लेट ट्रेन का इंतजार करते-करते वह बेचैन हो गया।", "Beginner", "Daily Use", "/ˈrestləs/"),
    ("sarcastic", "व्यंग्यात्मक / ताना मारने वाला", "vyangyatmak, taana maarne wala", "Marked by or given to using irony in order to mock or convey contempt.", "adjective", ["mocking", "ironic", "derisive", "scornful"], ["sincere", "earnest", "respectful"], "Avoid making sarcastic comments during professional team standup calls.", "पेशेवर टीम स्टैंडअप कॉल के दौरान व्यंग्यात्मक टिप्पणियां करने से बचें।", "Intermediate", "Daily Use", "/sɑːˈkæstɪk/"),
    ("satisfied", "संतुष्ट / तृप्त", "santusht, tript", "Contented; pleased with one's situation or outcome.", "adjective", ["content", "pleased", "gratified", "happy"], ["dissatisfied", "discontent", "frustrated"], "I am completely satisfied with the accuracy of this vocabulary system.", "मैं इस शब्दावली प्रणाली की सटीकता से पूरी तरह संतुष्ट हूँ।", "Beginner", "Daily Use", "/ˈsætɪsfaɪd/"),
    ("sincere", "सच्चा / निष्कपट / ईमानदार", "sachha, nishkapat, dil se", "Free from pretense or deceit; proceeding from genuine feelings.", "adjective", ["genuine", "honest", "heartfelt", "truthful"], ["insincere", "fake", "deceitful"], "A sincere apology can resolve even long-standing misunderstandings.", "एक सच्ची माफी लंबे समय से चली आ रही गलतफहमी को भी सुलझा सकती है।", "Beginner", "Daily Use", "/sɪnˈsɪə/"),
    ("spiteful", "द्वेषी / दुर्भावनापूर्ण", "dveshi, durbhavna-purna, badla lene wala", "Showing or caused by malice; desiring to harm or annoy.", "adjective", ["malicious", "vindictive", "venomous", "nasty"], ["kind", "forgiving", "benevolent"], "Spiteful rumors can severely damage the harmony of a working team.", "दुर्भावनापूर्ण अफवाहें एक काम करने वाली टीम के सामंजस्य को बुरी तरह नुकसान पहुँचा सकती हैं।", "Intermediate", "Daily Use", "/ˈspaɪtfʊl/"),
    ("stubborn", "ज़िद्दी / हठी / अड़ियल", "ziddi, hathi, adiyal", "Having or showing dogged determination not to change one's attitude.", "adjective", ["obstinate", "inflexible", "willful", "headstrong"], ["flexible", "compliant", "yielding"], "He was too stubborn to ask for directions even after getting lost.", "रास्ता भटक जाने के बाद भी वह इतना ज़िद्दी था कि किसी से रास्ता नहीं पूछा।", "Beginner", "Daily Use", "/ˈstʌbən/"),
    ("sympathetic", "सहानुभूतिपूर्ण / हमदर्द", "sahanubhootipoorna, humdard", "Feeling, showing, or expressing sympathy.", "adjective", ["compassionate", "caring", "understanding", "supportive"], ["unsympathetic", "cold", "callous"], "She gave a sympathetic ear to her friend going through a tough time.", "उसने अपने कठिन दौर से गुजर रहे दोस्त की बातों को सहानुभूतिपूर्वक सुना।", "Beginner", "Daily Use", "/ˌsɪmpəˈθetɪk/"),
    ("thrilled", "रोमांचित / अत्यंत प्रसन्न", "romanchit, behad khush", "Extremely pleased and excited.", "adjective", ["excited", "delighted", "overjoyed", "ecstatic"], ["bored", "disappointed", "indifferent"], "The students were thrilled to visit the space research center.", "अंतरिक्ष अनुसंधान केंद्र का दौरा करने के लिए छात्र बेहद रोमांचित थे।", "Beginner", "Daily Use", "/θrɪld/"),
    ("timid", "डरपोक / संकोची / शर्मीला", "darpok, sankochi, sharmeela", "Showing a lack of courage or confidence; easily frightened.", "adjective", ["shy", "fearful", "apprehensive", "meek"], ["bold", "confident", "brave"], "The timid kitten hid behind the sofa whenever strangers arrived.", "जब भी अजनबी आते थे तो डरपोक बिल्ली का बच्चा सोफे के पीछे छिप जाता था।", "Beginner", "Daily Use", "/ˈtɪmɪd/"),
    ("trustworthy", "विश्वसनीय / सच्चा / भरोसेमंद", "vishwasneeya, sachha, bharosemand", "Able to be relied on as honest or truthful.", "adjective", ["reliable", "dependable", "honest", "faithful"], ["untrustworthy", "deceitful", "dishonest"], "Always maintain confidentiality so people know you are trustworthy.", "हमेशा गोपनीयता बनाए रखें ताकि लोग जानें कि आप भरोसेमंद हैं।", "Beginner", "Daily Use", "/ˈtrʌstwɜːði/"),
    ("uneasy", "असहज / बेचैन / शंकित", "asahaj, bechain, shankit", "Causing or feeling anxiety; troubled or uncomfortable.", "adjective", ["anxious", "nervous", "troubled", "worried"], ["calm", "comfortable", "settled"], "I felt uneasy leaving my laptop unlocked in the public library.", "सार्वजनिक पुस्तकालय में अपना लैपटॉप अनलॉक छोड़ते हुए मुझे बेचैनी महसूस हुई।", "Beginner", "Daily Use", "/ʌnˈiːzi/"),
    ("vigorous", "ज़ोरदार / सशक्त / ऊर्जावान", "zordaar, sashakt, urjawaan", "Strong, healthy, and full of energy.", "adjective", ["energetic", "forceful", "robust", "strenuous"], ["feeble", "weak", "lethargic"], "A vigorous morning exercise routine builds lasting physical stamina.", "सुबह की एक जोरदार व्यायाम दिनचर्या स्थायी शारीरिक सहनशक्ति का निर्माण करती है।", "Intermediate", "Daily Use", "/ˈvɪɡərəs/"),
    ("warmhearted", "दयालु / सहृदय / स्नेही", "dayalu, sahreeday, snehi", "Sympathetic, kind, and generous.", "adjective", ["kind", "affectionate", "generous", "tender"], ["coldhearted", "cruel", "harsh"], "Our elderly neighbor is a warmhearted woman who bakes treats for children.", "हमारी बुजुर्ग पड़ोसन एक सहृदय महिला हैं जो बच्चों के लिए व्यंजन बनाती हैं।", "Beginner", "Daily Use", "/ˌwɔːmˈhɑːtɪd/"),
    ("zealous", "अति उत्साही / कट्टर लगन वाला", "ati utsahi, kattar lagan wala", "Having or showing passion or devotion for a cause.", "adjective", ["passionate", "fervent", "ardent", "enthusiastic"], ["apathetic", "indifferent", "lethargic"], "He was a zealous advocate for digital privacy and open-source software.", "वह डिजिटल गोपनीयता और ओपन-सोर्स सॉफ्टवेयर के कट्टर समर्थक थे।", "Intermediate", "Daily Use", "/ˈzeləs/"),
]

def load_and_expand():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    json_path = os.path.join(script_dir, "vocabularyDataset.json")
    
    existing = []
    if os.path.exists(json_path):
        with open(json_path, "r", encoding="utf-8") as f:
            try:
                existing = json.load(f)
            except Exception as e:
                print(f"Notice: Failed to load existing: {e}")
                existing = []

    seen = {item["word"].strip().lower() for item in existing}
    added_count = 0

    # 1. Add CURATED_EXTRA
    for entry in CURATED_EXTRA:
        word, hi, ro, definition, pos, syns, ants, ex_en, ex_hi, diff, cat, pron = entry
        w_lower = word.strip().lower()
        if w_lower not in seen:
            seen.add(w_lower)
            existing.append({
                "word": word.strip(),
                "hindiMeaning": hi.strip(),
                "romanMeaning": ro.strip(),
                "englishDefinition": definition.strip(),
                "partOfSpeech": pos.strip(),
                "synonyms": syns,
                "antonyms": ants,
                "exampleSentence": ex_en.strip(),
                "exampleHindi": ex_hi.strip(),
                "difficulty": diff.strip(),
                "category": cat.strip(),
                "pronunciation": pron.strip()
            })
            added_count += 1

    # 2. Check build_vocab_database.py entries if available
    try:
        from build_vocab_database import ADDITIONAL_ENTRIES, BASE_ROOTS
        for entry in ADDITIONAL_ENTRIES + BASE_ROOTS:
            word, hi, ro, definition, pos, syns, ants, ex_en, ex_hi, diff, cat, pron = entry
            w_lower = word.strip().lower()
            if w_lower not in seen:
                seen.add(w_lower)
                existing.append({
                    "word": word.strip(),
                    "hindiMeaning": hi.strip(),
                    "romanMeaning": ro.strip(),
                    "englishDefinition": definition.strip(),
                    "partOfSpeech": pos.strip(),
                    "synonyms": syns,
                    "antonyms": ants,
                    "exampleSentence": ex_en.strip(),
                    "exampleHindi": ex_hi.strip(),
                    "difficulty": diff.strip(),
                    "category": cat.strip(),
                    "pronunciation": pron.strip()
                })
                added_count += 1
    except Exception as e:
        print(f"Notice importing from build_vocab_database: {e}")

    # Save expanded file
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(existing, f, ensure_ascii=False, indent=2)

    print(f"Total vocabulary words in {json_path}: {len(existing)} (added {added_count} new entries)")
    return len(existing)

if __name__ == "__main__":
    load_and_expand()

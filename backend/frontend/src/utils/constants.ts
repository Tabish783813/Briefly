export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const CATEGORIES = [
  'All',
  'India',
  'World',
  'Business',
  'Technology',
  'Sports',
  'Entertainment',
  'Health',
  'Politics',
];

export const CATEGORY_COLORS = {
  India: '#ff6b35',
  World: '#3b82f6',
  Business: '#10b981',
  Technology: '#8b5cf6',
  Sports: '#f59e0b',
  Entertainment: '#ec4899',
  Health: '#14b8a6',
  Politics: '#475569',
};

export const CATEGORY_ICONS = {
  India: '🇮🇳',
  World: '🌍',
  Business: '📈',
  Technology: '💻',
  Sports: '🏏',
  Entertainment: '🎬',
  Health: '🏥',
  Politics: '🏛️',
};

export const FALLBACK_NEWS_DATA = [
  {
    "headline": "Deadly Fire at Delhi Hotel Kills 21, Including Foreign Nationals",
    "headline_hindi": "दिल्ली के होटल में भीषण आग से 21 लोगों की मौत, कई विदेशी नागरिक भी शामिल",
    "summary": "A devastating fire engulfed a hotel in Delhi's Malviya Nagar on June 3, killing at least 21 people including several foreign nationals. The hotel was popular among medical tourists visiting nearby hospitals. Emergency services rushed to the scene but heavy smoke hampered rescue operations. Authorities have launched an investigation into fire safety violations and the building's compliance with municipal regulations.",
    "summary_hindi": "3 जून को दिल्ली के मालवीय नगर के एक होटल में भीषण आग लगने से कम से कम 21 लोगों की मौत हो गई, जिनमें कई विदेशी नागरिक भी शामिल हैं। यह होटल नजदीकी अस्पतालों में आने वाले चिकित्सा पर्यटकों के बीच लोकप्रिय था। आपातकालीन सेवाएं मौके पर पहुंचीं लेकिन भारी धुएं ने बचाव कार्य में बाधा डाली। प्रशासन ने अग्नि सुरक्षा नियमों के उल्लंघन की जांच शुरू कर दी है।",
    "category": "India",
    "source": "India Today",
    "source_url": "https://www.indiatoday.in",
    "image_keyword": "delhi hotel fire",
    "published_at": "2026-06-04T00:30:00+05:30"
  },
  {
    "headline": "Indian National Killed in Iranian Drone Strike on Kuwait Airport",
    "headline_hindi": "कुवैत हवाई अड्डे पर ईरानी ड्रोन हमले में एक भारतीय नागरिक की मौत",
    "summary": "An Indian citizen was killed when Iranian drones struck Kuwait International Airport in a dramatic escalation of Gulf tensions. The Indian Embassy in Kuwait confirmed the death and offered consular assistance to affected families. External Affairs Minister expressed condolences and assured full support. The attack has rattled global aviation and raised concerns about safety of Indian workers across the Gulf region.",
    "summary_hindi": "खाड़ी क्षेत्र में तनाव बढ़ने के बीच कुवैत अंतर्राष्ट्रीय हवाई अड्डे पर ईरानी ड्रोन हमले में एक भारतीय नागरिक की मौत हो गई। कुवैत में भारतीय दूतावास ने मौत की पुष्टि की और प्रभावित परिवारों को हर संभव सहायता की पेशकश की। विदेश मंत्री ने शोक व्यक्त किया और पूर्ण समर्थन का आश्वासन दिया। इस हमले ने वैश्विक विमानन को हिलाकर रख दिया है और खाड़ी में काम करने वाले भारतीयों की सुरक्षा पर चिंता बढ़ा दी है।",
    "category": "World",
    "source": "Livemint",
    "source_url": "https://www.livemint.com",
    "image_keyword": "kuwait airport drone",
    "published_at": "2026-06-04T00:15:00+05:30"
  },
  {
    "headline": "RBI MPC Meets as Markets Brace for Rate Decision Amid Gulf Tensions",
    "headline_hindi": "खाड़ी तनाव के बीच आरबीआई एमपीसी की बैठक शुरू, बाजार ब्याज दरों के फैसले पर सतर्क",
    "summary": "The Reserve Bank of India's Monetary Policy Committee began its three-day meeting on June 3, with investors watching closely for Governor Sanjay Malhotra's guidance on interest rates and inflation. Indian stock markets remained volatile with BSE Sensex closing at 74,346, down 304 points. Rising crude oil prices amid Gulf geopolitical tensions have fuelled cautious sentiment among traders and institutional investors.",
    "summary_hindi": "भारतीय रिजर्व बैंक की मौद्रिक नीति समिति की तीन दिवसीय बैठक 3 जून को शुरू हुई। निवेशक ब्याज दरों और मुद्रास्फीति पर गवर्नर संजय मल्होत्रा के मार्गदर्शन पर पैनी नजर रख रहे हैं। शेयर बाजार में उतार-चढ़ाव रहा और बीएसई सेंसेक्स 304 अंक गिरकर 74,346 पर बंद हुआ। खाड़ी में भू-राजनीतिक तनाव के कारण कच्चे तेल की बढ़ती कीमतों ने निवेशकों और संस्थागत व्यापारियों की चिंता बढ़ा दी है।",
    "category": "Business",
    "source": "Economic Times",
    "source_url": "https://economictimes.indiatimes.com",
    "image_keyword": "rbi monetary policy",
    "published_at": "2026-06-04T00:00:00+05:30"
  },
  {
    "headline": "US Proposes 12.5% Tariff on Indian Imports Over Forced Labour Concerns",
    "headline_hindi": "बंधुआ मजदूरी की चिंताओं को लेकर अमेरिका ने भारतीय आयातों पर 12.5% शुल्क का प्रस्ताव रखा",
    "summary": "The United States has proposed imposing a 12.5 percent tariff on imports from 54 countries including India, citing inadequate enforcement of bans on goods produced using forced labour. India's Commerce Ministry stated it remains engaged with American counterparts on the matter. A US trade negotiating team is currently in New Delhi to finalise terms of an interim bilateral trade agreement before departing today.",
    "summary_hindi": "संयुक्त राज्य अमेरिका ने बंधुआ मजदूरी से बने सामानों के आयात पर प्रतिबंधों को लागू करने में कमी का हवाला देते हुए भारत सहित 54 देशों से होने वाले आयात पर 12.5 प्रतिशत का शुल्क लगाने का प्रस्ताव किया है। भारत के वाणिज्य मंत्रालय ने कहा कि वह अमेरिकी समकक्षों के साथ इस मामले पर बातचीत कर रहा है। एक अमेरिकी व्यापार वार्ता दल वर्तमान में अंतरिम द्विपक्षीय व्यापार समझौते को अंतिम रूप देने के लिए नई दिल्ली में है।",
    "category": "Business",
    "source": "The Hindu",
    "source_url": "https://www.thehindu.com",
    "image_keyword": "india us trade",
    "published_at": "2026-06-03T23:45:00+05:30"
  },
  {
    "headline": "Trump Signs Executive Order Cutting AI Safety Review Window to 30 Days",
    "headline_hindi": "ट्रम्प ने एआई सुरक्षा समीक्षा अवधि को घटाकर 30 दिन करने के कार्यकारी आदेश पर हस्ताक्षर किए",
    "summary": "President Donald Trump signed a revised executive order on artificial intelligence that shortens the voluntary pre-deployment security review window for frontier AI models from 90 days to just 30 days. The order aims to accelerate American AI innovation while maintaining national security safeguards. Tech industry leaders praised the move as reducing bureaucratic friction, while safety advocates warned it could undermine thorough risk assessments.",
    "summary_hindi": "राष्ट्रपति डोनाल्ड ट्रम्प ने कृत्रिम बुद्धिमत्ता (एआई) पर एक संशोधित कार्यकारी आदेश पर हस्ताक्षर किए हैं, जो अग्रणी एआई मॉडलों के लिए स्वैच्छिक प्री-डिप्लॉयमेंट सुरक्षा समीक्षा आदेश को 90 दिनों से घटाकर केवल 30 दिन करता है। इसका उद्देश्य राष्ट्रीय सुरक्षा को बनाए रखते हुए अमेरिकी एआई नवाचार को तेज करना है। तकनीकी उद्योग के नेताओं ने इस कदम की सराहना की है, जबकि सुरक्षा अधिवक्ताओं ने चेतावनी दी है कि इससे जोखिम मूल्यांकन कमजोर हो सकता है।",
    "category": "Technology",
    "source": "Washington Post",
    "source_url": "https://www.washingtonpost.com",
    "image_keyword": "ai executive order",
    "published_at": "2026-06-03T22:00:00+05:30"
  },
  {
    "headline": "India Prepares for Afghanistan Test as Post-IPL Season Begins",
    "headline_hindi": "आईपीएल 2026 के समापन के बाद भारत ने अफगानिस्तान के खिलाफ टेस्ट मैच की तैयारी शुरू की",
    "summary": "With IPL 2026 concluded after Royal Challengers Bengaluru successfully defended their title against Gujarat Titans, India's cricket focus shifts to international duties. The team is preparing for a one-off Test match against Afghanistan starting June 6 in New Chandigarh. Meanwhile, Vaibhav Sooryavanshi won the Orange Cap and MVP award after a record-breaking batting campaign for Rajasthan Royals this season.",
    "summary_hindi": "आईपीएल 2026 के फाइनल में रॉयल चैलेंजर्स बेंगलुरु द्वारा गुजरात टाइटंस के खिलाफ सफलतापूर्वक खिताब की रक्षा करने के बाद, भारत का ध्यान अंतरराष्ट्रीय क्रिकेट पर केंद्रित हो गया है। टीम 6 जून से न्यू चंडीगढ़ में अफगानिस्तान के खिलाफ होने वाले एकमात्र टेस्ट मैच की तैयारी कर रही है। इस सीजन में राजस्थान रॉयल्स के लिए शानदार बल्लेबाजी करने वाले वैभव सूर्यवंशी को ऑरेंज कैप और एमवीपी पुरस्कार से नवाजा गया।",
    "category": "Sports",
    "source": "India TV News",
    "source_url": "https://www.indiatvnews.com",
    "image_keyword": "india cricket test",
    "published_at": "2026-06-04T00:45:00+05:30"
  },
  {
    "headline": "Dhurandhar 2 and Maa Behen Drop on OTT Platforms Today",
    "headline_hindi": "रणवीर सिंह की 'धुरंधर' और माधुरी दीक्षित की 'मां बहन' आज ओटीटी प्लेटफॉर्म्स पर रिलीज",
    "summary": "Two major Bollywood films premiere on OTT platforms today. Ranveer Singh's action thriller Dhurandhar: The Revenge launches on JioHotstar with an exclusive director's cut. Simultaneously, Netflix debuts Maa Behen, a dark crime comedy directed by Suresh Triveni featuring Madhuri Dixit and Triptii Dimri as a mother-daughter duo hiding a dead body. Both films have generated massive audience anticipation online.",
    "summary_hindi": "आज दो बड़ी बॉलीवुड फिल्में ओटीटी प्लेटफॉर्म पर रिलीज हो रही हैं। रणवीर सिंह की एक्शन थ्रिलर 'धुरंधर: द रिवेंज' विशेष डायरेक्टर कट के साथ जियोहॉटस्टार पर रिलीज हुई है। इसके साथ ही, नेटफ्लिक्स पर सुरेश त्रिवेणी द्वारा निर्देशित डार्क क्राइम कॉमेडी 'मां बहन' रिलीज हुई है, जिसमें माधुरी दीक्षित और तृप्ति डिमरी मुख्य भूमिकाओं में हैं। दोनों ही फिल्मों को लेकर दर्शकों में भारी उत्साह देखने को मिल रहा है।",
    "category": "Entertainment",
    "source": "Hindustan Times",
    "source_url": "https://www.hindustantimes.com",
    "image_keyword": "bollywood ott release",
    "published_at": "2026-06-04T00:30:00+05:30"
  },
  {
    "headline": "NFHS-6 Reveals India's Double Burden of Malnutrition and Obesity",
    "headline_hindi": "एनएफएचएस-6 रिपोर्ट: भारत में कुपोषण और मोटापे का दोहरा संकट",
    "summary": "The National Family Health Survey-6 data reveals a complex health landscape for India, showing progress in maternal and child health with reduced stunting and higher vaccination rates. Health insurance coverage has risen to 60.2 percent of households. However, the survey highlights a concerning surge in obesity, diabetes and lifestyle diseases, presenting a dual challenge of undernutrition and overnutrition that demands urgent policy intervention.",
    "summary_hindi": "राष्ट्रीय परिवार स्वास्थ्य सर्वेक्षण (एनएफएचएस-6) के आंकड़ों के अनुसार, भारत के स्वास्थ्य परिदृश्य में सुधार के साथ-साथ चुनौतियां भी बढ़ी हैं। स्वास्थ्य बीमा कवरेज बढ़कर 60.2 प्रतिशत परिवारों तक पहुंच गया है और बाल स्वास्थ्य में सुधार हुआ है। हालांकि, रिपोर्ट में मोटापे, मधुमेह और जीवनशैली से जुड़ी बीमारियों में चिंताजनक वृद्धि दर्ज की गई है, जो कुपोषण और अतिपोषण की दोहरी चुनौती को दर्शाती है।",
    "category": "Health",
    "source": "The Hindu",
    "source_url": "https://www.thehindu.com",
    "image_keyword": "india public health",
    "published_at": "2026-06-03T21:00:00+05:30"
  },
  {
    "headline": "IMD Issues Heavy Rainfall and Thunderstorm Alerts Across India",
    "headline_hindi": "मौसम विभाग ने देश के कई राज्यों में भारी बारिश और आंधी का अलर्ट जारी किया",
    "summary": "The India Meteorological Department has issued severe weather warnings across multiple states as the southwest monsoon approaches. Heavy to very heavy rainfall is expected in Kerala, Karnataka, West Bengal, and northeastern states. Thunderstorms with hailstorms are forecast for Rajasthan, Himachal Pradesh, and Madhya Pradesh. The official monsoon arrival announcement is expected today, a critical marker for India's agriculture-dependent rural economy.",
    "summary_hindi": "भारतीय मौसम विज्ञान विभाग (आईएमडी) ने दक्षिण-पश्चिम मानसून के आगे बढ़ने के साथ कई राज्यों में गंभीर मौसम की चेतावनी जारी की है। केरल, कर्नाटक, पश्चिम बंगाल और पूर्वोत्तर राज्यों में भारी से बहुत भारी बारिश की संभावना है। वहीं, राजस्थान, हिमाचल प्रदेश और मध्य प्रदेश में ओलावृष्टि के साथ आंधी का अनुमान है। मानसून के आधिकारिक आगमन की घोषणा आज होने की उम्मीद है, जो ग्रामीण कृषि आधारित अर्थव्यवस्था के लिए महत्वपूर्ण है।",
    "category": "India",
    "source": "India.com",
    "source_url": "https://www.india.com",
    "image_keyword": "india monsoon rainfall",
    "published_at": "2026-06-04T01:00:00+05:30"
  },
  {
    "headline": "UN Report Warns AI Data Centres Could Consume 945 TWh by 2030",
    "headline_hindi": "संयुक्त राष्ट्र की चेतावनी: 2030 तक एआई डेटा केंद्र 945 TWh बिजली की खपत कर सकते हैं",
    "summary": "A United Nations University report warns that artificial intelligence and data centres pose escalating environmental costs beyond carbon emissions alone. Researchers project global AI electricity consumption could reach 945 terawatt-hours by 2030, with significant water and land use footprints. The findings come as companies at COMPUTEX 2026 showcase energy-efficient architectures, highlighting the industry tension between rapid AI expansion and environmental sustainability goals.",
    "summary_hindi": "संयुक्त राष्ट्र विश्वविद्यालय की एक रिपोर्ट के अनुसार, कृत्रिम बुद्धिमत्ता (एआई) और डेटा केंद्रों के बढ़ते उपयोग से पर्यावरण पर गंभीर प्रभाव पड़ रहा है। वैज्ञानिकों का अनुमान है कि 2030 तक वैश्विक एआई बिजली की खपत बढ़कर 945 टेरावाट-घंटे तक पहुंच सकती है। इसके अलावा भारी मात्रा में पानी और भूमि का भी उपयोग हो रहा है। ये निष्कर्ष कंप्यूटर एक्स 2026 में ऊर्जा-कुशल तकनीकों के प्रदर्शन के समय आए हैं।",
    "category": "Technology",
    "source": "EurekAlert",
    "source_url": "https://www.eurekalert.org",
    "image_keyword": "ai data centre energy",
    "published_at": "2026-06-03T23:30:00+05:30"
  }
];

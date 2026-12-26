/* Bibles libres de droits, une par langue. Textes : eBible.org (BibleNLP/ebible). z = région, l = NT seulement, m = livres absents. */
const LANGUES_BIBLE = [
  {"id": "langues/ewe", "court": "EWE", "nom": "Eʋegbe", "langue": "Éwé (Togo, Ghana)", "z": "Af", "lang": "ewe", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/hausa", "court": "HAU", "nom": "Hausa", "langue": "Haoussa (Niger, Nigeria)", "z": "Af", "lang": "hau", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/ibo", "court": "IBO", "nom": "Igbo", "langue": "Igbo (Nigeria)", "z": "Af", "lang": "ibo", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/kik", "court": "KIK", "nom": "Kikuyu", "langue": "Kikuyu (Kenya)", "z": "Af", "lang": "kik", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/lin", "court": "LIN", "nom": "Lingála", "langue": "Lingala (Congo)", "z": "Af", "lang": "lin", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/lug", "court": "LUG", "nom": "Luganda", "langue": "Luganda (Ouganda)", "z": "Af", "lang": "lug", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/luo", "court": "LUO", "nom": "Dholuo", "langue": "Luo (Kenya)", "z": "Af", "lang": "luo", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/nya", "court": "NYA", "nom": "Chichewa", "langue": "Chichewa (Malawi, Zambie)", "z": "Af", "lang": "nya", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/sna", "court": "SNA", "nom": "chiShona", "langue": "Shona (Zimbabwe)", "z": "Af", "lang": "sna", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/nde", "court": "NDE", "nom": "isiNdebele", "langue": "Ndébélé (Zimbabwe)", "z": "Af", "lang": "nde", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/swhonen", "court": "SWH", "nom": "Kiswahili", "langue": "Swahili (Afrique de l'Est, Congo)", "z": "Af", "lang": "swh", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/twi", "court": "TWI", "nom": "Akuapem Twi", "langue": "Twi akuapem (Ghana)", "z": "Af", "lang": "twi", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/twiasante", "court": "TWI", "nom": "Asante Twi", "langue": "Twi asante (Ghana)", "z": "Af", "lang": "twi", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/yor", "court": "YOR", "nom": "Yorùbá", "langue": "Yoruba (Nigeria, Bénin)", "z": "Af", "lang": "yor", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/gaz", "court": "GAZ", "nom": "Afaan Oromoo", "langue": "Oromo (Éthiopie)", "z": "Af", "lang": "gaz", "lic": "Biblica, Inc., CC BY-SA 4.0"},
  {"id": "langues/tdx", "court": "TDX", "nom": "Tandroy", "langue": "Malgache tandroy (Madagascar)", "z": "Af", "lang": "tdx", "lic": "© 2023 Steve Lellelid, CC BY-SA 4.0"},
  {"id": "langues/gux", "court": "GUX", "nom": "Gourma", "langue": "Gourmantché (Burkina Faso)", "z": "Af", "lang": "gux", "lic": "Door 43 world-wide mission community, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/tsn", "court": "TSN", "nom": "Setswana", "langue": "Tswana (Botswana)", "z": "Af", "lang": "tsn", "lic": "Biblica, Inc., CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/yom", "court": "YOM", "nom": "Kiyombi", "langue": "Yombe (Congo)", "z": "Af", "lang": "yom", "lic": "Biblica, Inc., CC BY-SA 4.0", "l": "NT+", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/amo", "court": "AMO", "nom": "Timap", "langue": "Amo (Nigeria)", "z": "Af", "lang": "amo", "lic": "Door43 World Missions Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/bsj", "court": "BSJ", "nom": "Bangunji", "langue": "Bangwinji (Nigeria)", "z": "Af", "lang": "bsj", "lic": "Door43 Worldwide Mission Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 59]},
  {"id": "langues/jid", "court": "JID", "nom": "Jida", "langue": "Bu (Nigeria)", "z": "Af", "lang": "jid", "lic": "Door43 World Missions Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/jni", "court": "JNI", "nom": "Ajanji", "langue": "Janji (Nigeria)", "z": "Af", "lang": "jni", "lic": "Door 43 International Mission Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/bwo", "court": "BWO", "nom": "Borni", "langue": "Borna (Éthiopie)", "z": "Af", "lang": "bwo", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/gmvggm", "court": "GMV", "nom": "Gamotso", "langue": "Gamo (Éthiopie)", "z": "Af", "lang": "gmv", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/gofwftw", "court": "GOF", "nom": "Goofa", "langue": "Gofa (Éthiopie)", "z": "Af", "lang": "gof", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/dov", "court": "DOV", "nom": "Toka-Leya-Dombe", "langue": "Toka-leya (Zambie)", "z": "Af", "lang": "dov", "lic": "Door43 World Missions Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/sby", "court": "SBY", "nom": "Chisoli", "langue": "Soli (Zambie)", "z": "Af", "lang": "sby", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/sbs", "court": "SBS", "nom": "Chikuahane", "langue": "Kuhane (Namibie)", "z": "Af", "lang": "sbs", "lic": "Door 43 International Mission Community, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/isn", "court": "ISN", "nom": "Kiisanzu", "langue": "Isanzu (Tanzanie)", "z": "Af", "lang": "isn", "lic": "Door 43 International Mission Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/kiz", "court": "KIZ", "nom": "Kese", "langue": "Kisi (Tanzanie)", "z": "Af", "lang": "kiz", "lic": "Door 43 International Mission Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/ndg", "court": "NDG", "nom": "Kindengereko", "langue": "Ndengereko (Tanzanie)", "z": "Af", "lang": "ndg", "lic": "Door43 World Mission Community, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/poy", "court": "POY", "nom": "Pogolo", "langue": "Pogolo (Tanzanie)", "z": "Af", "lang": "poy", "lic": "Pioneer Bible Translators, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/reg", "court": "REG", "nom": "Kikara", "langue": "Kara (Tanzanie)", "z": "Af", "lang": "reg", "lic": "Door43 World Missions Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/sbk", "court": "SBK", "nom": "Kisafwa", "langue": "Safwa (Tanzanie)", "z": "Af", "lang": "sbk", "lic": "Door43 Worldwide Mission Community, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/wbi", "court": "WBI", "nom": "Kivwanji", "langue": "Vwanji (Tanzanie)", "z": "Af", "lang": "wbi", "lic": "Door43 World Mission Community, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/xnj", "court": "XNJ", "nom": "Chingoni", "langue": "Ngoni (Tanzanie)", "z": "Af", "lang": "xnj", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/zgam", "court": "ZGA", "nom": "Mahanji", "langue": "Mahanji (Tanzanie)", "z": "Af", "lang": "zga", "lic": "Door 43 International Mission Community, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 56]},
  {"id": "langues/yao", "court": "YAO", "nom": "Ciyawo", "langue": "Yao (Malawi, Mozambique)", "z": "Af", "lang": "yao", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/hatbsa", "court": "HAT", "nom": "Kreyòl Ayisyen", "langue": "Créole haïtien", "z": "Am", "lang": "hat", "lic": "Ron Smith, CC BY-SA 4.0"},
  {"id": "langues/quctt", "court": "QUC", "nom": "Qach’abel", "langue": "Quiché (Guatemala)", "z": "Am", "lang": "quc", "lic": "Pioneer Bible Translators, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/deu1912", "court": "DEU", "nom": "Deutsch", "langue": "Allemand", "z": "Eu", "lang": "deu", "lic": "Domaine public"},
  {"id": "langues/ita1927", "court": "ITA", "nom": "Italiano", "langue": "Italien", "z": "Eu", "lang": "ita", "lic": "Domaine public"},
  {"id": "langues/russyn", "court": "RUS", "nom": "Русский", "langue": "Russe", "z": "Eu", "lang": "rus", "lic": "Domaine public"},
  {"id": "langues/ukronpu", "court": "UKR", "nom": "Українська", "langue": "Ukrainien", "z": "Eu", "lang": "ukr", "lic": "Biblica, Inc., CC BY-SA 4.0", "l": "NT+", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/nld1939", "court": "NLD", "nom": "Nederlands", "langue": "Néerlandais", "z": "Eu", "lang": "nld", "lic": "Domaine public", "l": "NT+", "m": [27]},
  {"id": "langues/polsz", "court": "POL", "nom": "Polski", "langue": "Polonais", "z": "Eu", "lang": "pol", "lic": "Biblica, Inc., CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/ronbtf", "court": "RON", "nom": "Română", "langue": "Roumain", "z": "Eu", "lang": "ron", "lic": "Domaine public"},
  {"id": "langues/ces1613", "court": "CES", "nom": "Čeština", "langue": "Tchèque", "z": "Eu", "lang": "ces", "lic": "Domaine public"},
  {"id": "langues/dan1931", "court": "DAN", "nom": "Dansk", "langue": "Danois", "z": "Eu", "lang": "dan", "lic": "Domaine public"},
  {"id": "langues/noblb", "court": "NOB", "nom": "Norsk", "langue": "Norvégien", "z": "Eu", "lang": "nob", "lic": "Biblica, Inc., CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/isl", "court": "ISL", "nom": "Íslenska", "langue": "Islandais", "z": "Eu", "lang": "isl", "lic": "Biblica, Inc., CC BY-SA 4.0", "l": "NT+", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/hrv", "court": "HRV", "nom": "Hrvatski", "langue": "Croate", "z": "Eu", "lang": "hrv", "lic": "Domaine public", "l": "NT+", "m": [17]},
  {"id": "langues/srp1865", "court": "SRP", "nom": "Srpski", "langue": "Serbe", "z": "Eu", "lang": "srp", "lic": "Domaine public"},
  {"id": "langues/hun", "court": "HUN", "nom": "Magyar", "langue": "Hongrois", "z": "Eu", "lang": "hun", "lic": "Biblica, Inc., CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/lit", "court": "LIT", "nom": "Lietuvių", "langue": "Lituanien", "z": "Eu", "lang": "lit", "lic": "© 2022-2024 Believers' Bible Society, Inc., CC BY-SA 4.0"},
  {"id": "langues/epo", "court": "EPO", "nom": "Esperanto", "langue": "Espéranto", "z": "Eu", "lang": "epo", "lic": "Domaine public"},
  {"id": "langues/arbnav", "court": "ARB", "nom": "العربية", "langue": "Arabe", "z": "As", "lang": "arb", "lic": "Biblica, Inc.® ح‫قوق الطبع, CC BY-SA 4.0", "rtl": 1},
  {"id": "langues/heb", "court": "HEB", "nom": "עברית", "langue": "Hébreu", "z": "As", "lang": "heb", "lic": "Domaine public", "rtl": 1},
  {"id": "langues/pesopcb", "court": "PES", "nom": "فارسی", "langue": "Persan", "z": "As", "lang": "pes", "lic": "Biblica, Inc., CC BY-SA 4.0", "rtl": 1},
  {"id": "langues/urd", "court": "URD", "nom": "اردو", "langue": "Ourdou", "z": "As", "lang": "urd", "lic": "Bridge Connectivity Solutions Pvt. Ltd., CC BY-SA 4.0"},
  {"id": "langues/ckb", "court": "CKB", "nom": "كوردی سۆرانی", "langue": "Kurde sorani", "z": "As", "lang": "ckb", "lic": "© 2020 anonymous, CC BY-SA 4.0", "rtl": 1},
  {"id": "langues/uigara", "court": "UIG", "nom": "ئۇيغۇرچە", "langue": "Ouïghour", "z": "As", "lang": "uig", "lic": "© 2010 Mukeddes Kalam - Uyghur Bible Translation Committee, CC BY-SA 4.0", "rtl": 1},
  {"id": "langues/cmnfeb", "court": "CMN", "nom": "中文", "langue": "Chinois", "z": "As", "lang": "cmn", "lic": "Free Bible Ministry, Inc., CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/jpn1965", "court": "JPN", "nom": "日本語", "langue": "Japonais", "z": "As", "lang": "jpn", "lic": "Domaine public", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/vie1934", "court": "VIE", "nom": "Tiếng Việt", "langue": "Vietnamien", "z": "As", "lang": "vie", "lic": "Domaine public"},
  {"id": "langues/ind", "court": "IND", "nom": "Bahasa Indonesia", "langue": "Indonésien", "z": "As", "lang": "ind", "lic": "oleh Yayasan Alkitab BahasaKita (Albata), CC BY-SA 4.0", "l": "NT+", "m": [3, 4, 11, 12, 13, 14, 18, 19, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/tglulb", "court": "TGL", "nom": "Tagalog", "langue": "Tagalog (Philippines)", "z": "As", "lang": "tgl", "lic": "Door43 World Missions Community, CC BY-SA 4.0"},
  {"id": "langues/cebulb", "court": "CEB", "nom": "Cebuano", "langue": "Cebuano (Philippines)", "z": "As", "lang": "ceb", "lic": "Door43 World Missions Community, CC BY-SA 4.0"},
  {"id": "langues/iloulb", "court": "ILO", "nom": "Ilocano", "langue": "Ilocano (Philippines)", "z": "As", "lang": "ilo", "lic": "Door43 World Missions Community, CC BY-SA 4.0"},
  {"id": "langues/hin2017", "court": "HIN", "nom": "हिन्दी", "langue": "Hindi", "z": "As", "lang": "hin", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/benirv", "court": "BEN", "nom": "বাংলা", "langue": "Bengali", "z": "As", "lang": "ben", "lic": "Bridge Connectivity Solutions Pvt. Ltd., CC BY-SA 4.0"},
  {"id": "langues/tam2017", "court": "TAM", "nom": "தமிழ்", "langue": "Tamoul", "z": "As", "lang": "tam", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/tel2017", "court": "TEL", "nom": "తెలుగు", "langue": "Télougou", "z": "As", "lang": "tel", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/mar", "court": "MAR", "nom": "मराठी", "langue": "Marathi", "z": "As", "lang": "mar", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/guj2017", "court": "GUJ", "nom": "ગુજરાતી", "langue": "Gujarati", "z": "As", "lang": "guj", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/kan2017", "court": "KAN", "nom": "ಕನ್ನಡ", "langue": "Kannada", "z": "As", "lang": "kan", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/mal", "court": "MAL", "nom": "മലയാളം", "langue": "Malayalam", "z": "As", "lang": "mal", "lic": "Bridge Communication Systems, CC BY-SA 4.0"},
  {"id": "langues/pan", "court": "PAN", "nom": "ਪੰਜਾਬੀ", "langue": "Pendjabi", "z": "As", "lang": "pan", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/ory", "court": "ORY", "nom": "ଓଡ଼ିଆ", "langue": "Odia", "z": "As", "lang": "ory", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/asmfb", "court": "ASM", "nom": "অসমীয়া", "langue": "Assamais", "z": "As", "lang": "asm", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0"},
  {"id": "langues/npiulb", "court": "NPI", "nom": "नेपाली", "langue": "Népalais", "z": "As", "lang": "npi", "lic": "Door43 World Missions Community, CC BY-SA 4.0"},
  {"id": "langues/mya", "court": "MYA", "nom": "မြန်မာ", "langue": "Birman", "z": "As", "lang": "mya", "lic": "Domaine public"},
  {"id": "langues/mni", "court": "MNI", "nom": "মৈতৈলোন্", "langue": "Meitei (Inde)", "z": "As", "lang": "mni", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/nag", "court": "NAG", "nom": "Nagamiz", "langue": "Nagamais (Inde)", "z": "As", "lang": "nag", "lic": "Bridge Connectivity Solutions, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/bgc", "court": "BGC", "nom": "हरियाणवी", "langue": "Haryanvi (Inde)", "z": "As", "lang": "bgc", "lic": "© 2021 The Love Fellowship, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/bhd", "court": "BHD", "nom": "भद्रवाही", "langue": "Bhadrawahi (Inde)", "z": "As", "lang": "bhd", "lic": "© 2020 The Love Fellowship, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/bht", "court": "BHT", "nom": "भटियाली", "langue": "Bhattiyali (Inde)", "z": "As", "lang": "bht", "lic": "© 2022 The Love Fellowship, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/bfz", "court": "BFZ", "nom": "Mahasui", "langue": "Mahasu pahari (Inde)", "z": "As", "lang": "bfz", "lic": "© 2021 The Love Fellowship, CC BY-SA 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/bdv", "court": "BDV", "nom": "ବଡ଼ ପରଜା", "langue": "Bodo parja (Inde)", "z": "As", "lang": "bdv", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/dso", "court": "DSO", "nom": "ଦେଶିଆ", "langue": "Desiya (Inde)", "z": "As", "lang": "dso", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/gaq", "court": "GAQ", "nom": "Didayi", "langue": "Gata' (Inde)", "z": "As", "lang": "gaq", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/juy", "court": "JUY", "nom": "Juray", "langue": "Juray (Inde)", "z": "As", "lang": "juy", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/kxv", "court": "KXV", "nom": "కువి", "langue": "Kuvi (Inde)", "z": "As", "lang": "kxv", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 52]},
  {"id": "langues/lbm", "court": "LBM", "nom": "Lodha", "langue": "Lodhi (Inde)", "z": "As", "lang": "lbm", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/peg", "court": "PEG", "nom": "Pengu", "langue": "Pengo (Inde)", "z": "As", "lang": "peg", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 55, 56]},
  {"id": "langues/unx", "court": "UNX", "nom": "মুন্ডা", "langue": "Munda (Inde)", "z": "As", "lang": "unx", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/bgg", "court": "BGG", "nom": "Kho", "langue": "Bugun (Inde)", "z": "As", "lang": "bgg", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/sch", "court": "SCH", "nom": "Sakechep", "langue": "Sakachep (Inde)", "z": "As", "lang": "sch", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/tgj", "court": "TGJ", "nom": "Tagin", "langue": "Tagin (Inde)", "z": "As", "lang": "tgj", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/tvt", "court": "TVT", "nom": "Totcha", "langue": "Tutsa naga (Inde)", "z": "As", "lang": "tvt", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/cekak", "court": "CEK", "nom": "Asang Khongca", "langue": "Khumi (Birmanie)", "z": "As", "lang": "cek", "lic": "Domaine public"},
  {"id": "langues/csy", "court": "CSY", "nom": "Siyin Chin", "langue": "Siyin chin (Birmanie)", "z": "As", "lang": "csy", "lic": "Domaine public", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/cth", "court": "CTH", "nom": "Thai Phum", "langue": "Thaiphum chin (Birmanie)", "z": "As", "lang": "cth", "lic": "Domaine public"},
  {"id": "langues/dao", "court": "DAO", "nom": "Daai", "langue": "Daai chin (Birmanie)", "z": "As", "lang": "dao", "lic": "The Word for the World International, CC BY 4.0", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/hlt", "court": "HLT", "nom": "Matupi Chin", "langue": "Matu chin (Birmanie)", "z": "As", "lang": "hlt", "lic": "Domaine public"},
  {"id": "langues/tczchongthu", "court": "TCZ", "nom": "Chongthu", "langue": "Thado chin (Inde, Birmanie)", "z": "As", "lang": "tcz", "lic": "© 2020 Chongthu Bible Translation Team, CC BY-SA 4.0"},
  {"id": "langues/row", "court": "ROW", "nom": "Rote Dela", "langue": "Rote dela (Indonésie)", "z": "As", "lang": "row", "lic": "Unit Bahasa dan Budaya, CC BY-SA 4.0", "l": "NT+", "m": [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/haw1868", "court": "HAW", "nom": "ʻŌlelo Hawaiʻi", "langue": "Hawaïen", "z": "Oc", "lang": "haw", "lic": "Domaine public"},
  {"id": "langues/ton", "court": "TON", "nom": "Tongan", "langue": "Tongien", "z": "Oc", "lang": "ton", "lic": "Domaine public"},
  {"id": "langues/kos", "court": "KOS", "nom": "Kosrae", "langue": "Kosrae (Micronésie)", "z": "Oc", "lang": "kos", "lic": "Domaine public"},
  {"id": "langues/pon", "court": "PON", "nom": "Pohnpeian", "langue": "Pohnpei (Micronésie)", "z": "Oc", "lang": "pon", "lic": "Domaine public", "l": "NT+", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/beo", "court": "BEO", "nom": "Bedamuni", "langue": "Bedamuni (Papouasie)", "z": "Oc", "lang": "beo", "lic": "© 2000 Tom Hoey, CC BY-SA 4.0"},
  {"id": "langues/ena", "court": "ENA", "nom": "Apalɨ", "langue": "Apali (Papouasie)", "z": "Oc", "lang": "ena", "lic": "Pioneer Bible Translators, CC BY-SA 4.0", "l": "NT+", "m": [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]},
  {"id": "langues/kbq", "court": "KBQ", "nom": "Kamano-Kafe", "langue": "Kamano-kafe (Papouasie)", "z": "Oc", "lang": "kbq", "lic": "Tyndale Bible Translators, CC BY-SA 4.0"},
  {"id": "langues/dif", "court": "DIF", "nom": "Dieri", "langue": "Dieri (Australie)", "z": "Oc", "lang": "dif", "lic": "Domaine public", "l": "NT", "m": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]}
];

/* ================= Langue de l'application (v5.58) =================
   Les textes français du code servent de clés : data/i18n/xx.json donne { "texte français": "traduction" }.
   {0}, {1}… tiennent la place des parties qui changent. Un texte absent reste en français. */
const LANGUES_MENUS = {"af": {"nom": "Afrikaans", "langue": "Afrikaans (Afrique du Sud)", "z": "Af"}, "am": {"nom": "አማርኛ", "langue": "Amharique (Éthiopie)", "z": "Af"}, "ar": {}, "ben": {}, "bm": {"nom": "Bamanankan", "langue": "Bambara (Mali)", "z": "Af"}, "ces": {}, "cmn": {}, "dan": {}, "de": {}, "dyu": {"nom": "Julakan", "langue": "Dioula (Burkina Faso, Côte d'Ivoire)", "z": "Af"}, "ee": {}, "el": {"nom": "Ελληνικά", "langue": "Grec", "z": "Eu"}, "en": {}, "es": {}, "ff": {"nom": "Fulfulde", "langue": "Peul (Afrique de l'Ouest)", "z": "Af"}, "fi": {"nom": "Suomi", "langue": "Finnois", "z": "Eu"}, "fon": {"nom": "Fɔngbe", "langue": "Fon (Bénin)", "z": "Af"}, "gaz": {}, "ha": {}, "heb": {}, "hin": {}, "hrv": {}, "ht": {}, "hun": {}, "ig": {}, "ind": {}, "it": {}, "jpn": {}, "kg": {"nom": "Kikongo", "langue": "Kikongo (Congo)", "z": "Af"}, "kik": {}, "ko": {"nom": "한국어", "langue": "Coréen", "z": "As"}, "ln": {}, "lug": {}, "mg": {"nom": "Malagasy", "langue": "Malgache (Madagascar)", "z": "Af"}, "nld": {}, "nob": {}, "nya": {}, "pes": {}, "pol": {}, "pt": {}, "ron": {}, "rus": {}, "rw": {"nom": "Ikinyarwanda", "langue": "Kinyarwanda (Rwanda)", "z": "Af"}, "sna": {}, "so": {"nom": "Soomaali", "langue": "Somali (Somalie)", "z": "Af"}, "srp": {}, "sv": {"nom": "Svenska", "langue": "Suédois", "z": "Eu"}, "sw": {}, "tam": {}, "tel": {}, "tgl": {}, "th": {"nom": "ไทย", "langue": "Thaï", "z": "As"}, "tr": {"nom": "Türkçe", "langue": "Turc", "z": "As"}, "tsn": {}, "twi": {}, "ukr": {}, "urd": {}, "vie": {}, "wo": {"nom": "Wolof", "langue": "Wolof (Sénégal)", "z": "Af"}, "xh": {"nom": "isiXhosa", "langue": "Xhosa (Afrique du Sud)", "z": "Af"}, "yo": {}, "zu": {"nom": "isiZulu", "langue": "Zoulou (Afrique du Sud)", "z": "Af"}};
const LG = { dico: null, motifs: [], livres: null, vus: new WeakMap() };
const langueChoisie = () => etat.langue || 'fr';
const locale = () => ({ fr: 'fr-FR', en: 'en-GB', ht: 'fr-FR' })[langueChoisie()] || langueChoisie();
// Parolia IA répond dans la langue choisie
const consigneLangue = () => { const x = langueChoisie() !== 'fr' && toutesLangues().find(l => l.c === langueChoisie()); return x ? `\n\n(Réponds entièrement en ${x.langue}, ${x.nom}.)` : ''; };
function traduire(t) {
  if (!LG.dico || !t) return t;
  const net = t.replace(/\s+/g, ' ').trim(); if (!net) return t;
  let r = LG.dico[net];
  if (r === undefined) for (const [re, sortie] of LG.motifs) {
    const m = re.exec(net); if (m) { r = sortie.replace(/\{(\d)\}/g, (_, i) => traduire(m[+i + 1])); break; }
  }
  if (r === undefined && LG.livres && /\d/.test(net)) { const s = net.replace(LG.livres, n => LG.dico[n] || n); if (s !== net) r = s; }
  // textes collés ensemble : « Genèse · Facile », ou plusieurs phrases à la suite
  if (r === undefined) for (const [coupe, lien] of [[' · ', ' · '], [/(?<=[.!?…]) /, ' ']]) {
    const m = net.split(coupe); if (m.length < 2 || m.length > 6) continue;
    const s = m.map(traduire).join(lien); if (s !== net) { r = s; break; }
  }
  return r === undefined ? t : /^\s*/.exec(t)[0] + r + /\s*$/.exec(t)[0];
}
const ATTRS_LG = ['placeholder', 'aria-label', 'title'];
function traduireNoeud(n) {
  if (n.nodeType === 3) {
    const p = n.parentElement; if (!p || p.closest('.texte-chapitre,script,style,textarea,[data-brut]')) return;
    let v = LG.vus.get(n);
    if (!v || n.data !== v.out) v = { fr: n.data };
    v.out = traduire(v.fr); LG.vus.set(n, v);
    if (n.data !== v.out) n.data = v.out;
  } else if (n.nodeType === 1) {
    if (n.matches('script,style,.texte-chapitre,[data-brut]')) return;
    for (const a of ATTRS_LG) if (n.hasAttribute(a)) {
      const v = LG.vus.get(n) || {}, x = n.getAttribute(a);
      if (!v[a] || x !== v[a].out) v[a] = { fr: x };
      v[a].out = traduire(v[a].fr); LG.vus.set(n, v);
      if (x !== v[a].out) n.setAttribute(a, v[a].out);
    }
    for (const e of n.childNodes) traduireNoeud(e);
  }
}
const guetteur = new MutationObserver(l => { for (const m of l) { if (m.type === 'childList') m.addedNodes.forEach(traduireNoeud); else traduireNoeud(m.target); } });
async function appliquerLangue() {
  const c = langueChoisie();
  document.documentElement.lang = c;
  const rtl = ['ar', 'heb', 'pes', 'urd'].includes(c);
  document.documentElement.toggleAttribute('data-rtl', rtl && !!LANGUES_MENUS[c]);
  document.documentElement.toggleAttribute('data-rtl-verset', !!versionActuelle().rtl);
  guetteur.disconnect();
  if (LANGUES_MENUS[c]) {
    try { LG.dico = await fetch(`data/i18n/${c}.json?v=5.58`).then(r => { if (!r.ok) throw r; return r.json(); }); } catch (e) { LG.dico = null; }
  } else LG.dico = null;
  if (LG.dico) {
    // l'appli remplace certains émojis par des dessins : le texte existe aussi sans son émoji
    for (const [k, v] of Object.entries(LG.dico)) { const n = k.replace(/^[^\p{L}\p{N}«({]+/u, ''); if (n && n !== k && !(n in LG.dico)) LG.dico[n] = v.replace(/^[^\p{L}\p{N}«({"“„]+/u, ''); }
    LG.motifs = Object.entries(LG.dico).filter(([k]) => /\{0\}/.test(k)).sort((a, b) => b[0].length - a[0].length)
      .map(([k, v]) => [new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+?)') + '$'), v]);
    LG.livres = new RegExp(`(${LIVRES.map(l => l.name).concat('Psaume').sort((a, b) => b.length - a.length).join('|')})(?= \\d)`, 'g');
  }
  traduireNoeud(document.body); // remet aussi le français si on revient en arrière
  if (LG.dico) guetteur.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS_LG });
}
for (const f of ['confirm', 'alert']) { const vrai = window[f].bind(window); window[f] = t => vrai(traduire(String(t))); }

/* Une Bible par langue : fichiers compressés (.gz), quatre fois plus légers à télécharger */
async function lireBible(id, n) {
  const nn = String(n).padStart(2, '0');
  if (!id.startsWith('langues/')) return fetch(`data/${id}/b${nn}.json`).then(r => r.json());
  const v = LANGUES_BIBLE.find(x => x.id === id);
  if (v && v.m && v.m.includes(n)) return [];
  const r = await fetch(`data/${id}/b${nn}.gz`); if (!r.ok) throw new Error('bible');
  const o = new Uint8Array(await r.arrayBuffer());
  if (o[0] !== 0x1f) return JSON.parse(new TextDecoder().decode(o)); // déjà décompressé par le navigateur
  if (typeof DecompressionStream === 'undefined') throw new Error('ancien');
  return new Response(new Blob([o]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
// Les versets du jour, dans la Bible de la langue choisie
async function versetLangue(v) {
  const id = etat.langue && etat.langue !== 'fr' ? versionActuelle().id : '';
  if (v.dans === id) return v;
  v.fr = v.fr || v.text;
  if (!id) { v.text = v.fr; v.dans = ''; return v; }
  const p = numRef(v.ref), fin = /-(\d+)$/.exec(v.ref); if (!p) return v;
  try {
    const ch = (await chargerVersion(p[0]))[p[1] - 1] || [], t = ch.slice(p[2] - 1, fin ? +fin[1] : p[2]).filter(Boolean).join(' ');
    v.text = t || v.fr; v.dans = id;
  } catch (e) {}
  return v;
}
async function versetsLangue(tous) {
  const d = [versetDuJour(), versetHeure().v, VERSETS[(((numJour() * 11 + medVerset) % VERSETS.length) + VERSETS.length) % VERSETS.length]];
  await Promise.race([Promise.all(d.map(versetLangue)), new Promise(ok => setTimeout(ok, 3500))]);
  if (tous) (async () => { for (const v of VERSETS) await versetLangue(v); if (typeof sauver === 'function') sauver(); })();
}

const REGIONS_LG = { '': 'Les plus parlées', Af: 'Afrique', Am: 'Amériques et Caraïbes', Eu: 'Europe', As: 'Asie et Moyen-Orient', Oc: 'Océanie' };
// Drapeau du pays où la langue est la plus parlée (images : flag-icons, licence MIT)
const DRAPEAUX = Object.fromEntries(Object.entries({"tg": "ewe", "ne": "hausa", "ng": "ibo yor amo bsj jid jni", "ke": "kik luo", "cd": "lin yom kg", "ug": "lug", "mw": "nya yao", "zw": "sna nde", "tz": "swhonen isn kiz ndg poy reg sbk wbi xnj zgam", "gh": "twi twiasante", "et": "gaz bwo gmvggm gofwftw am", "mg": "tdx mg", "bf": "gux dyu", "bw": "tsn", "zm": "dov sby", "na": "sbs", "ht": "hatbsa", "gt": "quctt", "de": "deu1912", "it": "ita1927", "ru": "russyn", "ua": "ukronpu", "nl": "nld1939", "pl": "polsz", "ro": "ronbtf", "cz": "ces1613", "dk": "dan1931", "no": "noblb", "is": "isl", "hr": "hrv", "rs": "srp1865", "hu": "hun", "lt": "lit", "sa": "arbnav", "il": "heb", "ir": "pesopcb", "pk": "urd", "iq": "ckb", "cn": "cmnfeb", "jp": "jpn1965", "vn": "vie1934", "id": "ind row", "ph": "tglulb cebulb iloulb", "bd": "benirv", "np": "npiulb", "mm": "mya cekak csy cth dao hlt", "us": "haw1868", "to": "ton", "fm": "kos pon", "pg": "beo ena kbq", "au": "dif", "fr": "fr darby martin crampon", "gb": "en kjv", "es": "es rv1909", "br": "pt livre", "za": "af xh zu", "ml": "bm", "gr": "el", "sn": "ff wo", "fi": "fi", "bj": "fon", "kr": "ko", "rw": "rw", "so": "so", "se": "sv", "th": "th", "tr": "tr", "in": "hin2017 tam2017 tel2017 mar guj2017 kan2017 mal pan ory asmfb mni nag bgc bhd bht bfz bdv dso gaq juy kxv lbm peg unx bgg sch tgj tvt tczchongthu"}).flatMap(([p, l]) => l.split(' ').map(x => [x, p])));
function drapeau(id, c) {
  const p = DRAPEAUX[String(id || '').split('/').pop()] || DRAPEAUX[c] || (id === '' ? 'fr' : '');
  return p ? el('img', { class: 'drapeau', src: `img/drapeaux/${p}.webp`, alt: '', loading: 'lazy' }) : el('span', { class: 'drapeau dr-monde' }, svgIc('i-globe'));
}
function toutesLangues() {
  const base = [
    { c: 'fr', nom: 'Français', langue: 'Français', z: '', id: '' }, { c: 'en', nom: 'English', langue: 'Anglais', z: '', id: 'kjv' },
    { c: 'es', nom: 'Español', langue: 'Espagnol', z: '', id: 'rv1909' }, { c: 'pt', nom: 'Português', langue: 'Portugais', z: '', id: 'livre' }];
  const code = { swh: 'sw', hau: 'ha', ibo: 'ig', yor: 'yo', lin: 'ln', arb: 'ar', deu: 'de', ita: 'it', hat: 'ht', ewe: 'ee' };
  const l = base.concat(LANGUES_BIBLE.map(b => ({ c: code[b.lang] || b.lang, nom: b.nom, langue: b.langue, z: b.z, id: b.id, l: b.l })));
  for (const [c, m] of Object.entries(LANGUES_MENUS)) if (m.nom && !l.some(x => x.c === c)) l.push({ c, nom: m.nom, langue: m.langue, z: m.z, id: null });
  return l;
}
function choisirLangue() {
  const f = el('div', { class: 'al-feuille' }), liste = el('div', { class: 'lg-liste' });
  const champ = el('input', { type: 'search', class: 'r-champ lg-champ', placeholder: 'Cherche ta langue ou ton pays' });
  const dessiner = () => {
    const q = sansAccent(champ.value.trim()); liste.replaceChildren();
    const L = toutesLangues().filter(x => !q || sansAccent(`${x.nom} ${x.langue} ${traduire(x.langue)}`).includes(q));
    for (const [z, titre] of Object.entries(REGIONS_LG)) {
      const g = L.filter(x => x.z === z); if (!g.length) continue;
      const grille = el('div', { class: 'lg-grille' }); liste.append(el('p', { class: 'etiquette' }, titre), grille);
      g.forEach(x => {
        const ici = langueChoisie() === x.c && (x.id === null || (etat.version || '') === x.id);
        const quoi = [x.c === 'fr' || LANGUES_MENUS[x.c] ? 'menus' : '', x.id === null ? '' : x.l ? 'Nouveau Testament' : 'Bible'].filter(Boolean).join(' + ');
        grille.append(el('button', { class: 'lg-tuile' + (ici ? ' on' : ''), onclick: () => prendreLangue(x, f) },
          drapeau(x.id, x.c), el('b', { 'data-brut': '' }, x.nom), el('small', {}, x.langue === x.nom ? '' : x.langue), el('small', { class: 'lg-quoi' }, quoi)));
      });
    }
    if (!liste.children.length) liste.append(el('p', { class: 'petit' }, 'Cette langue n\'est pas encore dans Parolia.'));
  };
  champ.addEventListener('input', dessiner); dessiner();
  f.append(el('div', { class: 'al-feuille-boite version-boite' }, el('h3', {}, '🌍 Choisis ta langue'), champ, liste, el('button', { class: 'al-stop', onclick: () => f.remove() }, 'Fermer')));
  f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.append(f);
}
async function prendreLangue(x, f) {
  etat.langue = x.c; if (x.id !== null) etat.version = x.id;
  sauver(); if (V.actif) arreterVoix(); f.remove();
  await appliquerLangue(); await versetsLangue(true);
  majLangue();
  if (typeof afficherAccueil === 'function') afficherAccueil();
  if ($('#v-lire').classList.contains('active')) { const [b, c] = etat.dernier || []; if (!$('#lireEcouter').classList.contains('cache') && b) ouvrirChapitre(b, c); else afficherLivres(); }
  toast(`Langue : ${x.nom} 🌍`);
}
function majLangue() {
  const L = toutesLangues().filter(l => l.c === langueChoisie()), x = L.find(l => l.id === etat.version) || L[0];
  $('#hautLangue').replaceChildren(drapeau(x ? x.id : '', langueChoisie())); $('#hautLangue').onclick = choisirLangue;
  for (const z of [$('#pLangueNom'), $('#bvLangueNom')]) if (z) { z.dataset.brut = ''; z.replaceChildren(drapeau(x ? x.id : '', langueChoisie()), x ? x.nom : 'Français'); }
}

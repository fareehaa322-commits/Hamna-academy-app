"use strict";
/* Leresta — design pages and shared shell. The functional routes (accounts,
   directory, requirements, offers, bookings, messages, support, admin) are
   mounted by functional.js through api.js; see README. Nothing here claims
   invented tutors, reviews, prices, payments or guarantees. */
let lang = localStorage.getItem("tuvio-lang") === "ur" ? "ur" : "en";
const t = (en, ur) => (lang === "ur" ? ur : en);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 15h9"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  pen: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 21v-4h6v4M8 7h2M14 7h2M8 11h2M14 11h2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1.2-3 3.7-4.5 6.5-4.5s5.3 1.5 6.5 4.5M16 5a3.5 3.5 0 0 1 0 6.6M18.5 15.7c1.4.7 2.4 2 3 4.3"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10.5 5-3v9l-5-3"/>',
  doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
  scale: '<path d="M12 3v18M6 21h12M12 6H5m7 0h7M5 6l-2.5 6a3.5 3.5 0 0 0 5 0zm14 0-2.5 6a3.5 3.5 0 0 0 5 0z"/>',
  heart: '<path d="M12 20.5C6 16.5 3 13.3 3 9.8A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 3.8c0 3.5-3 6.7-9 10.7z"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  inbox: '<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 9.5V21h14V9.5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16.5 15h.01"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>'
};
const icon = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ""}</svg>`;
const logoMark = `<svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="17" fill="#5046E5"/><circle cx="46" cy="17" r="6.5" fill="#0FA396"/><path d="M17 23h25M29.5 14v29c0 6.5 4 10 10.5 10" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/></svg>`;
const hamnaMark = `<svg class="hamna-mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="17" fill="#08695F"/><path d="M32 12c4 7 12 9 12 18a12 12 0 1 1-24 0c0-9 8-11 12-18z" fill="none" stroke="#E3B341" stroke-width="4"/><path d="M20 50h24" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;
const wordmark = `<span class="wordmark" dir="ltr">leresta<i>.</i></span>`;

const SUBJECTS = ["Mathematics", "Arithmetic", "Algebra", "Geometry", "Trigonometry", "Calculus", "Statistics", "Probability", "Further Mathematics", "Mental Maths", "Vedic Maths", "Abacus", "English", "English Literature", "English Grammar", "Creative Writing", "Reading", "Phonics", "Spelling", "Handwriting", "Public Speaking", "Debating", "Science", "Physics", "Chemistry", "Biology", "Earth Science", "Environmental Science", "Astronomy", "Human Biology", "General Science", "Urdu", "Arabic", "Hindi", "Punjabi", "Pashto", "Sindhi", "Bengali", "Tamil", "Telugu", "Malayalam", "Gujarati", "Marathi", "Persian", "Turkish", "French", "Spanish", "German", "Italian", "Portuguese", "Russian", "Chinese (Mandarin)", "Japanese", "Korean", "Malay", "Indonesian", "Thai", "Vietnamese", "Dutch", "Swedish", "Norwegian", "Danish", "Finnish", "Polish", "Greek", "Latin", "Sign Language", "Computer Science", "Coding", "Programming", "Python", "JavaScript", "Java", "C++", "Web Development", "App Development", "Data Science", "Artificial Intelligence", "Machine Learning", "Robotics", "ICT", "Microsoft Office", "Graphic Design", "Video Editing", "UI/UX Design", "Cybersecurity", "Game Development", "Scratch", "Exam preparation", "GCSE Preparation", "A Level Preparation", "O Level Preparation", "SAT Preparation", "ACT Preparation", "IELTS Preparation", "TOEFL Preparation", "PTE Preparation", "CSS Preparation", "MDCAT Preparation", "ECAT Preparation", "Board Exam Preparation", "11+ Preparation", "University Entrance Preparation", "Spoken English", "Music", "Piano", "Guitar", "Violin", "Singing", "Music Theory", "Drawing", "Painting", "Art", "Calligraphy", "Drama", "Dance", "Photography", "Religious education", "Quran Reading", "Noorani Qaida", "Nazra Quran", "Tajweed", "Hifz (Quran Memorisation)", "Islamic Studies", "Tafseer", "Hadith", "Fiqh", "Seerah", "Aqeedah", "Arabic Grammar", "Duas", "Bible Studies", "Hinduism Studies", "Sikh Studies", "History", "Geography", "Social Studies", "Pakistan Studies", "Civics", "Political Science", "Psychology", "Sociology", "Philosophy", "Economics", "Law", "Media Studies", "Pakistan History", "World History", "Business studies", "Accounting", "Finance", "Marketing", "Entrepreneurship", "Commerce", "Management", "Human Resources", "Sales", "Primary School Subjects", "Homework Help", "Study Skills", "Chess", "Cooking", "Health & Nutrition", "Physical Education", "Special Educational Needs (SEN)", "Early Years Learning", "Adult Literacy", "Quran", "Quran Translation", "Qirat", "Ijazah", "Islamic History", "Islamic Finance", "Islamic Calligraphy", "Seerat-un-Nabi", "Fiqh (Hanafi)", "Fiqh (Shafi)", "Dars-e-Nizami", "Aalim Course", "Hafiz Course", "Information Technology (IT)", "Software Development", "Software Engineering", "WordPress", "Shopify", "Microsoft Excel", "Microsoft Word", "PowerPoint", "Power BI", "SQL", "Databases", "Cloud Computing", "DevOps", "Networking", "IT Support", "Photoshop", "Illustrator", "Figma", "Canva", "Premiere Pro", "After Effects", "AutoCAD", "3D Modelling", "Blender", "Digital Marketing", "SEO", "Social Media Marketing", "Freelancing", "Content Writing", "Copywriting", "Virtual Assistant", "Data Entry", "Typing", "QuickBooks", "Tally", "PHP", "C", "C#", "Ruby", "Go", "Rust", "Swift", "Kotlin", "Flutter", "React", "Node.js", "Django", "Laravel", "Android Development", "iOS Development", "Software Testing", "Blockchain", "Internet of Things (IoT)", "Sewing", "Embroidery", "Makeup", "Hair Styling", "Carpentry", "Electrical Work", "Plumbing", "Welding", "Mechanics", "Agriculture", "Gardening", "Yoga", "Fitness Training", "Martial Arts", "Swimming", "Football", "Cricket", "Driving Theory", "Baking", "Fashion Design", "Interior Design", "Event Management", "Real Estate", "Stock Trading", "Cryptocurrency", "Kindergarten", "Montessori", "Homeschooling Support", "College Subjects", "University Subjects"];
const LEVELS = [["primary","Primary","پرائمری"],["secondary","Secondary","سیکنڈری"],["gcse","GCSE / O Level","GCSE / او لیول"],["alevel","A Level","اے لیول"],["university","University","یونیورسٹی"],["adult","Adult / general","بالغ / عمومی"]];
const LANGUAGES = [["English", "English"], ["Urdu", "اردو"], ["Arabic", "العربية"], ["Hindi", "हिन्दी"], ["Punjabi", "Punjabi"], ["Pashto", "Pashto"], ["Sindhi", "Sindhi"], ["Bengali", "Bengali"], ["Tamil", "Tamil"], ["Telugu", "Telugu"], ["Malayalam", "Malayalam"], ["Gujarati", "Gujarati"], ["Marathi", "Marathi"], ["Persian", "Persian"], ["Turkish", "Turkish"], ["French", "Français"], ["Spanish", "Español"], ["German", "German"], ["Italian", "Italian"], ["Portuguese", "Portuguese"], ["Russian", "Russian"], ["Chinese", "中文"], ["Japanese", "Japanese"], ["Korean", "Korean"], ["Malay", "Bahasa Melayu"], ["Indonesian", "Indonesian"], ["Thai", "Thai"], ["Vietnamese", "Vietnamese"], ["Dutch", "Dutch"], ["Swedish", "Swedish"], ["Norwegian", "Norwegian"], ["Danish", "Danish"], ["Finnish", "Finnish"], ["Polish", "Polish"], ["Greek", "Greek"], ["Latin", "Latin"], ["Hebrew", "Hebrew"], ["Amharic", "Amharic"], ["Hausa", "Hausa"], ["Yoruba", "Yoruba"], ["Igbo", "Igbo"], ["Swahili", "Swahili"], ["Somali", "Somali"], ["Kurdish", "Kurdish"], ["Azerbaijani", "Azerbaijani"], ["Uzbek", "Uzbek"], ["Kazakh", "Kazakh"], ["Kyrgyz", "Kyrgyz"], ["Tajik", "Tajik"], ["Nepali", "Nepali"], ["Sinhala", "Sinhala"], ["Burmese", "Burmese"], ["Khmer", "Khmer"], ["Lao", "Lao"], ["Ukrainian", "Ukrainian"], ["Czech", "Czech"], ["Slovak", "Slovak"], ["Hungarian", "Hungarian"], ["Romanian", "Romanian"], ["Bulgarian", "Bulgarian"], ["Serbian", "Serbian"], ["Croatian", "Croatian"], ["Bosnian", "Bosnian"], ["Albanian", "Albanian"], ["Georgian", "Georgian"], ["Armenian", "Armenian"], ["Mongolian", "Mongolian"], ["Tagalog", "Tagalog"], ["Afrikaans", "Afrikaans"], ["Zulu", "Zulu"], ["Xhosa", "Xhosa"], ["Irish", "Irish"], ["Welsh", "Welsh"], ["Basque", "Basque"], ["Catalan", "Catalan"], ["Galician", "Galician"], ["Icelandic", "Icelandic"], ["Estonian", "Estonian"], ["Latvian", "Latvian"], ["Lithuanian", "Lithuanian"], ["Slovenian", "Slovenian"], ["Macedonian", "Macedonian"], ["Belarusian", "Belarusian"], ["Maltese", "Maltese"], ["Luxembourgish", "Luxembourgish"]];
const COUNTRIES = ["Afghanistan", "Åland Islands", "Albania", "Algeria", "American Samoa", "Andorra", "Angola", "Anguilla", "Antarctica", "Antigua & Barbuda", "Argentina", "Armenia", "Aruba", "Ascension Island", "Australia", "Austria", "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bermuda", "Bhutan", "Bolivia", "Bosnia & Herzegovina", "Botswana", "Bouvet Island", "Brazil", "British Indian Ocean Territory", "British Virgin Islands", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cambodia", "Cameroon", "Canada", "Canary Islands", "Cape Verde", "Caribbean Netherlands", "Cayman Islands", "Central African Republic", "Ceuta & Melilla", "Chad", "Chile", "China", "Christmas Island", "Clipperton Island", "Cocos (Keeling) Islands", "Colombia", "Comoros", "Congo - Brazzaville", "Congo - Kinshasa", "Cook Islands", "Costa Rica", "Côte d’Ivoire", "Croatia", "Cuba", "Curaçao", "Cyprus", "Czechia", "Denmark", "Diego Garcia", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Falkland Islands", "Faroe Islands", "Fiji", "Finland", "France", "French Guiana", "French Polynesia", "French Southern Territories", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Gibraltar", "Greece", "Greenland", "Grenada", "Guadeloupe", "Guam", "Guatemala", "Guernsey", "Guinea", "Guinea-Bissau", "Guyana", "Haiti", "Heard & McDonald Islands", "Honduras", "Hong Kong SAR China", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Isle of Man", "Israel", "Italy", "Jamaica", "Japan", "Jersey", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kosovo", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg", "Macao SAR China", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Martinique", "Mauritania", "Mauritius", "Mayotte", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Montserrat", "Morocco", "Mozambique", "Myanmar (Burma)", "Namibia", "Nauru", "Nepal", "Netherlands", "New Caledonia", "New Zealand", "Nicaragua", "Niger", "Nigeria", "Niue", "Norfolk Island", "North Korea", "North Macedonia", "Northern Mariana Islands", "Norway", "Oman", "Pakistan", "Palau", "Palestinian Territories", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Pitcairn Islands", "Poland", "Portugal", "Puerto Rico", "Qatar", "Réunion", "Romania", "Russia", "Rwanda", "Samoa", "San Marino", "São Tomé & Príncipe", "Sark", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Sint Maarten", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Georgia & South Sandwich Islands", "South Korea", "South Sudan", "Spain", "Sri Lanka", "St. Barthélemy", "St. Helena", "St. Kitts & Nevis", "St. Lucia", "St. Martin", "St. Pierre & Miquelon", "St. Vincent & Grenadines", "Sudan", "Suriname", "Svalbard & Jan Mayen", "Sweden", "Switzerland", "Syria", "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tokelau", "Tonga", "Trinidad & Tobago", "Tristan da Cunha", "Tunisia", "Türkiye", "Turkmenistan", "Turks & Caicos Islands", "Tuvalu", "U.S. Outlying Islands", "U.S. Virgin Islands", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United Nations", "United States", "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City", "Venezuela", "Vietnam", "Wallis & Futuna", "Western Sahara", "Yemen", "Zambia", "Zimbabwe"];
const AVAIL = [["weekday-morning","Weekday mornings","ہفتے کے دن صبح"],["weekday-evening","Weekday evenings","ہفتے کے دن شام"],["weekend","Weekends","ہفتہ اتوار"],["flexible","Flexible","لچکدار اوقات"]];
const CURRENCIES = ["USD","GBP","EUR","PKR","AED","CAD","AUD"];
const CATEGORIES = [
  ["calc","Mathematics","ریاضی","From early numeracy to advanced problem solving.","ابتدائی گنتی سے اعلیٰ درجے کے سوالات تک۔","Mathematics"],
  ["book","English & literacy","انگریزی اور مطالعہ","Reading, writing, speaking and exam English.","پڑھنا، لکھنا، بولنا اور امتحانی انگریزی۔","English"],
  ["flask","Science","سائنس","Physics, chemistry and biology, level by level.","فزکس، کیمسٹری اور بائیولوجی، درجہ بہ درجہ۔","Science"],
  ["globe","Languages","زبانیں","Learn a language with a tutor who speaks yours.","ایسی زبان سیکھیں، استاد آپ کی زبان بولتا ہو۔","Arabic"],
  ["code","Coding & computing","کوڈنگ اور کمپیوٹر","Programming, computer science and digital skills.","پروگرامنگ، کمپیوٹر سائنس اور ڈیجیٹل مہارتیں۔","Coding"],
  ["target","Exam preparation","امتحان کی تیاری","School, board and entrance exam support.","اسکول، بورڈ اور داخلہ امتحانات کی تیاری۔","Exam preparation"],
  ["music","Music & arts","موسیقی اور فنون","Instruments, voice, drawing and design.","ساز، آواز، ڈرائنگ اور ڈیزائن۔","Music"],
  ["compass","Religious education","مذہبی تعلیم","Faith-based study with tutors you choose yourself.","اپنی پسند کے استاد کے ساتھ مذہبی مطالعہ۔","Religious education"]
];
const opts = (rows, sel, anyEn, anyUr) =>
  `<option value="">${t(anyEn, anyUr)}</option>` + rows.map(([v, en, ur]) => `<option value="${esc(v)}" ${sel === v ? "selected" : ""}>${esc(t(en, ur || en))}</option>`).join("");
const langOpts = (sel) => `<option value="">${t("Any language","کوئی بھی زبان")}</option>` +
  LANGUAGES.map(([v, n]) => `<option value="${v}" ${sel === v ? "selected" : ""}>${v} · ${n}</option>`).join("");
const labelOf = (rows, v) => { const r = rows.find((x) => x[0] === v); return r ? t(r[1], r[2] || r[1]) : v; };

/* ---------- prototype notices ---------- */
const protoBanner = () => (globalThis.TuvioIsConfigured && TuvioIsConfigured()) ? "" : `<div class="proto-banner" role="note"><div class="wrap">${icon("info",16)}<span><b>${t("Service not configured yet.","سروس ابھی ترتیب نہیں دی گئی۔")}</b> ${t("The separate Leresta database project does not exist yet, so accounts, listings, bookings and messages are switched off and nothing typed here is sent anywhere. Payments are not set up.","Leresta کا الگ ڈیٹا بیس منصوبہ ابھی موجود نہیں، اس لیے اکاؤنٹس، لسٹنگز، بکنگز اور پیغامات بند ہیں اور یہاں لکھا ہوا کچھ کہیں نہیں بھیجا جاتا۔ ادائیگیاں ترتیب نہیں دی گئیں۔")}</span></div></div>`;
const protoShort = () => `<p class="note amber" style="margin-bottom:24px"><b>${t("Design prototype only.","صرف ڈیزائن کی جھلک۔")}</b> ${t("This is not a live marketplace: listings, registration, bookings, payments and messaging are not operational, nothing here is sent or stored, and you must not enter personal, payment, identity or child information. Leresta is a provisional working name; brand, domain and trademark checks are pending.","یہ لائیو مارکیٹ پلیس نہیں: لسٹنگز، رجسٹریشن، بکنگز، ادائیگیاں اور پیغامات کام نہیں کر رہے، یہاں کچھ بھیجا یا محفوظ نہیں ہوتا، اور ذاتی، ادائیگی، شناخت یا بچے کی معلومات ہرگز نہ لکھیں۔ Leresta عبوری نام ہے؛ برانڈ، ڈومین اور ٹریڈ مارک کی جانچ باقی ہے۔")}</p>`;
const localZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || t("your local time zone","آپ کا مقامی ٹائم زون"); } catch { return t("your local time zone","آپ کا مقامی ٹائم زون"); } };
const bookingTimeline = () => `<div class="list-card"><span class="icon-box">${icon("calendar",23)}</span><h3>${t("Booking status timeline (preview)","بکنگ کی حالت کا سلسلہ (جھلک)")}</h3><p>${t("No booking exists yet. A real booking would move through these states, with times stored in UTC and shown in your local time zone","ابھی کوئی بکنگ موجود نہیں۔ اصل بکنگ ان حالتوں سے گزرے گی، اوقات UTC میں محفوظ اور آپ کے مقامی ٹائم زون میں ظاہر ہوں گے")} (${esc(localZone())}).</p><div class="timeline">${[t("Requested","درخواست"),t("Accepted","قبول"),t("Scheduled","مقرر"),t("Completed","مکمل"),t("Cancelled","منسوخ"),t("Disputed","متنازع"),t("Refunded","رقم واپس")].map(x=>`<span>${x}</span>`).join("")}</div></div>`;

/* ---------- routing: every section is its own page with its own route ----------
   e.g. #/search, #/messages, #/tutor/LER-T-000001, #/institute/LER-I-000001,
   #/tutor/profile, #/tutor/documents, #/institute/teachers, #/admin/tutors,
   #/admin/users. Old single-word routes still work as aliases, so saved
   links and the back button keep working. Each page shows only its own
   content — nothing is stacked under another page. */
const ROUTE_ALIASES = {
  "": "home", "search": "tutors", "find-tutors": "tutors", "tutors": "tutors",
  "how-it-works": "how", "trust": "safety", "trust-and-safety": "safety",
  "become-a-tutor": "become", "home": "home", "ranking": "ranking", "how-ranking-works": "ranking",
  "signup": "register", "sign-up": "register",
  "jobs": "jobs", "open-requirements": "jobs",
  "dashboard-tutor": "tutor/overview", "tutor-profile": "tutor/profile",
  "tutor-offers": "tutor/offers", "make-offer": "tutor/make-offer",
  "dashboard-student": "learner/overview", "my-requirements": "learner/requirements",
  "my-offers": "learner/offers", "favourites": "learner/favourites",
  "learner/post": "post",
  "dashboard-institute": "institute/overview",
  "dashboard-admin": "admin", "admin/overview": "admin",
  "admin-institutes": "admin/institutes", "admin-documents": "admin/documents",
  "admin-bookings": "admin/bookings", "admin-reports": "admin/reports",
  "admin-announcements": "admin/announcements", "admin-payouts": "admin/payouts",
  "admin-tickets": "admin/tickets",
  "request-tutor": "post", "executive": "ceo",
  "dashboard/learner": "learner/overview", "dashboard/student": "learner/overview",
  "dashboard/guardian": "learner/overview", "dashboard/tutor": "tutor/overview",
  "dashboard/institute": "institute/overview", "dashboard/admin": "admin",
  "dashboard/ceo": "ceo", "dashboard/super-admin": "super-admin"
};
function route() {
  /* Clean URLs are canonical (/hamna, /tutors, ...). The pathname wins;
     a legacy #/hash route is still read here and immediately replaced
     with its clean path by syncUrl() so old saved links keep working. */
  const cleanPath = location.pathname.replace(/^\/+|\/+$/g, "");
  const usePath = cleanPath && cleanPath !== "index.html";
  const raw = usePath ? cleanPath : location.hash.replace(/^#\/?/, "");
  const [path, hashQs] = raw.split("?");
  const qs = usePath ? location.search.replace(/^\?/, "") : (hashQs || "");
  const segments = (path || "").split("/").filter(Boolean).map((x) => {
    try { return decodeURIComponent(x); } catch { return x; }
  });
  const joined = segments.join("/");
  let page = ROUTE_ALIASES[joined] || joined || "home";
  let param = "";
  if (segments[0] === "tutor" && segments.length === 2 &&
      !["overview","profile","documents","offers","earnings","analytics","availability","make-offer","jobs","interviews"].includes(segments[1])) {
    page = "tutor-detail"; param = segments[1];
  } else if (segments[0] === "institute" && segments.length === 2 &&
      !["overview","listing","teachers","documents","jobs","hiring"].includes(segments[1])) {
    page = "institute-detail"; param = segments[1];
  } else if (joined === "tutor") {
    page = "tutor-detail";
  } else if (segments[0] === "blog" && segments.length === 2) {
    page = "blog-detail"; param = segments[1];
  } else if (segments[0] === "jobs" && segments.length === 2) {
    page = "job-detail"; param = segments[1];
  } else if (segments[0] === "resources" && segments.length === 2 && segments[1] === "mine") {
    page = "resources/mine";
  } else if (segments[0] === "subjects" && segments.length === 2) {
    page = "subject-landing"; param = segments[1];
  } else if (segments[0] === "cities" && segments.length === 2) {
    page = "city-landing"; param = segments[1];
  }
  return { page, segments, param, q: new URLSearchParams(qs || "") };
}
/* Canonical clean path for a route name (aliases collapse to one URL). */
const CANONICAL = { home: "/", tutors: "/tutors", how: "/how-it-works",
  safety: "/trust", become: "/become", post: "/post", ceo: "/ceo",
  "learner/overview": "/learner/overview", "tutor/overview": "/tutor/overview",
  "institute/overview": "/institute/overview", admin: "/admin", "super-admin": "/super-admin" };
const canonicalPath = (joined, qs) => {
  const page = ROUTE_ALIASES[joined] || joined || "home";
  const base = CANONICAL[page] || ("/" + joined);
  return base + (qs ? "?" + qs : "");
};
function navigate(url) {
  if (url !== location.pathname + location.search) history.pushState(null, "", url);
  render();
}
const go = (hash) => {
  const raw = String(hash).replace(/^#\/?/, "");
  const [path, qs] = raw.split("?");
  navigate(canonicalPath(path, qs));
};
/* Legacy #/hash link or a programmatic location.hash set by functional.js:
   replace it with the clean path (no extra history entry), then render. */
function syncUrlFromHash() {
  if (!/^#\//.test(location.hash)) return false;
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, qs] = raw.split("?");
  history.replaceState(null, "", canonicalPath(path, qs));
  return true;
}
/* Intercept every in-app link, including the #/ links functional.js renders,
   so navigation is always a clean path with no full reload. */
document.addEventListener("click", (e) => {
  const a = e.target.closest?.('a[href^="#/"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
  e.preventDefault();
  go(a.getAttribute("href"));
});
window.addEventListener("popstate", () => render());

/* ---------- per-page SEO (structure ready; indexing stays OFF pre-launch) ----------
   PRELAUNCH_NOINDEX: while true every page serves noindex,nofollow. The owner
   flips this one flag at launch; private/dashboard routes stay noindex always. */
const PRELAUNCH_NOINDEX = true;
const SITE_ORIGIN = "https://app.hamnainternationalquranacademy.com";
const PRIVATE_PAGES = /^(learner|tutor|institute|admin|ceo|super-admin|messages|bookings|notifications|credits|profile|settings|support|review|dashboard[-/]|executive)/;
const ROUTE_META = {
  home: ["Leresta — Learn without limits | Find tutors and institutes worldwide",
    "Find the right tutor for the way you learn: Quran and Islamic studies, school and college subjects, IT and software, languages and skills — online, in your language and time zone."],
  tutors: ["Find tutors — Leresta", "Search independent tutors by subject, level, lesson language, country, city and budget. Compare approved profiles and book in your time zone."],
  institutes: ["Institutes — Leresta", "Schools, academies and institutes on Leresta, listed only after manual approval."],
  jobs: ["Open requirements — Leresta", "Learner requirements tutors can respond to with offers."],
  post: ["Post a requirement — Leresta", "Describe what you want to learn and compare tutor offers."],
  become: ["Become a tutor — Leresta", "Teach on Leresta: profile, document checks, offers, credits and subscriptions explained."],
  how: ["How it works — Leresta", "How Leresta works for learners, tutors and institutes, step by step."],
  pricing: ["Pricing — Leresta", "Credits, free leads, Premium and teacher subscription plans on Leresta. Payments are currently OFF."],
  blog: ["Blog — Leresta", "Guides and news about learning with tutors: Quran, school, IT, languages and skills."],
  hamna: ["HAMNA International Quran Academy — inside Leresta",
    "Live 1-on-1 Quran classes: Noorani Qaida, Nazra, Tajweed, Hifz and Islamic Studies. One free trial class. A separate academy inside Leresta with its own teachers, plans and panel."],
  payments: ["Payments — Leresta", "Payment providers, credits, commission and subscription plans. All payments are currently OFF (opening soon); no money is taken."],
  help: ["Help centre — Leresta", "Answers and support routes for Leresta learners, tutors and institutes."],
  safety: ["Trust & safety — Leresta", "Verification, child safety, blocking, reporting and moderation on Leresta."],
  policies: ["Policies — Leresta", "Draft Leresta policies: terms, privacy, refunds, cancellation and safeguarding."],
  login: ["Log in — Leresta", "Log in to your Leresta account."],
  ranking: ["How ranking works — Leresta", "How tutors are ordered in Leresta search: relevance and verified checks first, Featured placements always labelled. No pure pay-to-rank."],
  register: ["Sign up — Leresta", "Create a Leresta account as a student, teacher, parent/guardian, academy or company."],
  "job-detail": ["Job detail — Leresta", "Open learning requirement: subject, level, mode, place, budget and how to apply. Contact details are never shown."],
  resources: ["Resource store — Leresta", "Approved learning resources from Leresta tutors and institutes. Free resources download now; paid checkout opens when payments open."]
};
function applySeo(page, joined) {
  const meta = ROUTE_META[page] || ROUTE_META.home;
  document.title = meta[0];
  const set = (sel, attr, val) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, val); };
  set('meta[name="description"]', "content", meta[1]);
  set('meta[property="og:title"]', "content", meta[0]);
  set('meta[property="og:description"]', "content", meta[1]);
  const url = SITE_ORIGIN + canonicalPath(joined || (page === "home" ? "" : page));
  set('link[rel="canonical"]', "href", url);
  set('meta[property="og:url"]', "content", url);
  const priv = PRIVATE_PAGES.test(joined || page) && !["tutor-detail", "institute-detail"].includes(page);
  set('meta[name="robots"]', "content",
    (PRELAUNCH_NOINDEX || priv) ? "noindex,nofollow" : "index,follow");
}

const UI_LANGS = [["en","English"],["ur","اردو"],["ar","العربية"],["zh","中文"],["ms","Bahasa Melayu"]];
const langSelect = () => {
  const cur = localStorage.getItem("leresta-ui-lang") || lang;
  return `<select class="ui-lang-select" data-ui-lang aria-label="Language / زبان">${UI_LANGS.map(([c, n]) =>
    `<option value="${c}" ${c === cur ? "selected" : ""}>${n}</option>`).join("")}</select>`;
};
function header(active) {
  const links = [
    ["tutors", "tutors", t("Find tutors","استاد تلاش کریں")],
    ["jobs", "jobs", t("Jobs","کام")],
    ["institutes", "institutes", t("Institutes","ادارے")],
    ["become", "become", t("Become a tutor","استاد بنیں")]
  ];
  return protoBanner() + `<div class="wrap header-in">
    <button class="menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="drawer" aria-label="${t("Menu — all pages","مینو — تمام صفحات")}">${icon("menu", 26)}<span class="menu-btn-label">${t("Menu","مینو")}</span></button>
    <a class="logo" href="/" aria-label="Leresta — ${t("home","ہوم")}">${logoMark}${wordmark}</a>
    <nav class="main-nav" aria-label="${t("Main","مرکزی مینو")}">${links.map(([p, k, l]) => `<a href="/${p}" class="${active === k ? "active" : ""}" ${active === k ? 'aria-current="page"' : ""}>${l}</a>`).join("")}<a href="/hamna" class="nav-hamna ${active === "hamna" ? "active" : ""}" ${active === "hamna" ? 'aria-current="page"' : ""}>${hamnaMark}<span>HAMNA Academy</span></a></nav>
    <div class="header-actions">
      ${langSelect()}
      <span id="auth-actions" style="display:contents"><a class="btn btn-ghost btn-sm auth-btn" href="/login">${t("Log in","لاگ اِن")}</a>
      <a class="btn btn-primary btn-sm auth-btn" href="/register">${t("Sign up free","مفت سائن اپ")}</a></span>
    </div>
  </div>`;
}
/* Hamburger drawer: three lines at the top on every size (user order
   2026-12-17). It lives in #drawer-root under <body> — NOT inside the
   header, whose backdrop-filter would trap position:fixed (the bottom-nav
   bug). functional.js fills #drawer-profile / #drawer-links for the signed
   in role; the guest list below is the default. */
function drawer(active) {
  const guest = [
    ["","home",t("Home","ہوم")],["tutors","tutors",t("Find tutors","استاد تلاش کریں")],
    ["institutes","institutes",t("Institutes","ادارے")],["jobs","jobs",t("Jobs","کام")],
    ["post","post",t("Post a requirement","اپنی ضرورت لکھیں")],
    ["hamna","hamna",t("HAMNA Academy","HAMNA اکیڈمی")],
    ["become","become",t("Become a tutor","استاد بنیں")],
    ["how-it-works","how",t("How it works","یہ کیسے کام کرتا ہے")],
    ["pricing","pricing",t("Pricing","قیمتیں")],["ranking","ranking",t("How ranking works","ترتیب کیسے بنتی ہے")],
    ["payments","payments",t("Payments","ادائیگیاں")],
    ["blog","blog",t("Blog / Articles","بلاگ / مضامین")],
    ["trust","safety",t("Trust & safety","اعتماد اور حفاظت")],
    ["help","help",t("Help centre","مدد مرکز")],
    ["policies","policies",t("Policies (drafts)","پالیسیاں (مسودے)")],
    ["login","login",t("Log in","لاگ اِن")],["register","register",t("Sign up","سائن اپ")]
  ];
  return `<div class="drawer-overlay" id="drawer-overlay" hidden></div>
  <aside class="drawer" id="drawer" aria-label="${t("Menu — all pages","مینو — تمام صفحات")}" aria-hidden="true">
    <div class="drawer-head">
      <a class="logo" href="/">${logoMark}${wordmark}</a>
      <button class="drawer-close" id="drawer-close" type="button" aria-label="${t("Close menu","مینو بند کریں")}">✕</button>
    </div>
    <div id="drawer-profile"></div>
    <nav class="drawer-nav" id="drawer-links">${guest.map(([pg,k,l]) =>
      `<a href="/${pg}" data-drawer-page="${k}" class="${active === k ? "on" : ""}">${l}</a>`).join("")}</nav>
    <div class="drawer-foot">
      ${langSelect()}
      <span id="drawer-auth" style="display:contents"></span>
    </div>
  </aside>`;
}
function closeDrawer() {
  const d = document.getElementById("drawer"), o = document.getElementById("drawer-overlay"),
    b = document.getElementById("menu-btn");
  if (d) { d.classList.remove("open"); d.setAttribute("aria-hidden", "true"); }
  if (o) o.hidden = true;
  if (b) b.setAttribute("aria-expanded", "false");
  document.body?.classList.remove("drawer-open");
}
function bottomNav(active) {
  return `<nav class="bottom-nav" aria-label="${t("App navigation","ایپ نیویگیشن")}">
    ${[["","home","home",t("Home","ہوم")],["tutors","tutors","search",t("Search","تلاش")],
       ["messages","messages","chat",t("Messages","پیغامات")],["bookings","bookings","calendar",t("Bookings","بکنگز")],
       ["profile","profile","user",t("Profile","پروفائل")]].map(([pg,k,ic,l]) =>
      `<a href="/${pg}" class="${active === k ? "on" : ""}">${icon(ic,22)}<span>${l}</span></a>`).join("")}
  </nav>`;
}
function footer() {
  const col = (h, rows) => `<div><h4>${h}</h4><ul>${rows.map(([p, l]) => `<li><a href="/${p}">${l}</a></li>`).join("")}</ul></div>`;
  return `<div class="wrap">
    <div class="footer-in">
      <div><a class="logo" href="/">${logoMark}${wordmark}</a>
        <p>${t("Learn without limits. Leresta is being built to connect learners, independent tutors and institutes for online lessons — across subjects, languages and time zones.","سیکھنے کی کوئی حد نہیں۔ Leresta اس لیے بنایا جا رہا ہے کہ سیکھنے والے، آزاد اساتذہ اور ادارے آن لائن اسباق کے لیے جُڑ سکیں — ہر مضمون، ہر زبان، ہر ٹائم زون میں۔")}</p></div>
      ${col(t("Learn","سیکھیں"), [["tutors",t("Find tutors","استاد تلاش کریں")],["institutes",t("Institutes","ادارے")],["post",t("Post a requirement","اپنی ضرورت لکھیں")],["how-it-works",t("How it works","یہ کیسے کام کرتا ہے")],["pricing",t("Pricing","قیمتیں")],["ranking",t("How ranking works","ترتیب کیسے بنتی ہے")],["resources",t("Resource store","وسائل اسٹور")],["blog",t("Blog / Articles","بلاگ / مضامین")]])}
      ${col(t("Teach","پڑھائیں"), [["become",t("Become a tutor","استاد بنیں")],["register?role=institute",t("For institutes","اداروں کے لیے")],["pricing",t("Pricing","قیمتیں")],["payments",t("Payments","ادائیگیاں")]])}
      <div><h4>HAMNA</h4><ul>
        <li><a href="/hamna">${t("HAMNA Academy","HAMNA اکیڈمی")}</a></li>
        <li><a href="/trust">${t("Trust & safety","اعتماد اور حفاظت")}</a></li>
        <li><a href="/help">${t("Help centre","مدد مرکز")}</a></li>
        <li><a href="/policies">${t("Policies (drafts)","پالیسیاں (مسودے)")}</a></li></ul></div>
    </div>
    ${(globalThis.TuvioIsConfigured && TuvioIsConfigured()) ? "" : `<div class="footer-proto" role="note"><p><b>${t("Service not configured yet.","سروس ابھی ترتیب نہیں دی گئی۔")}</b> ${t("Until the separate Leresta database project exists and is connected, nothing typed here is sent or stored. Leresta is a provisional working name; brand, domain and trademark checks are still pending.","جب تک Leresta کا الگ ڈیٹا بیس منصوبہ موجود اور منسلک نہ ہو، یہاں لکھا ہوا کچھ بھیجا یا محفوظ نہیں ہوتا۔ Leresta عبوری نام ہے؛ برانڈ، ڈومین اور ٹریڈ مارک کی جانچ ابھی باقی ہے۔")}</p></div>`}
    <div class="footer-base">
      <span>© 2026 Leresta · ${t("Working name — domain and trademark checks are still pending.","عبوری نام — ڈومین اور ٹریڈ مارک کی جانچ ابھی باقی ہے۔")}</span>
      <span>${t("Payments are not set up yet; no card details are ever asked for here.","ادائیگیاں ابھی ترتیب نہیں دی گئیں؛ یہاں کارڈ کی تفصیلات کبھی نہیں مانگی جاتیں۔")}</span>
    </div></div>`;
}
const pageHead = (crumb, h1, lead) => `<section class="page-head"><div class="wrap">
  <p class="crumbs"><a href="/">${t("Home","ہوم")}</a> &nbsp;/&nbsp; ${crumb}</p>
  <h1>${h1}</h1><p class="lead">${lead}</p></div></section>`;
const emptyState = (ic, pill, h, p, actions) => `<div class="empty">
  <div class="icon-box">${icon(ic, 26)}</div>
  ${pill ? `<span class="status-pill">${pill}</span>` : ""}
  <h3>${h}</h3><p>${p}</p>${actions ? `<div class="row">${actions}</div>` : ""}</div>`;

/* ---------- FAQ (safe answers) ---------- */
const FAQS = () => [
  [t("Can I browse without an account?","کیا میں اکاؤنٹ کے بغیر دیکھ سکتا ہوں؟"),
   t("Yes. Public pages, approved tutor profiles and filters can be browsed without an account; an account is needed to post a requirement, book or message. If the banner at the top says the service is not configured yet, listings and accounts are switched off. Payments are not set up yet.","جی ہاں۔ عوامی صفحات، منظور شدہ استاد پروفائلز اور فلٹرز اکاؤنٹ کے بغیر دیکھے جا سکتے ہیں؛ ضرورت لکھنے، بکنگ یا پیغام کے لیے اکاؤنٹ چاہیے۔ اگر اوپر لکھا ہے کہ سروس ابھی ترتیب نہیں دی گئی تو لسٹنگز اور اکاؤنٹس بند ہیں۔ ادائیگیاں ابھی ترتیب نہیں دی گئیں۔")],
  [t("How do I choose a tutor?","میں استاد کیسے منتخب کروں؟"),
   t("Compare subject, level, lesson language, availability in your time zone, the listed rate and exactly which checks were completed — or post a requirement and compare offers. No tutor is assigned to you and no match is guaranteed.","جب اصل لسٹنگز ہوں گی تو مضمون، درجہ، سبق کی زبان، آپ کے ٹائم زون میں دستیابی، درج فیس اور مکمل شدہ جانچوں کا موازنہ کریں — یا ضرورت لکھ کر پیشکشوں کا موازنہ کریں۔ کوئی استاد آپ پر مسلط نہیں ہوگا اور ملاپ کی ضمانت نہیں۔")],
  [t("Are all tutors verified?","کیا تمام اساتذہ تصدیق شدہ ہیں؟"),
   t("We do not make that blanket claim. Identity checks and qualification checks are different and will be labelled separately, showing only what was actually completed.","ہم یہ عمومی دعویٰ نہیں کرتے۔ شناخت اور قابلیت کی جانچ الگ ہیں اور الگ ظاہر ہوں گی، صرف وہی جو اصل میں مکمل ہوا ہو۔ اس جھلک کے کسی پروفائل پر کوئی جانچ نہیں ہے۔")],
  [t("Can I book a free trial?","کیا میں مفت آزمائشی سبق بُک کر سکتا ہوں؟"),
   t("Not confirmed. Trial length, eligibility, cancellation and how the tutor is paid for trial time must be settled first, so no free trial is promised today.","طے نہیں ہوا۔ آزمائشی سبق کی مدت، اہلیت، منسوخی اور استاد کے وقت کی ادائیگی پہلے طے ہونا ضروری ہے، اس لیے آج مفت آزمائشی سبق کا وعدہ نہیں۔")],
  [t("How much do lessons cost?","اسباق کی قیمت کیا ہوگی؟"),
   t("Rates vary by tutor and are shown on each approved profile. Payments are not set up yet, so a booking request does not take any money and no card details are asked for.","فیس ہر استاد کی الگ ہوگی اور ابھی کوئی لائیو فیس نہیں ہے۔ لسٹنگز آنے پر بکنگ کی تصدیق سے پہلے کل قیمت، کرنسی، سبق کی مدت اور ہر اضافی رقم دکھانا ضروری ہوگا۔")],
  [t("Are lessons online?","کیا اسباق آن لائن ہوں گے؟"),
   t("Online lessons are the initial scope. The exact delivery method and meeting tool are still to be confirmed, and in-person lessons are not part of the first version.","شروع میں آن لائن اسباق کا منصوبہ ہے۔ اصل طریقہ اور میٹنگ اوزار ابھی طے ہونا باقی ہیں، اور بالمشافہ اسباق پہلے ورژن کا حصہ نہیں ہیں۔")],
  [t("Can children use Leresta?","کیا بچے Leresta استعمال کر سکتے ہیں؟"),
   t("Children's learning is planned to be guardian-managed, with no unsupervised child account. Private contact sharing would be restricted, and safeguarding rules need legal review before launch. Never enter a child's private contact details in a requirement or message.","بچوں کی تعلیم سرپرست کے زیرِ انتظام رکھنے کا منصوبہ ہے، بغیر نگرانی بچے کا اکاؤنٹ نہیں ہوگا۔ نجی رابطے پر پابندی ہوگی اور آغاز سے پہلے حفاظتی اصولوں کا قانونی جائزہ ضروری ہے۔ اس جھلک میں بچے کی کوئی معلومات نہ لکھیں۔")],
  [t("Can I find tutors in different countries?","کیا مختلف ممالک کے اساتذہ ملیں گے؟"),
   t("Leresta is designed for international online learning across time zones, but actual availability will depend on rollout, real approved tutors, payments and local rules. It is not available in every country today.","Leresta مختلف ٹائم زونز میں بین الاقوامی آن لائن تعلیم کے لیے ڈیزائن کیا گیا ہے، مگر اصل دستیابی کا انحصار آغاز کے مراحل، منظور شدہ اساتذہ، ادائیگیوں اور مقامی اصولوں پر ہوگا۔ آج یہ ہر ملک میں دستیاب نہیں ہے۔")]
];
const faqHtml = () => `<div class="faq">${FAQS().map(([q, a], i) => `
  <div class="faq-item"><button type="button" aria-expanded="false" data-faq="${i}"><span>${q}</span><span class="chev">${icon("chev", 20)}</span></button>
  <div class="faq-a"><p>${a}</p></div></div>`).join("")}</div>`;

const searchForm = (id) => `<form class="search-card search-card-simple" id="${id}">
  <div class="mode-tabs" role="group" aria-label="${t("Lesson type","سبق کی قسم")}">
    <button type="button" class="mode-tab on" data-hero-mode="online" aria-pressed="true">${t("Online","آن لائن")}</button>
  </div>
  <div class="field"><label for="${id}-subject">${t("What do you want to learn?","آپ کیا سیکھنا چاہتے ہیں؟")}</label>
    <input id="${id}-subject" name="subject" list="subject-list" placeholder="${t("e.g. Mathematics, Quran, English","مثلاً ریاضی، قرآن، انگریزی")}" autocomplete="off">
    <datalist id="subject-list">${SUBJECTS.map((s) => `<option value="${s}">`).join("")}</datalist></div>
  <button class="btn btn-primary" type="submit">${icon("search", 19)} ${t("Search tutors","استاد تلاش کریں")}</button>
  <p class="fn-meta search-simple-note">${t("Level, language, budget and more filters are on the results page.","درجہ، زبان، بجٹ اور مزید فلٹرز نتائج کے صفحے پر ہیں۔")}</p>
</form>`;

function homePage() {
  const steps = [
    ["search", t("Search, or describe what you need","تلاش کریں، یا اپنی ضرورت بتائیں"), t("Filter by subject, level, language, budget and time zone — or post a requirement and let matching tutors respond with offers.","مضمون، درجہ، زبان، بجٹ اور ٹائم زون سے چھانٹی کریں — یا اپنی ضرورت لکھیں اور مناسب اساتذہ کو پیشکش بھیجنے دیں۔")],
    ["chat", t("Compare profiles and offers","پروفائلز اور پیشکشوں کا موازنہ کریں"), t("See the tutor's subjects, languages, rate and which checks were actually completed, before you decide anything.","فیصلے سے پہلے استاد کے مضامین، زبانیں، فیس اور یہ دیکھیں کہ کون سی جانچ واقعی مکمل ہوئی ہے۔")],
    ["calendar", t("Book a time that suits you both","ایسا وقت بُک کریں جو دونوں کو مناسب ہو"), t("Times are shown in your own time zone, double bookings are blocked, and the lesson link stays private to the booking.","اوقات آپ کے اپنے ٹائم زون میں نظر آئیں گے، ایک ہی وقت کی دو بکنگز روکی جائیں گی، اور سبق کا لنک بکنگ تک محدود رہے گا۔")],
    ["spark", t("Learn, then review honestly","سیکھیں، پھر ایمانداری سے رائے دیں"), t("Reviews will only be possible after a completed lesson, so what you read comes from real bookings.","رائے صرف مکمل شدہ سبق کے بعد ممکن ہوگی، تاکہ جو آپ پڑھیں وہ اصل بکنگز سے آیا ہو۔")]
  ];
  return `
  <section class="hero"><div class="wrap hero-in">
    <div>
      <span class="eyebrow">${t("Learn without limits","سیکھنے کی کوئی حد نہیں")}</span>
      <h1>${t(`Find the right tutor for the way <span class="accent">you learn<svg viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8C60 2 140 2 198 7" stroke="#087F75" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span>.`,
              `اپنے سیکھنے کے انداز کے مطابق <span class="accent">صحیح استاد</span> تلاش کریں۔`)}</h1>
      <p class="lead">${t("Leresta is being built to connect learners, independent tutors and institutes worldwide — searchable profiles, prices shown up front, and lessons in your language and time zone.","Leresta اس لیے بنایا جا رہا ہے کہ دنیا بھر کے سیکھنے والے، آزاد اساتذہ اور ادارے جُڑ سکیں — قابلِ تلاش پروفائلز، پہلے سے ظاہر قیمتیں، اور آپ کی زبان و ٹائم زون میں اسباق۔")}</p>
      <div class="hero-auth" id="hero-auth">
        <a class="btn btn-primary btn-lg" href="/register">${t("Create free account","مفت اکاؤنٹ بنائیں")}</a>
        <a class="btn btn-outline btn-lg" href="/hamna">${hamnaMark}<span>${t("HAMNA Quran Academy","HAMNA قرآن اکیڈمی")}</span></a>
      </div>
      <nav class="role-entries" aria-label="${t("Register as","بطور رجسٹر کریں")}">
        <span>${t("Register as:","بطور رجسٹر کریں:")}</span>
        <a href="/register?role=learner">${t("Student","طالب علم")}</a>
        <a href="/register?role=tutor">${t("Teacher","استاد")}</a>
        <a href="/register?role=guardian">${t("Parent","والدین")}</a>
        <a href="/register?role=institute&org=academy">${t("Academy","اکیڈمی")}</a>
        <a href="/register?role=institute&org=company">${t("Company","کمپنی")}</a>
      </nav>
      ${searchForm("hero-search")}
      <div class="popular"><span>${t("Popular subjects:","مقبول مضامین:")}</span>
        ${["Mathematics","English","Coding","Arabic","Exam preparation"].map((s) => `<a class="chip" href="/tutors?subject=${encodeURIComponent(s)}">${s}</a>`).join("")}</div>
      <p class="hero-note">${icon("info", 18)}<span>${t("No invented tutors, ratings or prices — a profile appears only after a real person registers and the profile is approved. Payments are not set up yet.","کوئی فرضی استاد، ریٹنگ یا قیمت نہیں — پروفائل تبھی آئے گا جب اصل شخص رجسٹر ہو اور پروفائل منظور ہو۔ ادائیگیاں ابھی ترتیب نہیں دی گئیں۔")}</span></p>
    </div>
    <div class="hero-art" aria-hidden="true">
      <svg class="orbit" viewBox="0 0 520 440" fill="none"><circle cx="265" cy="215" r="185" stroke="#C6C2F5" stroke-dasharray="3 9" stroke-width="2"/><circle cx="265" cy="215" r="128" stroke="#A9DCD5" stroke-dasharray="3 9" stroke-width="2"/><circle cx="450" cy="215" r="7" fill="#5046E5"/><circle cx="137" cy="215" r="6" fill="#087F75"/><circle cx="265" cy="30" r="5" fill="#087F75"/></svg>
      <span class="art-badge">${t("Online lessons","آن لائن اسباق")} <i>·</i> ${t("your time zone","آپ کا ٹائم زون")}</span>
      <div class="art-card art-search"><div class="bar">${icon("search", 17)} ${t("Mathematics · Secondary","ریاضی · سیکنڈری")}</div>
        <div class="tags"><span class="tag">English</span><span class="tag teal">اردو</span><span class="tag">${t("Evenings","شام کے اوقات")}</span><span class="tag teal">${t("Budget set by you","بجٹ آپ کا مقرر کردہ")}</span></div></div>
      <div class="art-card art-lang"><span class="globe">${icon("globe", 22)}</span>
        <span><b>${t("Many languages","کئی زبانیں")}</b><small>English · اردو · العربية · 中文</small></span></div>
      <div class="art-card art-cal"><h4>${t("Availability","دستیابی")} <span>${t("local time","مقامی وقت")}</span></h4>
        <div class="cal-grid">${Array.from({ length: 28 }, (_, i) => `<i class="${[4, 11, 18].includes(i) ? "on" : [6, 13, 22].includes(i) ? "alt" : ""}"></i>`).join("")}</div></div>
    </div>
  </div></section>

  <section class="section"><div class="wrap">
    <div class="head"><span class="eyebrow">${t("Subjects","مضامین")}</span>
      <h2>${t("One place for every kind of learning","ہر طرح کی تعلیم کے لیے ایک جگہ")}</h2>
      <p class="lead">${t("Open to all backgrounds. Religious education sits here as one equal category — not the identity of the platform.","سب کے لیے کھلا۔ مذہبی تعلیم یہاں باقی شعبوں کے برابر ایک شعبہ ہے — پلیٹ فارم کی پہچان نہیں۔")}</p></div>
    <div class="grid grid-4">${CATEGORIES.map(([ic, en, ur, den, dur, subj], i) => `
      <a class="card cat-card" href="/tutors?subject=${encodeURIComponent(subj)}">
        <span class="icon-box ${i % 2 ? "teal" : ""}">${icon(ic, 25)}</span>
        <h3>${t(en, ur)}</h3><p>${t(den, dur)}</p>
        <span class="go">${t("Browse tutors","اساتذہ دیکھیں")} <span class="flip">${icon("arrow", 16)}</span></span></a>`).join("")}</div>
  </div></section>

  <section class="section tint"><div class="wrap">
    <div class="head"><span class="eyebrow">${t("Tutors","اساتذہ")}</span>
      <h2>${t("Approved tutor profiles","منظور شدہ استاد پروفائلز")}</h2>
      <p class="lead">${t("Each approved profile is planned to show subjects, levels, languages, time zone, the tutor's own rate, and exactly which checks were completed.","ہر منظور شدہ پروفائل میں مضامین، درجات، زبانیں، ٹائم زون، استاد کی اپنی فیس، اور یہ دکھانے کا منصوبہ ہے کہ کون سی جانچ مکمل ہوئی ہے۔")}</p></div>
    <div id="home-tutors"></div>
  </div></section>

  <section class="section"><div class="wrap">
    <div class="head"><span class="eyebrow">${t("Blog","بلاگ")}</span>
      <h2>${t("Latest articles","تازہ مضامین")}</h2>
      <p class="lead">${t("Guides about learning Quran, school subjects, IT and skills with a tutor. New articles are posted daily — read and share them.",
        "استاد سے قرآن، اسکول مضامین، IT اور skills سیکھنے کی رہنمائی۔ نئے مضامین روزانہ شائع ہوتے ہیں — پڑھیں اور share کریں۔")}</p></div>
    <div id="home-posts"></div>
  </div></section>

  <section class="section"><div class="wrap"><div class="band">
    <div><span class="eyebrow">${t("Post a requirement","اپنی ضرورت لکھیں")}</span>
      <h2>${t("Can't find the right fit? Describe it.","صحیح استاد نہیں مل رہا؟ اپنی ضرورت بیان کریں۔")}</h2>
      <p>${t("Tell us the subject, level, budget, schedule and goal. The requirement is checked first, matching tutors send offers, and you choose — no one is assigned to you.","مضمون، درجہ، بجٹ، اوقات اور مقصد بتائیں۔ ضرورت کا پہلے جائزہ ہوگا، مناسب اساتذہ پیشکش بھیجیں گے، اور انتخاب آپ کا ہوگا — کوئی آپ پر مسلط نہیں ہوگا۔")}</p>
      <p style="margin-top:26px"><a class="btn btn-light" href="/post">${t("Start a requirement","ضرورت لکھنا شروع کریں")} <span class="flip">${icon("arrow", 17)}</span></a></p></div>
    <div class="steps-mini">
      ${[[t("Describe","بیان کریں"), t("subject, level, goal and budget","مضمون، درجہ، مقصد اور بجٹ")],
         [t("Compare offers","پیشکشوں کا موازنہ"), t("from tutors who match your filters","ان اساتذہ سے جو آپ کی شرائط پر پورا اتریں")],
         [t("You choose","انتخاب آپ کا"), t("accept one offer, then book the lesson","ایک پیشکش قبول کریں، پھر سبق بُک کریں")]]
        .map(([b, s], i) => `<div><span class="num ${i === 1 ? "teal" : ""}">${i + 1}</span><p><b>${b}</b> — ${s}</p></div>`).join("")}
    </div>
  </div></div></section>

  <section class="section tint"><div class="wrap">
    <div class="head"><span class="eyebrow">${t("How it works","یہ کیسے کام کرتا ہے")}</span>
      <h2>${t("From searching to learning, in four steps","تلاش سے سیکھنے تک، چار مراحل میں")}</h2></div>
    <div class="grid grid-4">${steps.map(([ic, h, p], i) => `
      <div class="card step-card"><span class="num ${i % 2 ? "teal" : ""}">${i + 1}</span>
      <h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
    <p style="margin-top:28px"><a class="btn btn-ghost" href="/how-it-works">${t("See learner, tutor and institute journeys","طالب علم، استاد اور ادارے کا راستہ دیکھیں")}</a></p>
  </div></section>

  <section class="section"><div class="wrap split">
    <div><span class="eyebrow">${t("Institutes","ادارے")}</span>
      <h2 style="font-size:clamp(1.7rem,3.4vw,2.4rem);margin-bottom:14px">${t("Schools and academies, listed properly","اسکول اور اکیڈمیاں، درست طریقے سے درج")}</h2>
      <p class="lead">${t("Institutes are planned to get an organisation profile, staff roles, a tutor roster and an admissions dashboard — after the organisation and its owner are checked.","اداروں کے لیے ادارے کا پروفائل، عملے کے کردار، اساتذہ کی فہرست اور داخلوں کا ڈیش بورڈ منصوبے میں ہے — ادارے اور اس کے مالک کی جانچ کے بعد۔")}</p>
      <ul class="checklist">
        <li>${icon("check", 19)}<span><b>${t("Manually approved at first","شروع میں دستی منظوری")}</b> — ${t("listings are reviewed by a person, not auto-published.","لسٹنگز کا جائزہ انسان کرے گا، خودکار اشاعت نہیں ہوگی۔")}</span></li>
        <li>${icon("check", 19)}<span><b>${t("Courses and tutors in one place","کورسز اور اساتذہ ایک جگہ")}</b> — ${t("so families can compare without chasing messages.","تاکہ خاندان پیغامات کے پیچھے بھاگے بغیر موازنہ کر سکیں۔")}</span></li>
        <li>${icon("check", 19)}<span><b>${t("Referrals tracked","حوالے درج ہوں گے")}</b> — ${t("admissions that come through Leresta are recorded, not guessed.","Leresta کے ذریعے آنے والے داخلے درج ہوں گے، اندازے سے نہیں۔")}</span></li>
      </ul>
      <p style="margin-top:28px"><a class="btn btn-primary" href="/institutes">${t("Browse institutes","ادارے دیکھیں")}</a></p></div>
    <div class="panel-art" aria-hidden="true">
      ${[["building", t("Organisation profile","ادارے کا پروفائل"), t("Checked before publishing","اشاعت سے پہلے جانچ"), ""],
         ["users", t("Tutor roster","اساتذہ کی فہرست"), t("Only approved profiles shown","صرف منظور شدہ پروفائلز"), "offset"],
         ["list", t("Admissions","داخلے"), t("Enquiries and referrals in one list","استفسارات اور حوالے ایک فہرست میں"), ""]]
        .map(([ic, b, s, c]) => `<div class="mini-row ${c}"><span class="icon-box">${icon(ic, 21)}</span><span><b>${b}</b><small>${s}</small></span></div>`).join("")}
    </div>
  </div></section>

  <section class="section tint"><div class="wrap">
    <div class="head"><span class="eyebrow">${t("Trust & safety","اعتماد اور حفاظت")}</span>
      <h2>${t("Trust is a design decision, not a badge","اعتماد ڈیزائن کا فیصلہ ہے، بیج نہیں")}</h2></div>
    <div class="grid grid-3">
      ${[["shield", t("Checks labelled separately","جانچیں الگ الگ ظاہر"), t("Identity checked and qualification checked will mean different, specific things — never one vague “verified” tick.","شناخت کی جانچ اور قابلیت کی جانچ کے الگ، واضح معنی ہوں گے — ایک مبہم ”تصدیق شدہ“ نشان کبھی نہیں۔")],
         ["heart", t("Children first","بچے سب سے پہلے"), t("Guardian-managed accounts for minors, restricted private contact sharing, reporting and blocking built in.","نابالغوں کے اکاؤنٹس سرپرست کے زیرِ انتظام، نجی رابطے پر پابندی، رپورٹ اور بلاک کی سہولت شامل۔")],
         ["chat", t("Reviews from real lessons","اصل اسباق سے رائے"), t("A review will only be possible after a completed booking. No bought praise, no invented ratings.","رائے صرف مکمل بکنگ کے بعد ممکن ہوگی۔ نہ خریدی ہوئی تعریف، نہ فرضی ریٹنگ۔")],
         ["doc", t("Private documents stay private","نجی دستاویزات نجی رہیں گی"), t("Identity documents and contact details are planned to be access-controlled, never shown on public profiles.","شناختی دستاویزات اور رابطے کی تفصیلات تک رسائی محدود رکھنے کا منصوبہ ہے، عوامی پروفائل پر کبھی نہیں۔")],
         ["scale", t("Disputes have a path","تنازعات کا راستہ موجود"), t("Bookings carry clear states — requested, scheduled, completed, cancelled, disputed, refunded — with an audit trail.","بکنگز کی واضح حالتیں ہوں گی — درخواست، مقرر، مکمل، منسوخ، متنازع، واپس — مکمل ریکارڈ کے ساتھ۔")],
         ["flag", t("Sponsored means labelled","اشتہار ہو تو ظاہر ہوگا"), t("If paid placement ever exists, it will be marked as sponsored. Ranking is planned around relevance and quality.","اگر کبھی ادا شدہ جگہ ہوئی تو اسے اشتہار لکھا جائے گا۔ ترتیب مطابقت اور معیار پر رکھنے کا منصوبہ ہے۔")]]
        .map(([ic, h, p], i) => `<div class="card"><span class="icon-box ${i % 2 ? "teal" : ""}">${icon(ic, 24)}</span><h3>${h}</h3><p>${p}</p></div>`).join("")}
    </div>
    <p style="margin-top:28px"><a class="btn btn-ghost" href="/trust">${t("Read the trust & safety plan","اعتماد و حفاظت کا منصوبہ پڑھیں")}</a></p>
  </div></section>

  <section class="section"><div class="wrap split">
    <div class="panel-art" aria-hidden="true">
      ${[["card", t("Tutor's own rate","استاد کی اپنی فیس"), t("Shown on the profile","پروفائل پر ظاہر"), ""],
         ["list", t("Any platform fee","پلیٹ فارم کی فیس"), t("Shown before you pay","ادائیگی سے پہلے ظاہر"), "offset"],
         ["wallet", t("Total before booking","بکنگ سے پہلے کل رقم"), t("No surprises at checkout","ادائیگی پر کوئی حیرانی نہیں"), ""]]
        .map(([ic, b, s, c]) => `<div class="mini-row ${c}"><span class="icon-box teal">${icon(ic, 21)}</span><span><b>${b}</b><small>${s}</small></span></div>`).join("")}
    </div>
    <div><span class="eyebrow">${t("Pricing transparency","قیمت میں شفافیت")}</span>
      <h2 style="font-size:clamp(1.7rem,3.4vw,2.4rem);margin-bottom:14px">${t("You see the price before you commit","فیصلے سے پہلے قیمت نظر آئے گی")}</h2>
      <p class="lead">${t("Tutors are planned to set their own rates. The rate, any platform fee and the total are designed to be visible before payment — and card details will never be stored by Leresta.","اساتذہ اپنی فیس خود مقرر کریں گے۔ فیس، پلیٹ فارم کی رقم اور کل رقم ادائیگی سے پہلے دکھانے کا ڈیزائن ہے — اور کارڈ کی تفصیلات Leresta کبھی محفوظ نہیں کرے گا۔")}</p>
      <p class="note amber" style="margin-top:24px"><b>${t("No live rates yet.","ابھی کوئی لائیو فیس نہیں۔")}</b> ${t("Rates and any charges will be shown when real listings are available. Before you confirm a booking, the total price, currency, lesson duration and any charges must be shown clearly. Nothing here promises a subscription, free trial, commission rate or payment method.","جب اصل لسٹنگز دستیاب ہوں گی تو فیس اور کوئی بھی اضافی رقم دکھائی جائے گی۔ بکنگ کی تصدیق سے پہلے کل قیمت، کرنسی، سبق کی مدت اور ہر اضافی رقم واضح دکھانا ضروری ہوگا۔ یہاں سبسکرپشن، مفت آزمائشی سبق، کمیشن کی شرح یا ادائیگی کے طریقے کا کوئی وعدہ نہیں۔")}</p></div>
  </div></section>

  <section class="section tint"><div class="wrap split">
    <div><span class="eyebrow">${t("Become a tutor","استاد بنیں")}</span>
      <h2 style="font-size:clamp(1.7rem,3.4vw,2.4rem);margin-bottom:14px">${t("Teach the students who are looking for you","ان طالب علموں کو پڑھائیں جو آپ کو تلاش کر رہے ہیں")}</h2>
      <p class="lead">${t("Set your subjects, languages, rate, time zone and availability. Respond to requirements that match you, instead of chasing leads.","اپنے مضامین، زبانیں، فیس، ٹائم زون اور اوقات مقرر کریں۔ لیڈز کے پیچھے بھاگنے کے بجائے ان ضرورتوں کا جواب دیں جو آپ سے میل کھائیں۔")}</p>
      <ul class="checklist">
        <li>${icon("check", 19)}<span>${t("Your rate, your schedule, your subjects","آپ کی فیس، آپ کے اوقات، آپ کے مضامین")}</span></li>
        <li>${icon("check", 19)}<span>${t("Requirements matched to your profile","آپ کے پروفائل سے میل کھاتی ضرورتیں")}</span></li>
        <li>${icon("check", 19)}<span>${t("No promise of students or income — anyone who promises that is selling something","طالب علم یا آمدنی کا کوئی وعدہ نہیں — جو یہ وعدہ کرے، وہ کچھ بیچ رہا ہے")}</span></li>
      </ul>
      <p style="margin-top:28px"><a class="btn btn-primary" href="/become">${t("See how teaching works","پڑھانے کا طریقہ دیکھیں")}</a></p></div>
    <div class="panel-art" aria-hidden="true">
      ${[["user", t("Profile","پروفائل"), t("Subjects, languages, intro video","مضامین، زبانیں، تعارفی ویڈیو"), ""],
         ["calendar", t("Availability","دستیابی"), t("Your time zone, your hours","آپ کا ٹائم زون، آپ کے اوقات"), "offset"],
         ["inbox", t("Requirements","ضرورتیں"), t("Offers you choose to send","پیشکشیں جو آپ خود بھیجیں"), ""]]
        .map(([ic, b, s, c]) => `<div class="mini-row ${c}"><span class="icon-box">${icon(ic, 21)}</span><span><b>${b}</b><small>${s}</small></span></div>`).join("")}
    </div>
  </div></section>

  <section class="section tint"><div class="wrap">
    <div class="head"><span class="eyebrow">${t("Subjects","مضامین")}</span>
      <h2>${t("Browse tutors by subject","مضمون کے مطابق استاد دیکھیں")}</h2>
      <p class="lead">${t("Online lessons first, in your language and time zone. Home tuition opens only when the admin switches it on.","پہلے آن لائن اسباق، آپ کی زبان اور ٹائم زون میں۔ گھر پر ٹیوشن تبھی کھلے گی جب ایڈمن اسے آن کرے گا۔")}</p></div>
    <nav class="subject-directory" aria-label="${t("Subjects","مضامین")}">
      ${["Quran Reading","Noorani Qaida","Tajweed","Hifz (Quran Memorisation)","Islamic Studies","Mathematics","English","Science","Physics","Chemistry","Biology","Arabic","Urdu","Coding","Python","Web Development","IELTS Preparation","GCSE Preparation","Accounting","Music","Graphic Design","Spoken English","Exam preparation","Homework Help"]
        .map((s) => `<a href="/tutors?subject=${encodeURIComponent(s)}">${s}</a>`).join("")}
      <a href="/tutors"><b>${t("All subjects →","تمام مضامین ←")}</b></a>
    </nav>
  </div></section>

  <section class="section"><div class="wrap"><div class="band hamna-band" style="background:linear-gradient(135deg,#08695F,#172C38)">
    <div>
      <div class="hamna-brand">${hamnaMark}<span><b>HAMNA</b><small>${t("International Quran Academy","انٹرنیشنل قرآن اکیڈمی")}</small></span></div>
      <h2>${t("A separate Quran academy, inside Leresta","Leresta کے اندر الگ قرآن اکیڈمی")}</h2>
      <p>${t("Live 1-on-1 Noorani Qaida, Nazra, Tajweed, Hifz and Islamic Studies with HAMNA's own teachers and monthly plans — and one free trial class. HAMNA teacher profiles join the public marketplace only with each teacher's consent.","HAMNA کے اپنے اساتذہ اور ماہانہ plans کے ساتھ لائیو 1-on-1 نورانی قاعدہ، ناظرہ، تجوید، حفظ اور اسلامیات — اور ایک مفت آزمائشی کلاس۔ HAMNA اساتذہ کے پروفائل عوامی مارکیٹ میں صرف ہر استاد کی اجازت سے آئیں گے۔")}</p>
      <p style="margin-top:24px;display:flex;gap:12px;flex-wrap:wrap">
        <a class="btn btn-light" href="/hamna">${t("Visit HAMNA Academy","HAMNA اکیڈمی دیکھیں")}</a>
        <a class="btn btn-outline-light" href="/panel/">HAMNA Panel</a></p>
    </div>
    <div class="grid grid-2" style="gap:14px">
      ${[["$30",t("Basic · 2 classes / week","Basic · ہفتے میں 2 کلاسز")],["$40",t("Standard · 4 classes / week","Standard · ہفتے میں 4 کلاسز")],["$49",t("Premium · 5 classes / week","Premium · ہفتے میں 5 کلاسز")],[t("Free","مفت"),t("1 trial class","1 آزمائشی کلاس")]]
        .map(([p, d]) => `<div class="card" style="margin:0"><p class="price" style="font-size:1.5rem;font-weight:800;color:var(--midnight)">${p}</p><p>${d}</p></div>`).join("")}
    </div>
  </div></div></section>

  <section class="section"><div class="wrap">
    <div class="head"><span class="eyebrow">${t("Questions","سوالات")}</span>
      <h2>${t("Straight answers, including “not yet”","سیدھے جواب، ”ابھی نہیں“ سمیت")}</h2></div>
    ${faqHtml()}
  </div></section>

  <section class="section" style="padding-top:0"><div class="wrap"><div class="band" style="grid-template-columns:minmax(0,1fr);text-align:center;justify-items:center">
    <div><h2>${t("Learn without limits.","سیکھنے کی کوئی حد نہیں۔")}</h2>
      <p style="max-width:560px;margin:0 auto">${t("Search tutors, post a requirement, or register to teach. Payments are OFF for now — no card is asked for and no money is taken.","استاد تلاش کریں، ضرورت لکھیں، یا پڑھانے کے لیے رجسٹر کریں۔ ادائیگیاں فی الحال بند ہیں — کارڈ نہیں مانگا جاتا اور رقم نہیں لی جاتی۔")}</p>
      <p style="margin-top:28px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-light" href="/tutors">${t("Find tutors","استاد تلاش کریں")}</a>
        <a class="btn btn-outline-light" href="/become">${t("Become a tutor","استاد بنیں")}</a></p></div>
  </div></div></section>`;
}

/* ---------- Find tutors ---------- */
let TF = { subject: "", subjects: [], level: "", language: "", languages: [], countries: [], budget: "", currency: "USD", availability: "", checks: [] };
const filterMulti = (key, rows, chosen) => `<div class="fn-multi" data-filter-multi="${key}">
  <div class="fn-multi-head"><input type="search" data-filter-search placeholder="${t("Search the list…","فہرست میں تلاش کریں…")}" aria-label="${t("Search the list","فہرست میں تلاش")}">
  <span class="fn-multi-count" data-filter-count>${chosen.length} ${t("selected","منتخب")}</span></div>
  <div class="fn-checks fn-multi-box">${rows.map((v) =>
    `<label class="check" data-filter-row data-text="${esc(String(v).toLowerCase())}"><input type="checkbox" data-filter-check="${key}" value="${esc(v)}" ${chosen.includes(v) ? "checked" : ""}> <span>${esc(v)}</span></label>`).join("")}</div>
  <p class="fn-meta">${t("Tick as many as you want — no limit.","جتنے چاہیں منتخب کریں — کوئی حد نہیں۔")}</p></div>`;
const CHECKS = () => [
  ["identity", t("Identity check completed","شناخت کی جانچ مکمل")],
  ["qualification", t("Qualification check completed","قابلیت کی جانچ مکمل")],
  ["video", t("Intro video on profile","پروفائل پر تعارفی ویڈیو")]
];
function tutorChips() {
  const rows = [];
  TF.subjects.forEach((s) => rows.push(["subjects:" + s, s]));
  if (TF.subject) rows.push(["subject", TF.subject]);
  if (TF.level) rows.push(["level", labelOf(LEVELS, TF.level)]);
  TF.languages.forEach((s) => rows.push(["languages:" + s, s]));
  if (TF.language) rows.push(["language", TF.language]);
  TF.countries.forEach((s) => rows.push(["countries:" + s, s]));
  if (TF.budget) rows.push(["budget", `${t("Up to","زیادہ سے زیادہ")} ${TF.currency} ${TF.budget}`]);
  if (TF.availability) rows.push(["availability", labelOf(AVAIL, TF.availability)]);
  TF.checks.forEach((c) => rows.push(["check:" + c, (CHECKS().find((x) => x[0] === c) || [c, c])[1]]));
  return rows.map(([k, l]) => `<span class="chip">${esc(l)}<button type="button" data-clear="${esc(k)}" aria-label="${t("Remove filter","فلٹر ہٹائیں")}: ${esc(l)}">×</button></span>`).join("");
}
function tutorResults() {
  const any = TF.subject || TF.subjects.length || TF.level || TF.language || TF.languages.length || TF.countries.length || TF.budget || TF.availability || TF.checks.length;
  return `<div class="results-bar"><p><b>0</b> ${t("tutor profiles published","استاد پروفائلز شائع شدہ")}${any ? ` · ${t("filters applied","فلٹرز لگے ہوئے ہیں")}` : ""}</p></div>
  <div class="chips">${tutorChips()}</div>
  ${emptyState("search", t("No listings yet","ابھی کوئی لسٹنگ نہیں"),
    any ? t("Nothing matches — because nothing is published yet","کچھ نہیں ملا — کیونکہ ابھی کچھ شائع ہی نہیں ہوا")
        : t("No tutor profiles are published yet","ابھی کوئی استاد پروفائل شائع نہیں ہوا"),
    t("Your filters work, but there are no approved profiles to filter. When registration opens, only reviewed profiles will appear here — with their own rates, languages, time zones and the checks actually completed.","آپ کے فلٹرز کام کر رہے ہیں، مگر چھانٹی کے لیے کوئی منظور شدہ پروفائل موجود نہیں۔ رجسٹریشن کھلنے پر صرف جائزہ شدہ پروفائلز یہاں آئیں گے — اپنی فیس، زبانوں، ٹائم زون اور مکمل شدہ جانچوں کے ساتھ۔"),
    `<a class="btn btn-primary" href="/post">${t("Post a requirement instead","اس کے بجائے ضرورت لکھیں")}</a>
     <button class="btn btn-ghost" type="button" data-reset-tutors>${t("Clear filters","فلٹرز صاف کریں")}</button>`)}
  <p class="note" style="margin-top:20px"><b>${t("How ranking is planned:","ترتیب کا منصوبہ:")}</b> ${t("relevance to your subject, level, language, availability and budget first, then profile quality. Any sponsored placement would be labelled. Ratings will only come from completed lessons.","پہلے آپ کے مضمون، درجے، زبان، اوقات اور بجٹ سے مطابقت، پھر پروفائل کا معیار۔ اشتہاری جگہ ہو تو ظاہر کی جائے گی۔ ریٹنگ صرف مکمل اسباق سے آئے گی۔")}</p>`;
}
function tutorsPage() {
  return pageHead(t("Find tutors","استاد تلاش کریں"), t("Find a tutor","استاد تلاش کریں"),
    t("Browse without an account. Filter by subject, level, language, budget, availability and completed checks.","اکاؤنٹ کے بغیر دیکھیں۔ مضمون، درجہ، زبان، بجٹ، اوقات اور مکمل جانچوں سے چھانٹی کریں۔")) + `
  <div class="wrap">
    <div class="filter-bar" aria-label="${t("Filters","فلٹرز")}">
      <div class="filter-bar-row">
        <input id="x-q" type="search" autocomplete="off"
          placeholder="${t("Search subject, teacher name or ID (LER-T-…)","مضمون، استاد کا نام یا ID تلاش کریں (LER-T-…)")}"
          aria-label="${t("Search tutors","استاد تلاش کریں")}">
        <button type="button" class="btn btn-ghost btn-sm" id="more-filters-btn" aria-expanded="false" aria-controls="more-filters">
          ${t("More filters","مزید فلٹرز")} ▾</button>
      </div>
      <div class="filter-bar-row mode-chips" role="group" aria-label="${t("Teaching mode","پڑھانے کا طریقہ")}">
        <button type="button" class="mode-chip on" data-mode-chip="">${t("All","سب")}</button>
        <button type="button" class="mode-chip" data-mode-chip="online">${t("Online","آن لائن")}</button>
        <button type="button" class="mode-chip" data-mode-chip="assignment">${t("Assignment help","Assignment مدد")}</button>
      </div>
      <div class="filter-chips-row" id="filter-chips" aria-live="polite"></div>
    </div>
    <aside class="filters more-filters" id="more-filters" hidden aria-label="${t("More filters","مزید فلٹرز")}">
      <h3>${t("More filters","مزید فلٹرز")} <button type="button" data-reset-tutors>${t("Clear all","سب صاف کریں")}</button></h3>
      <div id="more-filters-extra"></div>
      <div class="field"><label>${t("Subjects — select as many as you want","مضامین — جتنے چاہیں منتخب کریں")}</label>
        ${filterMulti("subjects", SUBJECTS, TF.subjects)}</div>
      <div class="field"><label for="f-level">${t("Level","درجہ")}</label>
        <select id="f-level">${opts(LEVELS, TF.level, "Any level", "کوئی بھی درجہ")}</select></div>
      <div class="field"><label>${t("Lesson languages — select as many as you want","سبق کی زبانیں — جتنی چاہیں منتخب کریں")}</label>
        ${filterMulti("languages", LANGUAGES.map(([v]) => v), TF.languages)}</div>
      <div class="field"><label>${t("Countries — select as many as you want","ممالک — جتنے چاہیں منتخب کریں")}</label>
        ${filterMulti("countries", COUNTRIES, TF.countries)}</div>
      <div class="field"><label for="f-budget">${t("Max budget per lesson","فی سبق زیادہ سے زیادہ بجٹ")}</label>
        <div class="budget-row"><input id="f-budget" type="number" min="0" inputmode="numeric" value="${esc(TF.budget)}" placeholder="—">
        <select id="f-currency" aria-label="${t("Currency","کرنسی")}">${CURRENCIES.map((c) => `<option ${TF.currency === c ? "selected" : ""}>${c}</option>`).join("")}</select></div></div>
      <div class="field"><label for="f-availability">${t("Availability","دستیابی")}</label>
        <select id="f-availability">${opts(AVAIL, TF.availability, "Any time", "کوئی بھی وقت")}</select></div>
      <fieldset><legend>${t("Checks completed","مکمل جانچیں")}</legend>
        ${CHECKS().map(([v, l]) => `<label class="check"><input type="checkbox" data-check="${v}" ${TF.checks.includes(v) ? "checked" : ""}> <span>${l}</span></label>`).join("")}
      </fieldset>
      <p class="note">${t("Identity and qualification checks are different things and will always be labelled separately.","شناخت اور قابلیت کی جانچ الگ چیزیں ہیں اور ہمیشہ الگ ظاہر ہوں گی۔")}</p>
    </aside>
    <section id="tutor-results" aria-live="polite">${tutorResults()}</section>
  </div>`;
}

/* ---------- Institutes ---------- */
let IF = { q: "", type: "", language: "", subject: "" };
const ITYPES = [["school","School","اسکول"],["academy","Academy","اکیڈمی"],["language","Language centre","زبان کا مرکز"],["exam","Exam preparation centre","امتحان کی تیاری کا مرکز"],["other","Other institute","دیگر ادارہ"]];
function instituteResults() {
  const rows = [];
  if (IF.q) rows.push(["q", IF.q]);
  if (IF.type) rows.push(["type", labelOf(ITYPES, IF.type)]);
  if (IF.language) rows.push(["language", IF.language]);
  if (IF.subject) rows.push(["subject", IF.subject]);
  return `<div class="results-bar"><p><b>0</b> ${t("institutes published","ادارے شائع شدہ")}</p></div>
  <div class="chips">${rows.map(([k, l]) => `<span class="chip">${esc(l)}<button type="button" data-clear-inst="${k}" aria-label="${t("Remove filter","فلٹر ہٹائیں")}: ${esc(l)}">×</button></span>`).join("")}</div>
  ${emptyState("building", t("No listings yet","ابھی کوئی لسٹنگ نہیں"),
    t("No institutes are published yet","ابھی کوئی ادارہ شائع نہیں ہوا"),
    t("Institute listings are planned to start with manual approval: the organisation and its owner are checked before a profile, tutor roster or course appears here.","اداروں کی لسٹنگ دستی منظوری سے شروع کرنے کا منصوبہ ہے: پروفائل، اساتذہ کی فہرست یا کورس آنے سے پہلے ادارے اور اس کے مالک کی جانچ ہوگی۔"),
    `<a class="btn btn-primary" href="/register">${t("Create institute account","ادارے کا اکاؤنٹ بنائیں")}</a>
     <button class="btn btn-ghost" type="button" data-reset-inst>${t("Clear filters","فلٹرز صاف کریں")}</button>`)}`;
}
function institutesPage() {
  return pageHead(t("Institutes","ادارے"), t("Schools, academies and institutes","اسکول، اکیڈمیاں اور ادارے"),
    t("Organisation profiles with courses, approved tutors and admissions — checked before publishing, not auto-listed.","اداروں کے پروفائلز، کورسز، منظور شدہ اساتذہ اور داخلوں کے ساتھ — اشاعت سے پہلے جانچ، خودکار لسٹنگ نہیں۔")) + `
  <div class="wrap layout">
    <aside class="filters" aria-label="${t("Filters","فلٹرز")}">
      <h3>${t("Filters","فلٹرز")} <button type="button" data-reset-inst>${t("Reset","ری سیٹ")}</button></h3>
      <div class="field"><label for="i-q">${t("Search by name","نام سے تلاش")}</label>
        <input id="i-q" value="${esc(IF.q)}" placeholder="${t("Institute name","ادارے کا نام")}" autocomplete="off"></div>
      <div class="field"><label for="i-type">${t("Type","قسم")}</label>
        <select id="i-type">${opts(ITYPES, IF.type, "Any type", "کوئی بھی قسم")}</select></div>
      <div class="field"><label for="i-subject">${t("Subject offered","پیش کردہ مضمون")}</label>
        <input id="i-subject" list="subject-list3" value="${esc(IF.subject)}" placeholder="${t("Any subject","کوئی بھی مضمون")}" autocomplete="off">
        <datalist id="subject-list3">${SUBJECTS.map((s) => `<option value="${s}">`).join("")}</datalist></div>
      <div class="field"><label for="i-language">${t("Lesson language","سبق کی زبان")}</label>
        <select id="i-language">${langOpts(IF.language)}</select></div>
    </aside>
    <section id="inst-results" aria-live="polite">${instituteResults()}</section>
  </div>`;
}

/* ---------- Post a requirement (wizard) ---------- */
let W = { step: 1, subject: "", level: "", language: "", forWhom: "myself", goal: "", schedule: "", timezone: "", budget: "", currency: "USD", notes: "" };
function postPage() {
  const s = W.step;
  const titles = [t("What do you want to learn?","آپ کیا سیکھنا چاہتے ہیں؟"), t("Your goal","آپ کا مقصد"),
    t("Schedule and budget","اوقات اور بجٹ"), t("Preview your requirement","اپنی ضرورت کی جھلک دیکھیں")];
  let body = "";
  if (s === 1) body = `<div class="form-grid">
      <div class="field"><label for="w-subject">${t("Subject *","مضمون *")}</label>
        <input id="w-subject" list="subject-list4" value="${esc(W.subject)}" placeholder="${t("e.g. Mathematics","مثلاً ریاضی")}" autocomplete="off">
        <datalist id="subject-list4">${SUBJECTS.map((x) => `<option value="${x}">`).join("")}</datalist></div>
      <div class="field"><label for="w-level">${t("Level *","درجہ *")}</label>
        <select id="w-level">${opts(LEVELS, W.level, "Choose a level", "درجہ منتخب کریں")}</select></div>
      <div class="field"><label for="w-language">${t("Lesson language","سبق کی زبان")}</label>
        <select id="w-language">${langOpts(W.language)}</select></div>
      <div class="field"><label for="w-for">${t("Who is learning?","کون سیکھ رہا ہے؟")}</label>
        <select id="w-for">${[["myself", t("Me","میں خود")], ["child", t("My child (I am the parent/guardian)","میرا بچہ (میں والد/سرپرست ہوں)")], ["group", t("A small group","ایک چھوٹا گروپ")]]
          .map(([v, l]) => `<option value="${v}" ${W.forWhom === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    </div><p class="error" id="w-error">${t("Please add a subject and a level first.","پہلے مضمون اور درجہ لکھیں۔")}</p>`;
  if (s === 2) body = `<div class="form-grid">
      <div class="field full"><label for="w-goal">${t("What should the lessons achieve?","اسباق سے کیا حاصل کرنا ہے؟")}</label>
        <textarea id="w-goal" placeholder="${t("e.g. Keep up with school maths, prepare for an exam in June, speak confidently…","مثلاً اسکول کی ریاضی ساتھ رکھنا، جون کے امتحان کی تیاری، اعتماد سے بولنا…")}">${esc(W.goal)}</textarea></div>
      <div class="field full"><label for="w-notes">${t("Anything a tutor should know? (optional)","استاد کو کیا معلوم ہونا چاہیے؟ (اختیاری)")}</label>
        <textarea id="w-notes" placeholder="${t("Learning style, current school or board, topics that feel hard… Please do not write phone numbers or addresses.","سیکھنے کا انداز، موجودہ اسکول یا بورڈ، مشکل موضوعات… براہ کرم فون نمبر یا پتا نہ لکھیں۔")}">${esc(W.notes)}</textarea></div>
    </div>`;
  if (s === 3) body = `<div class="form-grid">
      <div class="field"><label for="w-schedule">${t("Preferred times","پسندیدہ اوقات")}</label>
        <select id="w-schedule">${opts(AVAIL, W.schedule, "Any time", "کوئی بھی وقت")}</select></div>
      <div class="field"><label for="w-timezone">${t("Your time zone / city","آپ کا ٹائم زون / شہر")}</label>
        <input id="w-timezone" value="${esc(W.timezone)}" placeholder="${t("e.g. Lahore, London, Toronto","مثلاً لاہور، لندن، ٹورنٹو")}" autocomplete="off"></div>
      <div class="field"><label for="w-budget">${t("Budget per lesson (optional)","فی سبق بجٹ (اختیاری)")}</label>
        <div class="budget-row"><input id="w-budget" type="number" min="0" inputmode="numeric" value="${esc(W.budget)}" placeholder="—">
        <select id="w-currency" aria-label="${t("Currency","کرنسی")}">${CURRENCIES.map((c) => `<option ${W.currency === c ? "selected" : ""}>${c}</option>`).join("")}</select></div></div>
    </div>
    <p class="note" style="margin-top:20px">${t("Times will be stored in UTC and shown to each person in their own time zone, so a lesson never depends on mental arithmetic.","اوقات UTC میں محفوظ ہوں گے اور ہر شخص کو اس کے اپنے ٹائم زون میں نظر آئیں گے، تاکہ سبق ذہنی حساب پر منحصر نہ ہو۔")}</p>`;
  if (s === 4) {
    const dash = "—";
    const rows = [
      [t("Subject","مضمون"), W.subject || dash], [t("Level","درجہ"), W.level ? labelOf(LEVELS, W.level) : dash],
      [t("Lesson language","سبق کی زبان"), W.language || dash],
      [t("Who is learning","کون سیکھ رہا ہے"), { myself: t("Me","میں خود"), child: t("My child","میرا بچہ"), group: t("A small group","ایک چھوٹا گروپ") }[W.forWhom]],
      [t("Goal","مقصد"), W.goal || dash], [t("Notes","نوٹس"), W.notes || dash],
      [t("Preferred times","پسندیدہ اوقات"), W.schedule ? labelOf(AVAIL, W.schedule) : dash],
      [t("Time zone / city","ٹائم زون / شہر"), W.timezone || dash],
      [t("Budget","بجٹ"), W.budget ? `${W.currency} ${W.budget} ${t("per lesson","فی سبق")}` : dash]
    ];
    body = `<dl class="review-list">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    <p class="note amber"><b>${t("Nothing has been published.","کچھ بھی شائع نہیں ہوا۔")}</b> ${t("This is a preview of the design. Accounts and requirements are not open yet, so this requirement has not been sent anywhere, no tutor can see it, and nothing you typed left this page. When the service opens, a requirement is checked by an admin before matching tutors can send offers.","یہ ڈیزائن کی جھلک ہے۔ اکاؤنٹس اور ضرورتیں ابھی شروع نہیں ہوئیں، اس لیے یہ ضرورت کہیں نہیں بھیجی گئی، کوئی استاد اسے نہیں دیکھ سکتا، اور جو آپ نے لکھا وہ اس صفحے سے باہر نہیں گیا۔ جب سروس کھلے گی تو ضرورت کا پہلے ایڈمن جائزہ لے گا، پھر مناسب اساتذہ پیشکش بھیج سکیں گے۔")}</p>`;
  }
  return pageHead(t("Post a requirement","اپنی ضرورت لکھیں"), t("Post a requirement","اپنی ضرورت لکھیں"),
    t("Describe what you need in four short steps. This preview publishes nothing.","چار مختصر مراحل میں اپنی ضرورت بیان کریں۔ یہ جھلک کچھ شائع نہیں کرتی۔")) + `
  <div class="wrap wizard">
    <div class="progress" aria-hidden="true">${[1,2,3,4].map((i) => `<i class="${i <= s ? "on" : ""}"></i>`).join("")}</div>
    <p class="step-label">${t("Step","مرحلہ")} ${s} ${t("of","از")} 4 · ${titles[s - 1]}</p>
    <div class="form-card"><h2>${titles[s - 1]}</h2>
      <p class="sub">${s === 4 ? t("Check it the way a matching tutor would read it.","اسے ویسے دیکھیں جیسے مناسب استاد پڑھے گا۔") : t("Only the subject and level are required.","صرف مضمون اور درجہ ضروری ہیں۔")}</p>
      ${body}
      <div class="form-actions">
        ${s > 1 ? `<button class="btn btn-ghost" type="button" data-wiz="back">${t("Back","واپس")}</button>` : `<a class="btn btn-ghost" href="/tutors">${t("Browse tutors","اساتذہ دیکھیں")}</a>`}
        ${s < 4 ? `<button class="btn btn-primary" type="button" data-wiz="next">${t("Continue","آگے بڑھیں")} <span class="flip">${icon("arrow", 17)}</span></button>`
                : `<span style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-ghost" type="button" data-wiz="restart">${t("Start again","دوبارہ شروع کریں")}</button>
                   <a class="btn btn-primary" href="/register">${t("Accounts — coming later","اکاؤنٹس — بعد میں آئیں گے")}</a></span>`}
      </div>
    </div>
  </div>`;
}

/* ---------- Become a tutor / How it works ---------- */
function becomePage() {
  const steps = [
    ["user", t("Register and build your profile","رجسٹر کریں اور پروفائل بنائیں"), t("Subjects, levels, languages, your own rate, time zone, availability and an intro video if you want one.","مضامین، درجات، زبانیں، آپ کی اپنی فیس، ٹائم زون، اوقات اور چاہیں تو تعارفی ویڈیو۔")],
    ["shield", t("Identity and qualifications","شناخت اور قابلیت"), t("Documents are submitted privately and reviewed. The two checks are labelled separately on your profile.","دستاویزات نجی طور پر جمع ہوں گی اور جائزہ ہوگا۔ دونوں جانچیں پروفائل پر الگ ظاہر ہوں گی۔")],
    ["check", t("Profile approval","پروفائل کی منظوری"), t("Only approved profiles appear in search. If something is missing, you are told what and why.","صرف منظور شدہ پروفائلز تلاش میں آئیں گے۔ کچھ کمی ہو تو بتایا جائے گا کہ کیا اور کیوں۔")],
    ["inbox", t("Respond to real requirements","اصل ضرورتوں کا جواب دیں"), t("Learners describe subject, level, budget and schedule. You send offers only where you genuinely fit.","سیکھنے والے مضمون، درجہ، بجٹ اور اوقات بتائیں گے۔ آپ صرف وہاں پیشکش بھیجیں جہاں واقعی مناسب ہوں۔")],
    ["video", t("Teach online","آن لائن پڑھائیں"), t("Private lesson links, times in each person's time zone, and bookings that cannot overlap.","نجی سبق لنکس، ہر شخص کے ٹائم زون میں اوقات، اور ایسی بکنگز جو ٹکرا نہ سکیں۔")],
    ["wallet", t("Get paid through the platform","پلیٹ فارم کے ذریعے ادائیگی"), t("Payout rules, commission and the payment provider are not final yet — they will be published before anyone is asked to teach.","ادائیگی کے اصول، کمیشن اور ادائیگی نظام ابھی حتمی نہیں — کسی سے پڑھانے کو کہنے سے پہلے یہ شائع ہوں گے۔")]
  ];
  return pageHead(t("Become a tutor","استاد بنیں"), t("Teach on Leresta","Leresta پر پڑھائیں"),
    t("For independent tutors who want genuine requirements, clear rules and their own rate — without anyone promising them students.","ان آزاد اساتذہ کے لیے جو اصل ضرورتیں، واضح اصول اور اپنی فیس چاہتے ہیں — بغیر کسی کے طالب علموں کا وعدہ کیے۔")) + `
  <section class="section"><div class="wrap">
    <p class="note amber" style="margin-bottom:34px"><b>${t("Approval comes first.","منظوری پہلے آتی ہے۔")}</b> ${t("A tutor profile appears in search only after review. Payments and payouts are not set up yet, and you should never send identity documents through chat or email to anyone claiming to be Leresta.","استاد کا پروفائل تلاش میں صرف جائزے کے بعد آئے گا۔ ادائیگیاں ابھی ترتیب نہیں دی گئیں، اور Leresta کا دعویٰ کرنے والے کسی شخص کو چیٹ یا ای میل سے شناختی دستاویزات کبھی نہ بھیجیں۔")}</p>
    <div class="grid grid-3">${steps.map(([ic, h, p], i) => `
      <div class="card step-card"><span class="num ${i % 2 ? "teal" : ""}">${i + 1}</span>
      <span class="icon-box ${i % 2 ? "teal" : ""}" style="margin-top:4px">${icon(ic, 24)}</span><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
    <div class="split" style="margin-top:64px">
      <div><h2 style="font-size:1.7rem;margin-bottom:14px">${t("What we will not do","ہم کیا نہیں کریں گے")}</h2>
        <ul class="checklist">
          <li>${icon("check", 19)}<span>${t("No guaranteed students, leads or income.","طالب علم، لیڈ یا آمدنی کی کوئی ضمانت نہیں۔")}</span></li>
          <li>${icon("check", 19)}<span>${t("No mandatory triple charging — commission, subscription and points will not all be forced on you at once.","تینہری لازمی وصولی نہیں — کمیشن، سبسکرپشن اور پوائنٹس سب ایک ساتھ مسلط نہیں ہوں گے۔")}</span></li>
          <li>${icon("check", 19)}<span>${t("No public phone numbers or identity documents on profiles.","پروفائلز پر عوامی فون نمبر یا شناختی دستاویزات نہیں۔")}</span></li>
          <li>${icon("check", 19)}<span>${t("No invented reviews to make a new profile look busy.","نئے پروفائل کو مصروف دکھانے کے لیے فرضی رائے نہیں۔")}</span></li>
        </ul></div>
      <div><h2 style="font-size:1.7rem;margin-bottom:14px">${t("Before launch, honestly","آغاز سے پہلے، سچائی کے ساتھ")}</h2>
        <p class="lead">${t("Demand, the name, payment eligibility and policies still have to be validated, and the first tutors will be recruited and reviewed by hand. Timelines in the plan are indicative, not promises.","طلب، نام، ادائیگی کی اہلیت اور پالیسیوں کی تصدیق ابھی باقی ہے، اور پہلے اساتذہ دستی طور پر شامل اور جانچے جائیں گے۔ منصوبے کی مدت اندازہ ہے، وعدہ نہیں۔")}</p>
        <p style="margin-top:26px;display:flex;gap:12px;flex-wrap:wrap">
          <a class="btn btn-primary" href="/register">${t("Create a tutor account","استاد کا اکاؤنٹ بنائیں")}</a>
          <a class="btn btn-ghost" href="/tutor/overview">${t("Tutor dashboard","استاد ڈیش بورڈ")}</a></p></div>
    </div>
  </div></section>`;
}

let HOWTAB = "learner";
function howPage() {
  const journeys = {
    learner: [t("Learner","سیکھنے والا"), [
      [t("Search without an account","اکاؤنٹ کے بغیر تلاش"), t("Subject, level, language, price range and time zone. Only approved tutors are shown.","مضمون، درجہ، زبان، قیمت کی حد اور ٹائم زون۔ صرف منظور شدہ اساتذہ نظر آئیں گے۔")],
      [t("Or post a requirement","یا ضرورت لکھیں"), t("An admin checks the requirement, matching tutors send offers, you accept one.","ایڈمن ضرورت کا جائزہ لے گا، مناسب اساتذہ پیشکش بھیجیں گے، آپ ایک قبول کریں گے۔")],
      [t("Register when it matters","رجسٹریشن تب، جب ضرورت ہو"), t("An account is only needed to message or book — not to look around.","اکاؤنٹ صرف پیغام یا بکنگ کے لیے چاہیے — دیکھنے کے لیے نہیں۔")],
      [t("Book and learn online","بُک کریں اور آن لائن سیکھیں"), t("Private lesson link, your own time zone, clear booking states.","نجی سبق لنک، آپ کا اپنا ٹائم زون، بکنگ کی واضح حالتیں۔")],
      [t("Review after the lesson","سبق کے بعد رائے"), t("Reviews exist only where a lesson was completed.","رائے صرف وہاں ہوگی جہاں سبق مکمل ہوا ہو۔")]]],
    tutor: [t("Tutor","استاد"), [
      [t("Sign up and submit documents","سائن اپ اور دستاویزات"), t("Identity and qualifications, submitted privately.","شناخت اور قابلیت، نجی طور پر جمع۔")],
      [t("Profile approval","پروفائل کی منظوری"), t("A person reviews it; unapproved profiles never appear in search.","انسان جائزہ لے گا؛ غیر منظور شدہ پروفائلز تلاش میں کبھی نہیں آئیں گے۔")],
      [t("Set availability","اوقات مقرر کریں"), t("Your subjects, rate, languages and hours, in your time zone.","آپ کے مضامین، فیس، زبانیں اور اوقات، آپ کے ٹائم زون میں۔")],
      [t("Answer requirements","ضرورتوں کا جواب دیں"), t("Send offers where you fit; ignore the rest without penalty talk.","جہاں مناسب ہوں وہاں پیشکش بھیجیں؛ باقی کو چھوڑ دیں۔")],
      [t("Teach, complete, get paid","پڑھائیں، مکمل کریں، ادائیگی پائیں"), t("Payout and commission rules will be published before launch.","ادائیگی اور کمیشن کے اصول آغاز سے پہلے شائع ہوں گے۔")]]],
    institute: [t("Institute","ادارہ"), [
      [t("Verify the organisation","ادارے کی تصدیق"), t("The institute and its owner are checked first.","پہلے ادارے اور اس کے مالک کی جانچ ہوگی۔")],
      [t("Publish approved profiles","منظور شدہ پروفائلز شائع کریں"), t("Courses and a tutor roster, only with approved people on it.","کورسز اور اساتذہ کی فہرست، صرف منظور شدہ لوگوں کے ساتھ۔")],
      [t("Receive enquiries and referrals","استفسارات اور حوالے پائیں"), t("Admissions that come through Leresta are tracked in one dashboard.","Leresta کے ذریعے آنے والے داخلے ایک ڈیش بورڈ میں درج ہوں گے۔")],
      [t("Manage staff roles","عملے کے کردار سنبھالیں"), t("Each staff member sees only the work assigned to them.","عملے کا ہر فرد صرف اپنا مقررہ کام دیکھے گا۔")],
      [t("Track admissions and payments","داخلے اور ادائیگیاں دیکھیں"), t("Once payments are connected — they are not yet.","جب ادائیگیاں منسلک ہوں گی — ابھی نہیں ہیں۔")]]]
  };
  const [name, steps] = journeys[HOWTAB];
  return pageHead(t("How it works","یہ کیسے کام کرتا ہے"), t("How Leresta is planned to work","Leresta کے کام کا منصوبہ"),
    t("Three journeys, one rule: nothing public until a real profile has been reviewed.","تین راستے، ایک اصول: اصل پروفائل کے جائزے سے پہلے کچھ عوامی نہیں۔")) + `
  <section class="section"><div class="wrap">
    <div class="tabs" role="tablist" aria-label="${t("Journeys","راستے")}">
      ${Object.keys(journeys).map((k) => `<button type="button" role="tab" data-how="${k}" aria-selected="${HOWTAB === k}">${journeys[k][0]}</button>`).join("")}
    </div>
    <h2 style="font-size:1.6rem;margin-bottom:26px">${name}</h2>
    <div class="grid grid-3">${steps.map(([h, p], i) => `
      <div class="card step-card"><span class="num ${i % 2 ? "teal" : ""}">${i + 1}</span><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
    <p class="note" style="margin-top:34px"><b>${t("Booking states:","بکنگ کی حالتیں:")}</b> ${t("requested, accepted, scheduled, completed, cancelled, disputed, refunded. Double bookings are prevented, times are stored in UTC and displayed locally, and trial-lesson rules must be defined before any trial is offered.","درخواست، قبول، مقرر، مکمل، منسوخ، متنازع، واپس۔ دوہری بکنگ روکی جائے گی، اوقات UTC میں محفوظ اور مقامی وقت میں ظاہر ہوں گے، اور آزمائشی سبق کی پیشکش سے پہلے اس کے اصول طے ہونا ضروری ہیں۔")}</p>
    <p style="margin-top:28px;display:flex;gap:12px;flex-wrap:wrap">
      <a class="btn btn-primary" href="/post">${t("Post a requirement","اپنی ضرورت لکھیں")}</a>
      <a class="btn btn-ghost" href="/trust">${t("Trust & safety","اعتماد اور حفاظت")}</a></p>
  </div></section>`;
}

/* ---------- Help / Safety / Policies ---------- */
function helpPage() {
  return pageHead(t("Help","مدد"), t("Help centre","مدد مرکز"),
    t("What exists today, what does not, and where each answer lives.","آج کیا موجود ہے، کیا نہیں، اور ہر جواب کہاں ہے۔")) + `
  <section class="section"><div class="wrap">
    <div class="grid grid-3" style="margin-bottom:56px">
      ${[["search", t("Finding a tutor","استاد تلاش کرنا"), t("Filter approved profiles by subject, level, language, budget and checks.","منظور شدہ پروفائلز کو مضمون، درجے، زبان، بجٹ اور جانچوں سے چھانٹی کریں۔"), "tutors"],
         ["pen", t("Posting a requirement","ضرورت لکھنا"), t("Describe what you need and compare tutor offers.","اپنی ضرورت بیان کریں اور اساتذہ کی پیشکشوں کا موازنہ کریں۔"), "post"],
         ["shield", t("Trust & safety","اعتماد اور حفاظت"), t("Checks, children, reviews and disputes, in plain words.","جانچیں، بچے، رائے اور تنازعات، سادہ الفاظ میں۔"), "safety"],
         ["user", t("Teaching on Leresta","Leresta پر پڑھانا"), t("The planned tutor journey, with no income promises.","استاد کا منصوبہ بند راستہ، آمدنی کے وعدوں کے بغیر۔"), "become"],
         ["building", t("Institutes","ادارے"), t("Manual approval first, then profiles and admissions.","پہلے دستی منظوری، پھر پروفائلز اور داخلے۔"), "institutes"],
         ["doc", t("Policies","پالیسیاں"), t("Every policy is still a draft. See the list and its status.","ہر پالیسی ابھی مسودہ ہے۔ فہرست اور اس کی حالت دیکھیں۔"), "policies"]]
        .map(([ic, h, p, pg], i) => `<a class="card cat-card" href="#/${pg}"><span class="icon-box ${i % 2 ? "teal" : ""}">${icon(ic, 24)}</span><h3>${h}</h3><p>${p}</p>
          <span class="go">${t("Open","کھولیں")} <span class="flip">${icon("arrow", 16)}</span></span></a>`).join("")}
    </div>
    <div class="head"><span class="eyebrow">${t("Questions","سوالات")}</span><h2>${t("Common questions","عام سوالات")}</h2></div>
    ${faqHtml()}
    <p class="note" style="margin-top:34px"><b>${t("Support hours:","معاونت کے اوقات:")}</b> ${t("not published yet. There is no live chat, phone line or round-the-clock support today, so this page does not pretend otherwise. A real contact route will be published with the launch.","ابھی شائع نہیں۔ آج کوئی لائیو چیٹ، فون لائن یا چوبیس گھنٹے معاونت نہیں ہے، اس لیے یہ صفحہ اس کا دکھاوا نہیں کرتا۔ اصل رابطے کا راستہ آغاز کے ساتھ شائع ہوگا۔")}</p>
  </div></section>`;
}
function safetyPage() {
  const rows = [
    ["shield", t("Two checks, two labels","دو جانچیں، دو نام"), t("Identity check and qualification check will be shown separately, with what each one actually covered. There will be no single vague badge, and today no profile carries either.","شناخت کی جانچ اور قابلیت کی جانچ الگ دکھائی جائیں گی، اس وضاحت کے ساتھ کہ ہر ایک میں اصل میں کیا دیکھا گیا۔ کوئی ایک مبہم بیج نہیں ہوگا، اور آج کسی پروفائل پر دونوں میں سے کوئی نہیں۔")],
    ["heart", t("Children and guardians","بچے اور سرپرست"), t("Minor accounts are planned to be guardian-managed. Private contact sharing is restricted, reporting and blocking are built in, and safeguarding escalation must be documented and legally reviewed per country before launch.","نابالغوں کے اکاؤنٹس سرپرست کے زیرِ انتظام رکھنے کا منصوبہ ہے۔ نجی رابطے پر پابندی، رپورٹ اور بلاک شامل، اور آغاز سے پہلے ہر ملک کے مطابق حفاظتی طریقہ تحریری اور قانونی جائزے سے گزرنا ضروری ہے۔")],
    ["chat", t("Messages and moderation","پیغامات اور نگرانی"), t("Admin tools are planned to moderate listings and messages, with audit logs for sensitive actions. Lesson links stay private to the booking participants.","ایڈمن اوزاروں سے لسٹنگز اور پیغامات کی نگرانی کا منصوبہ ہے، حساس اقدامات کے ریکارڈ کے ساتھ۔ سبق کے لنکس بکنگ میں شامل لوگوں تک محدود رہیں گے۔")],
    ["doc", t("Documents and privacy","دستاویزات اور رازداری"), t("Verification documents and contact details are planned to sit behind server-side access control and signed links — never on public profiles. Card data will never be stored by Leresta.","تصدیقی دستاویزات اور رابطے کی تفصیلات سرور کی سطح کی رسائی پابندی اور محفوظ لنکس کے پیچھے رکھنے کا منصوبہ ہے — عوامی پروفائلز پر کبھی نہیں۔ کارڈ کا ڈیٹا Leresta کبھی محفوظ نہیں کرے گا۔")],
    ["scale", t("Refunds and disputes","رقم کی واپسی اور تنازعات"), t("Booking states include disputed and refunded, and referral rewards are planned to be reversible. The actual refund rules are a draft and need legal review before any payment is taken.","بکنگ کی حالتوں میں متنازع اور واپس شامل ہیں، اور حوالے کے انعامات واپس لیے جا سکنے کا منصوبہ ہے۔ اصل واپسی اصول مسودہ ہیں اور کوئی ادائیگی لینے سے پہلے قانونی جائزہ ضروری ہے۔")],
    ["flag", t("Honest ranking","ایماندارانہ ترتیب"), t("Relevance and quality first; sponsored placement labelled if it ever exists; no fabricated ratings and no guaranteed matches.","پہلے مطابقت اور معیار؛ اشتہاری جگہ ہو تو ظاہر؛ فرضی ریٹنگ نہیں اور ملاپ کی ضمانت نہیں۔")]
  ];
  return pageHead(t("Trust & safety","اعتماد اور حفاظت"), t("Trust & safety plan","اعتماد و حفاظت کا منصوبہ"),
    t("Planned protections, stated as plans — not as protections already running.","منصوبہ بند تحفظات، منصوبے کے طور پر بیان — پہلے سے چلتے ہوئے تحفظ کے طور پر نہیں۔")) + `
  <section class="section"><div class="wrap">
    <p class="note amber" style="margin-bottom:34px"><b>${t("Status:","حالت:")}</b> ${t("design stage. No accounts, checks, messages or payments run on this site today.","ڈیزائن کا مرحلہ۔ آج اس سائٹ پر کوئی اکاؤنٹ، جانچ، پیغام یا ادائیگی نہیں چل رہی۔")}</p>
    <div class="grid grid-2">${rows.map(([ic, h, p], i) => `
      <div class="card"><span class="icon-box ${i % 2 ? "teal" : ""}">${icon(ic, 24)}</span><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
    <p style="margin-top:32px;display:flex;gap:12px;flex-wrap:wrap">
      <a class="btn btn-primary" href="/policies">${t("Policy drafts and status","پالیسی مسودے اور حالت")}</a>
      <a class="btn btn-ghost" href="/help">${t("Help centre","مدد مرکز")}</a></p>
  </div></section>`;
}
function policiesPage() {
  const rows = [
    ["doc", t("Terms of use","استعمال کی شرائط"), t("Who may use Leresta, account rules, and what the platform is and is not responsible for.","Leresta کون استعمال کر سکتا ہے، اکاؤنٹ کے اصول، اور پلیٹ فارم کس چیز کا ذمہ دار ہے اور کس کا نہیں۔")],
    ["shield", t("Privacy policy","رازداری کی پالیسی"), t("What data is collected, why, who can see it, and how to delete an account.","کون سا ڈیٹا لیا جائے گا، کیوں، کون دیکھ سکے گا، اور اکاؤنٹ کیسے حذف ہوگا۔")],
    ["heart", t("Child safety & safeguarding","بچوں کی حفاظت"), t("Guardian accounts, contact restrictions, reporting, blocking and escalation.","سرپرست اکاؤنٹس، رابطے کی پابندیاں، رپورٹ، بلاک اور حفاظتی کارروائی۔")],
    ["calendar", t("Cancellation policy","منسوخی کی پالیسی"), t("Notice periods for learners and tutors, and what happens to the lesson fee.","سیکھنے والوں اور اساتذہ کے لیے اطلاع کی مدت، اور سبق کی فیس کا کیا ہوگا۔")],
    ["wallet", t("Refund policy","رقم واپسی کی پالیسی"), t("When a refund applies, who decides, and how disputes are handled.","واپسی کب لاگو ہوگی، فیصلہ کون کرے گا، اور تنازعات کیسے نمٹائے جائیں گے۔")],
    ["pen", t("Tutor agreement","استاد کا معاہدہ"), t("Independent tutor status, conduct, checks and profile approval.","آزاد استاد کی حیثیت، رویہ، جانچیں اور پروفائل کی منظوری۔")],
    ["card", t("Payments & payouts","ادائیگیاں اور رقوم کی ترسیل"), t("Commission, payout timing, currencies and the payment provider — none final yet.","کمیشن، ادائیگی کا وقت، کرنسیاں اور ادائیگی نظام — ابھی کچھ حتمی نہیں۔")],
    ["spark", t("Referrals & points","حوالے اور پوائنٹس"), t("Unique codes, reward after a paid lesson and refund window, anti-abuse caps. Future feature.","منفرد کوڈز، ادا شدہ سبق اور واپسی مدت کے بعد انعام، غلط استعمال کی روک۔ مستقبل کی سہولت۔")]
  ];
  return pageHead(t("Policies","پالیسیاں"), t("Policies — all drafts","پالیسیاں — سب مسودے"),
    t("Nothing on this page is approved, in force or legally reviewed yet.","اس صفحے پر کچھ بھی منظور شدہ، نافذ یا قانونی جائزے سے گزرا ہوا نہیں ہے۔")) + `
  <section class="section"><div class="wrap">
    <p class="note amber" style="margin-bottom:30px"><b>${t("Draft status.","مسودے کی حالت۔")}</b> ${t("These are the policies the plan requires before a paid launch. Each needs jurisdiction-specific legal and tax review first, so no policy text is published here as if it were final.","یہ وہ پالیسیاں ہیں جو ادا شدہ آغاز سے پہلے منصوبے میں ضروری ہیں۔ ہر ایک کو پہلے متعلقہ ملک کے قانون اور ٹیکس کے مطابق جائزہ چاہیے، اس لیے کوئی پالیسی متن یہاں حتمی سمجھ کر شائع نہیں کیا گیا۔")}</p>
    <div class="list-card">${rows.map(([ic, h, p], i) => `
      <div class="policy-row"><span class="icon-box ${i % 2 ? "teal" : ""}">${icon(ic, 23)}</span>
        <div><h3>${h}</h3><p>${p}</p></div>
        <span class="draft">${t("Draft — not approved","مسودہ — منظور نہیں")}</span></div>`).join("")}</div>
  </div></section>`;
}

/* ---------- Login / Register ---------- */
let ROLE = "learn";
function authPage(mode) {
  const roles = [
    ["learn", "book", t("I want to learn","میں سیکھنا چاہتا ہوں"), t("Search tutors, post requirements, book lessons.","اساتذہ تلاش کریں، ضرورتیں لکھیں، اسباق بُک کریں۔")],
    ["teach", "user", t("I want to teach","میں پڑھانا چاہتا ہوں"), t("Profile, documents, availability and offers.","پروفائل، دستاویزات، اوقات اور پیشکشیں۔")],
    ["guardian", "heart", t("Parent / guardian","والدین / سرپرست"), t("Manage a child's lessons and progress.","بچے کے اسباق اور پیش رفت سنبھالیں۔")],
    ["institute", "building", t("Institute","ادارہ"), t("Organisation profile, roster and admissions. Manual approval first.","ادارے کا پروفائل، فہرست اور داخلے۔ پہلے دستی منظوری۔")]
  ];
  const isLogin = mode === "login";
  return pageHead(isLogin ? t("Log in","لاگ اِن") : t("Get started","شروع کریں"),
    isLogin ? t("Log in","لاگ اِن") : t("How will you use Leresta?","آپ Leresta کیسے استعمال کریں گے؟"),
    t("Accounts are not open yet. This is the planned first step, shown honestly.","اکاؤنٹس ابھی کھلے نہیں ہیں۔ یہ منصوبہ بند پہلا مرحلہ ہے، سچائی کے ساتھ دکھایا گیا۔")) + `
  <section class="section"><div class="wrap">
    <div class="role-grid" role="group" aria-label="${t("Choose a role","کردار منتخب کریں")}">
      ${roles.map(([v, ic, h, p]) => `<button type="button" class="role-card" data-role="${v}" aria-pressed="${ROLE === v}">
        <span class="icon-box">${icon(ic, 24)}</span><h3>${h}</h3><p>${p}</p></button>`).join("")}
    </div>
    <div class="form-card" style="max-width:560px;margin:36px auto 0">
      <h2>${isLogin ? t("No account can log in yet","ابھی کوئی اکاؤنٹ لاگ اِن نہیں کر سکتا") : t("Registration is not open yet","رجسٹریشن ابھی کھلی نہیں ہے")}</h2>
      <p class="sub">${t("There is no sign-up form here on purpose: collecting names, emails or documents before the checks, policies and payment rules exist would be the wrong order. When registration opens, contact verification comes first and identity documents are submitted only inside the secure account.","یہاں جان بوجھ کر سائن اپ فارم نہیں ہے: جانچوں، پالیسیوں اور ادائیگی اصولوں سے پہلے نام، ای میل یا دستاویزات لینا غلط ترتیب ہوگی۔ رجسٹریشن کھلنے پر پہلے رابطے کی تصدیق ہوگی اور شناختی دستاویزات صرف محفوظ اکاؤنٹ کے اندر جمع ہوں گی۔")}</p>
      <p class="note amber"><b>${t("Stay safe:","محفوظ رہیں:")}</b> ${t("never send identity documents, passwords or payment to anyone claiming to register you for Leresta through chat, email or social media.","چیٹ، ای میل یا سوشل میڈیا پر Leresta رجسٹریشن کا دعویٰ کرنے والے کسی شخص کو شناختی دستاویزات، پاس ورڈ یا ادائیگی کبھی نہ بھیجیں۔")}</p>
      <div class="form-actions">
        <a class="btn btn-ghost" href="/${isLogin ? "register" : "login"}">${isLogin ? t("See registration","رجسٹریشن دیکھیں") : t("See log in","لاگ اِن دیکھیں")}</a>
        <a class="btn btn-primary" href="/how-it-works">${t("How it will work","یہ کیسے کام کرے گا")}</a>
      </div>
    </div>
  </div></section>`;
}

/* ---------- Dashboard previews ---------- */
function dashboard(kind) {
  const D = {
    student: {
      title: t("Student dashboard","طالب علم ڈیش بورڈ"), who: t("Learner account","سیکھنے والے کا اکاؤنٹ"),
      nav: [["home", t("Overview","جائزہ")], ["calendar", t("My lessons","میرے اسباق")], ["inbox", t("Requirements & offers","ضرورتیں اور پیشکشیں")], ["chat", t("Messages","پیغامات")], ["card", t("Payments","ادائیگیاں")], ["settings", t("Settings","ترتیبات")]],
      stats: [[t("Upcoming lessons","آنے والے اسباق")], [t("Open requirements","کھلی ضرورتیں")], [t("Offers received","موصول پیشکشیں")], [t("Completed lessons","مکمل اسباق")]],
      cards: [["calendar", t("No lessons booked","کوئی سبق بُک نہیں"), t("Booked lessons will appear here in your own time zone, with a private lesson link for each booking.","بُک شدہ اسباق آپ کے اپنے ٹائم زون میں یہاں آئیں گے، ہر بکنگ کے نجی لنک کے ساتھ۔")],
              ["inbox", t("No requirements or offers","کوئی ضرورت یا پیشکش نہیں"), t("When requirements open, yours and the tutor offers answering them will be compared here.","جب ضرورتیں شروع ہوں گی تو آپ کی ضرورتیں اور ان کے جواب میں اساتذہ کی پیشکشیں یہاں موازنہ ہوں گی۔")],
              ["chat", t("No messages","کوئی پیغام نہیں"), t("Messages stay inside the platform; private contact sharing is restricted, especially for minors.","پیغامات پلیٹ فارم کے اندر رہیں گے؛ نجی رابطے پر پابندی ہوگی، خاص طور پر نابالغوں کے لیے۔")]]
    },
    tutor: {
      title: t("Tutor dashboard","استاد ڈیش بورڈ"), who: t("Tutor account","استاد کا اکاؤنٹ"),
      nav: [["home", t("Overview","جائزہ")], ["user", t("My profile","میرا پروفائل")], ["shield", t("Documents & checks","دستاویزات اور جانچیں")], ["inbox", t("Requirements","ضرورتیں")], ["calendar", t("Bookings","بکنگز")], ["wallet", t("Earnings & payouts","آمدنی اور ادائیگیاں")]],
      stats: [[t("Profile status","پروفائل کی حالت")], [t("Matching requirements","میل کھاتی ضرورتیں")], [t("Upcoming lessons","آنے والے اسباق")], [t("Completed lessons","مکمل اسباق")]],
      cards: [["shield", t("No documents submitted","کوئی دستاویز جمع نہیں"), t("Identity and qualification documents will be submitted privately inside the account and reviewed separately. Nothing is collected in this preview.","شناخت اور قابلیت کی دستاویزات اکاؤنٹ کے اندر نجی طور پر جمع ہوں گی اور الگ جائزہ ہوگا۔ اس جھلک میں کچھ نہیں لیا جاتا۔")],
              ["calendar", t("Availability not set","اوقات مقرر نہیں"), t("Subjects, languages, rate, time zone and hours are set by the tutor. Unapproved profiles never appear in search.","مضامین، زبانیں، فیس، ٹائم زون اور اوقات استاد خود مقرر کرے گا۔ غیر منظور شدہ پروفائلز تلاش میں کبھی نہیں آئیں گے۔")],
              ["wallet", t("No earnings or payouts","کوئی آمدنی یا ادائیگی نہیں"), t("Commission, payout timing and the payment provider are not final. They will be published before anyone teaches.","کمیشن، ادائیگی کا وقت اور نظام حتمی نہیں۔ کسی کے پڑھانے سے پہلے یہ شائع ہوں گے۔")]]
    },
    admin: {
      title: t("Admin dashboard","ایڈمن ڈیش بورڈ"), who: t("Internal only — never a public role","صرف اندرونی — عوامی کردار کبھی نہیں"),
      nav: [["home", t("Overview","جائزہ")], ["shield", t("Profile approvals","پروفائل منظوریاں")], ["flag", t("Moderation & reports","نگرانی اور رپورٹس")], ["calendar", t("Bookings & disputes","بکنگز اور تنازعات")], ["wallet", t("Refunds & commissions","واپسیاں اور کمیشن")], ["list", t("Audit logs","ریکارڈ لاگز")]],
      stats: [[t("Profiles waiting","منتظر پروفائلز")], [t("Open reports","کھلی رپورٹس")], [t("Disputes","تنازعات")], [t("Refunds to review","جائزے کے لیے واپسیاں")]],
      cards: [["shield", t("Approval queue is empty","منظوری کی قطار خالی ہے"), t("Tutor and institute profiles will wait here for a person to review identity and qualifications separately.","اساتذہ اور اداروں کے پروفائلز یہاں انسان کے جائزے کے منتظر ہوں گے، شناخت اور قابلیت الگ الگ۔")],
              ["flag", t("No reports or disputes","کوئی رپورٹ یا تنازع نہیں"), t("Moderation, safeguarding escalation and dispute handling are planned tools, not running systems.","نگرانی، حفاظتی کارروائی اور تنازعات کے اوزار منصوبے میں ہیں، چلتے ہوئے نظام نہیں۔")],
              ["list", t("No audit entries","کوئی ریکارڈ نہیں"), t("Sensitive admin actions are planned to be logged, with admin multi-factor authentication and least-privilege access.","حساس ایڈمن اقدامات درج کرنے کا منصوبہ ہے، ایڈمن کی دوہری تصدیق اور کم سے کم رسائی کے ساتھ۔")]]
    }
  }[kind];
  return pageHead(t("Dashboard preview","ڈیش بورڈ کی جھلک"), D.title,
    t("A design preview with honest empty states — no account, no data, nothing live.","سچی خالی حالتوں کے ساتھ ڈیزائن کی جھلک — کوئی اکاؤنٹ نہیں، کوئی ڈیٹا نہیں، کچھ لائیو نہیں۔")) + `
  <div class="wrap dash">
    <aside class="side"><div class="who"><b>${D.title}</b><small>${D.who}</small></div>
      <nav aria-label="${D.title}">${D.nav.map(([ic, l], i) => `<span class="${i === 0 ? "on" : ""}">${icon(ic, 18)} ${l}</span>`).join("")}</nav></aside>
    <section>
      <div class="preview-bar">${icon("info", 19)}<p><b>${t("Preview only.","صرف جھلک۔")}</b> ${t("You are not logged in and no real data exists behind this page. Numbers are shown as “—” instead of invented totals.","آپ لاگ اِن نہیں ہیں اور اس صفحے کے پیچھے کوئی اصل ڈیٹا نہیں۔ فرضی اعداد کے بجائے ”—“ دکھایا گیا ہے۔")}</p></div>
      <div class="stat-grid">${D.stats.map(([l]) => `<div class="stat"><small>${l}</small><b>—</b><p>${t("Nothing yet","ابھی کچھ نہیں")}</p></div>`).join("")}</div>
      ${D.cards.map(([ic, h, p]) => `<div class="list-card"><span class="icon-box">${icon(ic, 23)}</span><h3>${h}</h3><p style="margin:0">${p}</p></div>`).join("")}
      <p style="display:flex;gap:10px;flex-wrap:wrap">
        ${["student","tutor","admin"].filter((k) => k !== kind).map((k) => `<a class="btn btn-ghost btn-sm" href="/dashboard-${k}">${{ student: t("Student preview","طالب علم کی جھلک"), tutor: t("Tutor preview","استاد کی جھلک"), admin: t("Admin","ایڈمن") }[k]}</a>`).join("")}
      </p>
    </section>
  </div>`;
}

function rankingPage() {
  const rows = [
    [t("1. Match to your search","۱۔ آپ کی تلاش سے مطابقت"), t("Subject, level, lesson language, mode (online), country/city, budget and availability decide who is relevant to you first.","مضمون، درجہ، سبق کی زبان، طریقہ (آن لائن)، ملک/شہر، بجٹ اور اوقات پہلے طے کرتے ہیں کہ کون آپ کے لیے موزوں ہے۔")],
    [t("2. Verified checks","۲۔ تصدیق شدہ جانچیں"), t("A blue Verified badge means identity AND qualification were both checked by admin. Each check is labelled separately — we never claim a check that was not done.","نیلا Verified بیج مطلب شناخت اور قابلیت دونوں ایڈمن نے جانچیں۔ ہر جانچ الگ ظاہر ہوتی ہے — جو جانچ نہ ہوئی ہو اس کا دعویٰ کبھی نہیں۔")],
    [t("3. Profile strength","۳۔ پروفائل کی مضبوطی"), t("Complete profiles rank better: photo, clear headline and bio, subjects, languages, rate, experience and availability. Tutors see their own checklist and percentage in their dashboard.","مکمل پروفائل بہتر درجے پر آتا ہے: تصویر، واضح سرخی اور تعارف، مضامین، زبانیں، فیس، تجربہ اور اوقات۔ استاد اپنا چیک لسٹ اور فیصد ڈیش بورڈ میں دیکھ سکتا ہے۔")],
    [t("4. Real reviews","۴۔ اصل آراء"), t("Ratings come only from completed lessons on Leresta. New tutors show “No reviews yet” honestly.","ریٹنگ صرف Leresta پر مکمل اسباق سے آتی ہے۔ نئے استاد کے پاس سچائی سے ”ابھی کوئی رائے نہیں“ لکھا آتا ہے۔")],
    [t("5. Featured (sponsored) — always labelled","۵۔ Featured (اشتہاری) — ہمیشہ ظاہر"), t("A tutor can spend credits to be Featured for a few days. Featured listings are labelled “Featured / Promoted” and still must be approved and relevant. Paying never buys the Verified badge, reviews, or a guaranteed top place for every search — there is no pure pay-to-rank.","استاد کریڈٹ خرچ کر کے چند دن Featured ہو سکتا ہے۔ Featured لسٹنگ پر ”Featured / پروموٹڈ“ واضح لکھا ہوتا ہے اور منظور شدہ و موزوں ہونا پھر بھی ضروری ہے۔ پیسے سے Verified بیج، آراء یا ہر تلاش میں پہلی جگہ کی ضمانت کبھی نہیں ملتی — خالص پیسے سے درجہ نہیں بنتا۔")]
  ];
  return pageHead(t("How ranking works","ترتیب کیسے بنتی ہے"), t("How ranking works","ترتیب کیسے بنتی ہے"),
    t("Plain rules, published before launch. The same order applies to everyone.","سادہ اصول، آغاز سے پہلے شائع شدہ۔ یہی ترتیب سب پر لاگو ہوتی ہے۔")) + `
  <section class="section"><div class="wrap">
    <div class="grid grid-2">${rows.map(([h, p]) => `<div class="card"><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
    <p class="note" style="margin-top:22px">${t("Unapproved, suspended or incomplete profiles never appear in search. Contact numbers stay private — you message inside Leresta.","غیر منظور شدہ، معطل یا نامکمل پروفائل تلاش میں کبھی نہیں آتے۔ رابطہ نمبر نجی رہتے ہیں — پیغام Leresta کے اندر ہوتا ہے۔")}</p>
    <p style="margin-top:18px"><a class="btn btn-primary" href="/tutors">${t("Find tutors","استاد تلاش کریں")}</a>
    <a class="btn btn-ghost" href="/become">${t("Become a tutor","استاد بنیں")}</a></p>
  </div></section>`;
}

/* ---------- render & events ---------- */
function notFoundPage() {
  return pageHead(t("Page not found","صفحہ نہیں ملا"), t("404 — page not found","404 — صفحہ نہیں ملا"),
    t("This page does not exist or has moved. Nothing is broken in your account.",
      "یہ صفحہ موجود نہیں یا منتقل ہو گیا ہے۔ آپ کے اکاؤنٹ میں کوئی خرابی نہیں۔")) + `
  <section class="section"><div class="wrap">
    ${emptyState("search", "404", t("We could not find that page","وہ صفحہ نہیں ملا"),
      t("Check the address, or start again from a page below.","پتہ جانچیں، یا نیچے کسی صفحے سے دوبارہ شروع کریں۔"),
      `<a class="btn btn-primary" href="/">${t("Home","ہوم")}</a>
       <a class="btn btn-outline" href="/tutors">${t("Find tutors","استاد تلاش کریں")}</a>
       <a class="btn btn-ghost" href="/help">${t("Help centre","مدد مرکز")}</a>`)}
  </div></section>`;
}
const PAGES = {
  "not-found": notFoundPage,
  home: homePage, tutors: tutorsPage, institutes: institutesPage, post: postPage,
  become: becomePage, how: howPage, ranking: rankingPage, help: helpPage, safety: safetyPage, policies: policiesPage,
  login: () => authPage("login"), register: () => authPage("register"),
  "dashboard-student": () => dashboard("student"), "dashboard-tutor": () => dashboard("tutor"),
  "dashboard-admin": () => dashboard("admin")
};
let current = "home";
let appliedHash = "";
function render(scroll = true) {
  syncUrlFromHash();
  const { page, q, segments } = route();
  current = PAGES[page] ? page : "not-found";
  if (current !== "tutors") appliedHash = "";
  if (current === "tutors" && [...q.keys()].length && location.pathname + location.search !== appliedHash) {
    appliedHash = location.pathname + location.search;
    TF = { ...TF, subject: "", subjects: q.get("subject") ? [q.get("subject")] : TF.subjects, level: q.get("level") || "", language: "", languages: q.get("language") ? [q.get("language")] : TF.languages };
  }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  document.getElementById("site-header").innerHTML = header(current);
  document.getElementById("bottom-nav-root").innerHTML = bottomNav(current);
  const drawerRoot = document.getElementById("drawer-root");
  if (drawerRoot) drawerRoot.innerHTML = drawer(current);
  document.body?.classList.remove("drawer-open");
  document.getElementById("main").innerHTML = PAGES[current]();
  document.getElementById("site-footer").innerHTML = footer();
  applySeo(current, segments.join("/"));
  if (current === "not-found") {
    document.title = "404 — Page not found | Leresta";
    const rm = document.querySelector('meta[name="robots"]');
    if (rm) rm.setAttribute("content", "noindex,nofollow");
  }
  bind();
  if (window.TuvioFunctional) window.TuvioFunctional.afterRender(current);
  if (scroll) window.scrollTo(0, 0);
}
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function refreshTutors() { const el = $("#tutor-results"); if (el) { el.innerHTML = tutorResults(); bindTutorResults(); } }
function bindTutorResults() {
  $$("[data-clear]").forEach((b) => b.onclick = () => {
    const k = b.dataset.clear;
    if (k.startsWith("check:")) TF.checks = TF.checks.filter((c) => c !== k.slice(6));
    else if (/^(subjects|languages|countries):/.test(k)) { const [key, ...rest] = k.split(":"); TF[key] = TF[key].filter((x) => x !== rest.join(":")); }
    else TF[k] = "";
    render(false);
  });
  $$("[data-reset-tutors]").forEach((b) => b.onclick = () => { TF = { subject: "", subjects: [], level: "", language: "", languages: [], countries: [], budget: "", currency: "USD", availability: "", checks: [] }; history.replaceState(null, "", "/tutors"); render(false); });
}
function refreshInst() { const el = $("#inst-results"); if (el) { el.innerHTML = instituteResults(); bindInstResults(); } }
function bindInstResults() {
  $$("[data-clear-inst]").forEach((b) => b.onclick = () => { IF[b.dataset.clearInst] = ""; render(false); });
  $$("[data-reset-inst]").forEach((b) => b.onclick = () => { IF = { q: "", type: "", language: "", subject: "" }; render(false); });
}
function readWizard() {
  const map = { subject: "#w-subject", level: "#w-level", language: "#w-language", forWhom: "#w-for",
    goal: "#w-goal", notes: "#w-notes", schedule: "#w-schedule", timezone: "#w-timezone", budget: "#w-budget", currency: "#w-currency" };
  Object.entries(map).forEach(([k, s]) => { const el = $(s); if (el) W[k] = el.value.trim ? el.value.trim() : el.value; });
}
function bind() {
  $$("[data-ui-lang]").forEach((sel) => sel.onchange = () => {
    localStorage.setItem("leresta-ui-lang", sel.value);
    if (sel.value === "en" || sel.value === "ur") localStorage.setItem("tuvio-lang", sel.value);
    location.reload();
  });
  $$("[data-hero-mode]").forEach((b) => b.onclick = () => {
    if (b.disabled) return;
    $$("[data-hero-mode]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
  });
  const menu = $("#menu-btn");
  if (menu) menu.onclick = () => {
    const d = $("#drawer"), o = $("#drawer-overlay");
    const open = d.classList.toggle("open");
    d.setAttribute("aria-hidden", String(!open));
    if (o) o.hidden = !open;
    menu.setAttribute("aria-expanded", String(open));
    document.body?.classList.toggle("drawer-open", open);
    if (open) $("#drawer-close")?.focus();
  };
  const drawerClose = $("#drawer-close");
  if (drawerClose) drawerClose.onclick = closeDrawer;
  const overlay = $("#drawer-overlay");
  if (overlay) overlay.onclick = closeDrawer;
  $$("#drawer a").forEach((a) => a.addEventListener("click", closeDrawer));
  document.onkeydown = (e) => { if (e.key === "Escape") closeDrawer(); };
  const search = $("#hero-search");
  if (search) search.onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(search); const p = new URLSearchParams();
    if (f.get("subject")) p.set("subject", f.get("subject"));
    p.set("mode", search.querySelector("[data-hero-mode].on")?.dataset.heroMode || "online");
    TF = { subject: "", subjects: f.get("subject") ? [f.get("subject")] : [], level: "", language: "", languages: [], countries: [], budget: "", currency: "USD", availability: "", checks: [] };
    go("#/tutors" + (p.toString() ? "?" + p : ""));
    if (current === "tutors") render();
  };
  $$("[data-faq]").forEach((b) => b.onclick = () => {
    const item = b.closest(".faq-item"); const open = item.classList.toggle("open");
    b.setAttribute("aria-expanded", String(open));
  });
  $$("[data-how]").forEach((b) => b.onclick = () => { HOWTAB = b.dataset.how; render(false); });
  $$("[data-role]").forEach((b) => b.onclick = () => { ROLE = b.dataset.role; render(false); });

  if (current === "tutors") {
    const on = (s, k, ev = "input") => { const el = $(s); if (el) el.addEventListener(ev, () => { TF[k] = el.value; refreshTutors(); }); };
    on("#f-level", "level", "change");
    $$("[data-filter-multi]").forEach((box) => {
      const key = box.dataset.filterMulti, search = $("[data-filter-search]", box), count = $("[data-filter-count]", box);
      search?.addEventListener("input", () => { const q = search.value.trim().toLowerCase();
        $$("[data-filter-row]", box).forEach((r) => { r.style.display = !q || r.dataset.text.includes(q) ? "" : "none"; }); });
      $$("[data-filter-check]", box).forEach((c) => c.onchange = () => {
        TF[key] = c.checked ? [...new Set([...TF[key], c.value])] : TF[key].filter((x) => x !== c.value);
        if (count) count.textContent = `${TF[key].length} ${t("selected","منتخب")}`;
        refreshTutors();
      });
    });
    on("#f-budget", "budget"); on("#f-currency", "currency", "change"); on("#f-availability", "availability", "change");
    $$("[data-check]").forEach((c) => c.onchange = () => {
      TF.checks = c.checked ? [...new Set([...TF.checks, c.dataset.check])] : TF.checks.filter((x) => x !== c.dataset.check);
      refreshTutors();
    });
    bindTutorResults();
  }
  if (current === "institutes") {
    const on = (s, k, ev = "input") => { const el = $(s); if (el) el.addEventListener(ev, () => { IF[k] = el.value; refreshInst(); }); };
    on("#i-q", "q"); on("#i-type", "type", "change"); on("#i-subject", "subject"); on("#i-language", "language", "change");
    bindInstResults();
  }
  $$("[data-wiz]").forEach((b) => b.onclick = () => {
    readWizard();
    if (b.dataset.wiz === "next") {
      if (W.step === 1 && (!W.subject || !W.level)) { $("#w-error").classList.add("show"); return; }
      W.step = Math.min(4, W.step + 1);
    } else if (b.dataset.wiz === "back") W.step = Math.max(1, W.step - 1);
    else W = { step: 1, subject: "", level: "", language: "", forWhom: "myself", goal: "", schedule: "", timezone: "", budget: "", currency: "USD", notes: "" };
    render();
  });
}
window.addEventListener("hashchange", () => { syncUrlFromHash(); render(); });
/* functional.js replaces the marketplace preview routes, then performs the
   first render. Do not render here: that would briefly expose preview pages. */

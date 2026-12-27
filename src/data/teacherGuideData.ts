export type TeachingFundamental = {
  id: string;
  titleFa: string;
  termEn: string;
  summaryFa: string;
  stepsFa: string[];
  avoidFa: string;
  studioLink?: "lessons" | "skills" | "day1";
};

export type ToolkitCategory =
  | "warmup"
  | "grammar"
  | "vocab"
  | "speaking"
  | "correction"
  | "revision"
  | "homework"
  | "closing"
  | "check";

export type ToolkitActivity = {
  id: string;
  category: ToolkitCategory;
  categoryLabelFa: string;
  titleFa: string;
  duration: string;
  descriptionFa: string;
  stepsFa: string[];
  exampleEn: string;
};

export type ReferenceItem = {
  id: string;
  name: string;
  url: string;
  descFa: string;
  learnedFa: string;
  appliedTo: string;
};

export const TEACHING_FUNDAMENTALS: TeachingFundamental[] = [
  {
    id: "structure",
    titleFa: "ساختار یک جلسه‌ی کامل و منظم",
    termEn: "PPP Lesson Structure",
    summaryFa:
      "هر جلسه را در چهار گام کوتاه و قابل پیش‌بینی پیش ببرید تا ذهن زبان‌آموز بزرگسال خسته نشود: گرم‌کردن، معرفی در بافت، تمرین کنترل‌شده و تولید آزاد.",
    stepsFa: [
      "۳ تا ۵ دقیقه مرور گرم با ۲ یا ۳ سوال واقعی از جلسه‌ی قبل.",
      "اسلاید Concept و Pattern را کوتاه و شفاف ارائه دهید (حداکثر ۱۰ دقیقه).",
      "با اسلاید Examples و Practice V2 تمرین کنترل‌شده انجام دهید.",
      "با یک سوال شخصی و واقعی در اسلاید Try it، زبان‌آموز را به حرف زدن بیاورید.",
    ],
    avoidFa: "تدریس بیش از ۱۵ دقیقه توضیح گرامری پشت‌سرهم بدون مکث و مشارکت.",
    studioLink: "lessons",
  },
  {
    id: "introduce-grammar",
    titleFa: "معرفی یک مفهوم گرامری جدید",
    termEn: "Context First",
    summaryFa:
      "همیشه اول موقعیت و نیاز واقعی را بسازید، بعد اسم گرامر را بیاورید. بزرگسالان وقتی بفهمند یک ساختار «به چه درد می‌خورد»، آن را خیلی سریع‌تر می‌پذیرند.",
    stepsFa: [
      "با یک جمله‌ی واقعی از زندگی روزمره‌ی زبان‌آموز شروع کنید (شغل، قهوه، دیروز).",
      "دو مثال از اسلاید Examples را بلند بخوانید و معنای آن را بپرسید.",
      "تازه بعد سراغ فرمول اسلاید Pattern بروید تا ساختار در ذهنش جا بیفتد.",
    ],
    avoidFa: "شروع درس با حفظ‌کردن اصطلاحات خشک مثل «مضارع کامل استمراری».",
    studioLink: "lessons",
  },
  {
    id: "beginner",
    titleFa: "توضیح گرامر برای زبان‌آموز صفر",
    termEn: "Adult Beginner Scaffolding",
    summaryFa:
      "زبان‌آموز بزرگسال منطق و تجربه‌ی زبانی خوبی دارد؛ فقط واژگانش هنوز کم است. ساده توضیح دهید، اما محترمانه و بالغانه.",
    stepsFa: [
      "توضیح را کوتاه و مقایسه با فارسی نگه دارید (مثل حذف ضمیر فاعلی در فارسی).",
      "هر بار فقط یک تغییر کوچک نشان دهید: مثبت ← منفی ← سوالی.",
      "روی کاغذ یا تخته، اجزای جمله را با رنگ یا فاصله جدا کنید.",
    ],
    avoidFa: "گفتن چند قانون استثنایی در همان پنج دقیقه‌ی اول درس.",
    studioLink: "day1",
  },
  {
    id: "vocab-context",
    titleFa: "آموزش واژگان در بافت واقعی",
    termEn: "Vocabulary in Context",
    summaryFa:
      "لیست کلمات تنها زود فراموش می‌شود. هر کلمه‌ی جدید را همراه با جمله‌ی مثال، تلفظ (IPA) و یک موقعیت واقعی آموزش دهید.",
    stepsFa: [
      "در هر جلسه فقط ۶ تا ۸ کلمه از یک دسته‌ی موضوعی (مثل Jobs یا Food) انتخاب کنید.",
      "اول جمله‌ی مثال کارت را بخوانید، بعد معنی فارسی را تأیید کنید.",
      "از زبان‌آموز بخواهید با همان کلمه یک جمله‌ی واقعی درباره‌ی خودش بسازد.",
    ],
    avoidFa: "خواندن پشت‌سرهم ۲۰ لغت بی‌ربط بدون جمله و تلفظ.",
    studioLink: "skills",
  },
  {
    id: "guided-discovery",
    titleFa: "استفاده از مثال‌ها و کشف هدایت‌شده",
    termEn: "Guided Discovery",
    summaryFa:
      "به جای اینکه خودتان همه‌ی قواعد را بگویید، ۲ یا ۳ مثال کنار هم بگذارید و از زبان‌آموز بپرسید: «اینجا چه چیزی عوض شد؟»",
    stepsFa: [
      "مثال‌های I work و He works را کنار هم نشان دهید.",
      "مکث کنید تا زبان‌آموز خودش پسوند s- را کشف کند.",
      "کشف او را با تشویق کوتاه و جدول اسلاید Pattern تثبیت کنید.",
    ],
    avoidFa: "عجله کردن و سریع لو دادن جواب قبل از فرصت فکرکردن زبان‌آموز.",
    studioLink: "lessons",
  },
  {
    id: "ccq",
    titleFa: "پرسیدن سوال‌های سنجش درک",
    termEn: "Concept Checking Questions (CCQs)",
    summaryFa:
      "سوال «متوجه شدی؟» تقریباً همیشه جواب «بله» می‌گیرد — حتی وقتی زبان‌آموز گیج است! با سوال‌های کوتاه و ساده، درک واقعی را بسنجید.",
    stepsFa: [
      "سوال را ساده‌تر از خود گرامر هدف بسازید.",
      "از پاسخ‌های یک‌کلمه‌ای مثل Yes/No یا Past/Now استفاده کنید.",
      "در صورت امکان از سوال‌های آماده (ask) هر درس در Teacher Workspace کمک بگیرید.",
    ],
    avoidFa: "پرسیدن «Do you understand?» یا تکرار خودِ ساختار هدف در سوال.",
    studioLink: "lessons",
  },
  {
    id: "gentle-correction",
    titleFa: "تصحیح اشتباه بدون دلسرد کردن",
    termEn: "Delayed & Gentle Correction",
    summaryFa:
      "وقتی زبان‌آموز تازه جرأت کرده حرف بزند، قطع‌کردن وسط جمله‌اش اعتمادبه‌نفس را می‌شکند. اول معنا را تحسین کنید، بعد فرم درست را آرام نشان دهید.",
    stepsFa: [
      "در تمرین‌های روان (Speaking) بگذارید جمله‌اش تمام شود.",
      "جمله‌ی درست را به شکل طبیعی بازگو کنید (Recast): «آهان، She works in Tehran.»",
      "فقط ۱ یا ۲ اشتباه مهم هر جلسه را برای مرور یادداشت کنید.",
    ],
    avoidFa: "تصحیح همه‌ی خطاها در یک جمله با لحن تند یا امتحانی.",
    studioLink: "skills",
  },
  {
    id: "confidence",
    titleFa: "افزایش اعتمادبه‌نفس در مکالمه",
    termEn: "Speaking Confidence",
    summaryFa:
      "بیشتر بزرگسالان به خاطر ترس از اشتباه ساکت می‌مانند. فضای کلاس را طوری نگه دارید که اشتباه کردن بخش عادی یادگیری باشد.",
    stepsFa: [
      "قبل از پاسخ آزاد، همیشه از Sentence Starter آماده استفاده کنید.",
      "۳ تا ۵ ثانیه سکوت بعد از سوال بگذارید تا زبان‌آموز جمله را در ذهن بسازد.",
      "از موضوعات آشنا و واقعی (کار، خانواده، روزمره، فیلم، قهوه) استفاده کنید.",
    ],
    avoidFa: "پرکردن سریع سکوت زبان‌آموز با پاسخ‌دادن به جای او.",
    studioLink: "skills",
  },
  {
    id: "controlled-to-free",
    titleFa: "گذار از تمرین کنترل‌شده به آزاد",
    termEn: "Controlled → Freer Practice",
    summaryFa:
      "پرش مستقیم از توضیح گرامر به مکالمه‌ی آزاد زبان‌آموز را قفل می‌کند. پله‌پله بروید: انتخاب ← پرکردن جاخالی ← جمله‌سازی شخصی ← گفتگو.",
    stepsFa: [
      "شروع با تمرین‌های شناسایی و MCQ در Practice V2.",
      "ادامه با Fill in the Blank و Order در همان بسته.",
      "پایان با ۲ تا ۳ دقیقه‌ی آزاد: تعریف یک مثال واقعی از زندگی خود زبان‌آموز.",
    ],
    avoidFa: "انتظار تولید جمله‌های پیچیده‌ی کاملاً بی‌غلط در همان جلسه‌ی اول.",
    studioLink: "lessons",
  },
  {
    id: "four-skills",
    titleFa: "تدریس Reading، Dialogues، Speaking و Writing",
    termEn: "Balanced Four Skills",
    summaryFa:
      "هر بخش مهارتی هدف خودش را دارد؛ همه‌ی آن‌ها را مثل تست گرامر تدریس نکنید.",
    stepsFa: [
      "Reading: اول ایده‌ی کلی، بعد سوال‌های درک مطلب، در آخر واژگان جدید.",
      "Dialogues: یک بار مدل‌خوانی مدرس ← کامل‌کردن جاخالی‌ها ← عوض‌کردن نقش‌ها.",
      "Speaking: ایده‌پردازی کوتاه ← اجرا با Sentence Starter ← بازخورد ملایم.",
      "Writing: ۱ دقیقه ایده‌سازی شفاهی ← نوشتن کوتاه ← بررسی موارد Checklist.",
    ],
    avoidFa: "ترجمه‌ی کلمه‌به‌کلمه‌ی همه‌ی متن‌ها قبل از خواندن کلی.",
    studioLink: "skills",
  },
  {
    id: "feedback",
    titleFa: "دادن بازخورد دقیق و کاربردی",
    termEn: "Actionable Feedback",
    summaryFa:
      "بازخورد خوب به زبان‌آموز می‌گوید دقیقاً چه کاری را درست انجام داده و قدم بعدی چیست.",
    stepsFa: [
      "همیشه اول یک نکته‌ی مثبت مشخص بگویید (مثلاً: «ترتیب کلماتت عالی بود»).",
      "روی یک الگوی قابل اصلاح تمرکز کنید، نه ده خطای ریز.",
      "بگذارید زبان‌آموز خودش جمله‌ی اصلاح‌شده را یک بار دیگر بلند بگوید.",
    ],
    avoidFa: "گفتن فقط «عالی بود» یا «غلط بود» بدون دلیل روشن.",
    studioLink: "lessons",
  },
  {
    id: "revision",
    titleFa: "مرور هوشمند مطالب قبلی",
    termEn: "Spaced Retrieval",
    summaryFa:
      "مطالب بدون مرور آرام‌آرام محو می‌شوند. مرورهای کوتاه ۳ دقیقه‌ای در شروع جلسات بعدی از مطالعه‌ی سنگین یک‌باره خیلی مؤثرتر است.",
    stepsFa: [
      "در هر جلسه، یک مثال از درسِ ۱ هفته قبل را دوباره بپرسید.",
      "از بخش Quick Review در انتهای بسته‌های Practice V2 استفاده کنید.",
      "کلمه‌هایی که هنوز Review هستند را اول جلسه دوباره بچرخانید.",
    ],
    avoidFa: "رفتن جلو به ۴۲ درس بعدی بدون برگشت کوتاه به پایه‌ها.",
    studioLink: "skills",
  },
  {
    id: "assess",
    titleFa: "سنجش یادگیری واقعی زبان‌آموز",
    termEn: "Formative Check",
    summaryFa:
      "نمره فقط یک عدد نیست؛ اگر زبان‌آموز بتواند یک جمله بدون کمک بسازد و یک اشتباه ساده را تشخیص دهد، واقعاً درس را یاد گرفته است.",
    stepsFa: [
      "نتیجه‌ی Practice V2 را برای تشخیص مفهوم ضعیف نگاه کنید.",
      "یک سوال متفاوت و شخصی بیرون از مثال‌های کتاب بپرسید.",
      "نکات پرتکرار را در Private Teaching Notes همان درس ثبت کنید.",
    ],
    avoidFa: "قضاوت کامل فقط از روی یک تمرین چندگزینه‌ای.",
    studioLink: "lessons",
  },
];

export const CLASSROOM_TOOLKIT: ToolkitActivity[] = [
  {
    id: "tk-warmup-1",
    category: "warmup",
    categoryLabelFa: "گرم‌کردن",
    titleFa: "دو جمله واقعی + یک سوال کوتاه",
    duration: "3 min",
    descriptionFa: "شروع آرام و بزرگسال‌پسند برای فعال‌کردن ذهن انگلیسی قبل از درس جدید.",
    stepsFa: [
      "خودتان دو جمله‌ی بسیار ساده درباره‌ی امروزتان بگویید.",
      "از زبان‌آموز بخواهید یک جمله‌ی واقعی مشابه بگوید.",
      "یک سوال کوتاه پیگیری بپرسید و وارد درس شوید.",
    ],
    exampleEn: "I drank coffee this morning. I feel a little tired. How are you today?",
  },
  {
    id: "tk-grammar-1",
    category: "grammar",
    categoryLabelFa: "معرفی گرامر",
    titleFa: "کشف تفاوت روی تخته",
    duration: "5 min",
    descriptionFa: "روش بصری برای مقایسه دو شکل نزدیک بدون توضیح طولانی.",
    stepsFa: [
      "یک جفت جمله را زیر هم بنویسید (مثلاً زمان حال و گذشته).",
      "از زبان‌آموز بخواهید تنها بخش متفاوت را علامت بزند.",
      "با یک سوال ساده زمان یا معنا را تأیید کنید.",
    ],
    exampleEn: "I work every day. / I worked yesterday.",
  },
  {
    id: "tk-vocab-1",
    category: "vocab",
    categoryLabelFa: "مرور واژگان",
    titleFa: "اتصال به زندگی واقعی (3×1)",
    duration: "4 min",
    descriptionFa: "سه کلمه‌ی قدیمی را بردارید و فقط در یک دقیقه‌ی واقعی به کار ببرید.",
    stepsFa: [
      "۳ کارت از دسته‌ی Review انتخاب کنید.",
      "برای هر کلمه، زبان‌آموز یک مثال واقعی یا خاطره‌ی کوتاه بگوید.",
      "کلمه‌های راحت را به Known منتقل کنید.",
    ],
    exampleEn: "coffee → I drink coffee at work. / busy → Tuesday is very busy for me.",
  },
  {
    id: "tk-speaking-1",
    category: "speaking",
    categoryLabelFa: "مکالمه",
    titleFa: "یک دقیقه بدون توقف (باStarter)",
    duration: "5 min",
    descriptionFa: "تقویت روان حرف‌زدن بدون نگرانی از اشتباهات جزئی.",
    stepsFa: [
      "یک سوال از بخش Speaking انتخاب کنید و Sentence Starter را نشان دهید.",
      "۳۰ ثانیه فرصت یادداشت کلیدواژه بدهید.",
      "زبان‌آموز ۴۵ تا ۶۰ ثانیه صحبت کند؛ بازخورد را به بعد موکول کنید.",
    ],
    exampleEn: "On weekends, I usually… I like… because…",
  },
  {
    id: "tk-correction-1",
    category: "correction",
    categoryLabelFa: "تصحیح خطا",
    titleFa: "کارآگاه جمله (Reformulate)",
    duration: "3 min",
    descriptionFa: "به جای خط‌کشیدن قرمز روی زبان‌آموز، یک جمله‌ی پرتکرار را با هم اصلاح کنید.",
    stepsFa: [
      "در طول صحبت ۲ جمله‌ی دارای خطای مشابه را یادداشت کنید (بدون نام‌بردن).",
      "آن‌ها را روی صفحه بنویسید و بپرسید: «یک کلمه‌ی کوچک اینجا گم شده — کجاست؟»",
      "بعد از پیداشدن، جمله‌ی درست را بلند تکرار کنید.",
    ],
    exampleEn: "She work in Tehran. → She works in Tehran.",
  },
  {
    id: "tk-revision-1",
    category: "revision",
    categoryLabelFa: "مرور کوتاه",
    titleFa: "سه‌گانه مرور (۱ دیروز، ۱ هفته قبل، ۱ جدید)",
    duration: "4 min",
    descriptionFa: "جلوگیری از فراموشی بدون فشار امتحانی.",
    stepsFa: [
      "یک جمله از درس جدید بسازید.",
      "یک سوال از درس هفته‌ی قبل بپرسید.",
      "یک کلمه‌ی قدیمی‌تر را داخل همان گفتگو بیاورید.",
    ],
    exampleEn: "Yesterday I watched a film. (g25) Do you like films? (g8)",
  },
  {
    id: "tk-homework-1",
    category: "homework",
    categoryLabelFa: "تکلیف عملی",
    titleFa: "پیام صوتی ۶۰ ثانیه‌ای یا ۵ جمله‌ی واقعی",
    duration: "Home",
    descriptionFa: "تکلیف کوتاه و قابل انجام که به برنامه‌ی کاری بزرگسالان می‌خورد.",
    stepsFa: [
      "موضوع دقیقاً همان ساختار درس همان جلسه باشد.",
      "از زبان‌آموز بخواهید حداکثر ۵ جمله‌ی واقعی یا یک ویس کوتاه ارسال کند.",
      "جلسه‌ی بعد ۵ دقیقه روی نقاط قوت و یک اصلاح کلیدی وقت بگذارید.",
    ],
    exampleEn: "Write 5 short sentences about your typical Monday.",
  },
  {
    id: "tk-closing-1",
    category: "closing",
    categoryLabelFa: "پایان جلسه",
    titleFa: "کارت خروج (One Takeaway)",
    duration: "2 min",
    descriptionFa: "جمع‌بندی آرام و دلگرم‌کننده در دو دقیقه‌ی پایانی کلاس.",
    stepsFa: [
      "بپرسید: «یک جمله‌ی جدیدی که امروز یاد گرفتی چیست؟»",
      "زبان‌آموز همان جمله را بدون نگاه‌کردن به یادداشت‌ها بگوید.",
      "درس را در اسلاید Complete تیک بزنید و موضوع جلسه‌ی بعد را یادآوری کنید.",
    ],
    exampleEn: "Today I learned to ask: Did you work yesterday?",
  },
  {
    id: "tk-check-1",
    category: "check",
    categoryLabelFa: "سنجش سریع",
    titleFa: "انتخاب سریع درستی/نادرستی",
    duration: "2 min",
    descriptionFa: "سنجش فوری درک معنایی قبل از رفتن به تمرین بعدی.",
    stepsFa: [
      "یک جمله‌ی نزدیک به مثال درس بگویید (یکی درست، یکی اشتباه).",
      "از زبان‌آموز بخواهید فقط بگوید Right یا Wrong — و اگر Wrong بود، اصلاحش کند.",
      "در صورت تردید، دوباره به فرمول اسلاید Pattern برگردید.",
    ],
    exampleEn: "He don't like tea. → Wrong → He doesn't like tea.",
  },
];

export const DESIGN_REFERENCES: ReferenceItem[] = [
  {
    id: "duo-shape",
    name: "Duolingo — Shape Language & Art Style",
    url: "https://blog.duolingo.com/shape-language-duolingos-art-style/",
    descFa: "توضیح می‌دهد چطور استفاده از شکل‌های هندسی نرم و گوشه‌گرد (بدون زاویه‌های تیز) حس صمیمیت و خوانایی در اندازه‌های کوچک می‌سازد.",
    learnedFa: "استفاده از دایره‌ها و مستطیل‌های گرد ساده و ۳ رنگ اصلی پالت برای انتقال حس گرما و دوستی بدون شلوغی.",
    appliedTo: "StudioMark, CelebrationBadge, EmptyStateArt, StageCharm",
  },
  {
    id: "duo-handbook",
    name: "The Duolingo Design Handbook",
    url: "https://handbook.duolingo.com/",
    descFa: "اصول شخصیت محصول، لحن دوستانه، تعامل‌های لذت‌بخش و یکپارچگی بصری در محصولات آموزشی.",
    learnedFa: "ساختن لحظات کوچک انگیزشی (بدون تبدیل محصول به بازی کودکانه) و حفظ یکپارچگی رنگ و فونت در تمام بخش‌ها.",
    appliedTo: "Header tabs, Complete slide, Progress rings, Tone",
  },
  {
    id: "duo-character",
    name: "Duolingo — Building Character",
    url: "https://blog.duolingo.com/building-character/",
    descFa: "نشان می‌دهد چطور هویت قابل‌تشخیص یک محصول آموزشی با جزئیات مداوم و صمیمی شکل می‌گیرد.",
    learnedFa: "به‌جای کپی‌کردن مسکات، یک زبان بصری آرام و قابل تشخیص (کتاب باز گرم و بوک‌مارک طلایی) برای English Studio ساخته شد.",
    appliedTo: "StudioMark, GuideLampArt, ToolkitBlocksArt, ReferencesCompassArt",
  },
  {
    id: "rive",
    name: "Rive",
    url: "https://rive.app/",
    descFa: "مرجع انیمیشن‌های تعاملی سبک که با عمل کاربر واکنش نشان می‌دهند.",
    learnedFa: "واکنش‌های نرم، کوتاه و مبتنی بر تعامل کاربر (GPU-only) با احترام کامل به prefers-reduced-motion.",
    appliedTo: "Slide transitions, pressable tactile states, micro-lifts",
  },
  {
    id: "lottiefiles",
    name: "LottieFiles",
    url: "https://lottiefiles.com/",
    descFa: "ایده‌ها و الگوهای بازخورد بصری سبک برای موفقیت، وضعیت خالی و اتمام درس.",
    learnedFa: "جایگزینی وضعیت‌های خالی و تکمیل خشک با نشان‌های کوچک و خوشایند.",
    appliedTo: "EmptyStateArt, CelebrationBadge, Practice feedback",
  },
  {
    id: "humaaans",
    name: "Humaaans",
    url: "https://www.humaaans.com/",
    descFa: "سبک تصویرسازی دوستانه، ماژولار و مدرن مناسب محصولات انسانی و آموزشی.",
    learnedFa: "تناسب‌های تمیز، رنگ‌بندی تخت و هماهنگی با پس‌زمینه‌ی گرم کاغذی.",
    appliedTo: "Spot illustration visual restraint & flat palette",
  },
  {
    id: "undraw",
    name: "unDraw",
    url: "https://undraw.co/illustrations",
    descFa: "تصویرسازی‌های ساده و هدفمند برای همراهی با محتوای آموزشی بدون حواس‌پرتی.",
    learnedFa: "به‌کارگیری تصویرسازی فقط در جاهایی که به درک ساختار یا گرمای فضا کمک می‌کند (نه تزئین تصادفی).",
    appliedTo: "TeacherGuideHub hero, Classroom Toolkit, References header",
  },
];

export const PEDAGOGY_REFERENCES: ReferenceItem[] = [
  {
    id: "bc-resources",
    name: "British Council — TeachingEnglish",
    url: "https://www.teachingenglish.org.uk/teaching-resources",
    descFa: "مجموعه‌ی معتبر منابع و فعالیت‌های کلاسی برای مدرسین زبان انگلیسی در سطوح مختلف.",
    learnedFa: "وقتی به یک ایده‌ی تازه برای گرم‌کردن کلاس، فعالیت مکالمه یا تنوع تمرینی نیاز دارید به آن مراجعه کنید.",
    appliedTo: "Classroom Toolkit & Skills & Vocab teaching tips",
  },
  {
    id: "bc-grammar",
    name: "British Council — Teaching Grammar",
    url: "https://www.teachingenglish.org.uk/teaching-resources/teaching-secondary/teaching-tools/teaching-grammar",
    descFa: "راهنمای عملی معرفی گرامر در بافت، کشف هدایت‌شده (Guided Discovery) و پرسیدن CCQ.",
    learnedFa: "برای آماده‌سازی اسلایدهای Concept، Pattern و Examples هر کدام از ۴۲ درس گرامر بسیار مفید است.",
    appliedTo: "TeacherGrammarGuide 6-Slide Delivery Guide",
  },
  {
    id: "bc-planning",
    name: "British Council — Lesson Planning",
    url: "https://www.teachingenglish.org.uk/professional-development/teachers/planning-lessons-and-courses/lesson-plans",
    descFa: "چارچوب استاندارد زمان‌بندی، هدف‌گذاری و حرکت از تمرین کنترل‌شده به تولید آزاد.",
    learnedFa: "برای مدیریت زمان جلسه‌ی ۷۲ دقیقه‌ای Day-1 Intro و برنامه‌ریزی هر جلسه‌ی ۴۲ درس.",
    appliedTo: "Day-1 Intro Pacing Timeline & Teaching Fundamentals",
  },
  {
    id: "cast-udl",
    name: "CAST — Universal Design for Learning (UDL)",
    url: "https://udlguidelines.cast.org/",
    descFa: "سه اصل اصلی طراحی یادگیری دسترس‌پذیر: Engagement (انگیزش)، Representation (نمایش چندگانه) و Action & Expression (روش‌های گوناگون بیان).",
    learnedFa: "پشتیبانی هم‌زمان از متن انگلیسی، فارسی، صوت، جدول‌های مقایسه و PDFهای چاپی تا هر زبان‌آموز با روش راحت‌تر خودش یاد بگیرد.",
    appliedTo: "Bilingual EN/FA slides, audio playback, Practice V2 & Vector PDFs",
  },
];

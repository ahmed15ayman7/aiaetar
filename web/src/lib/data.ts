export type Locale = "en" | "ar";
/* ─── Programs ─────────────────────────────────────────────────────────── */
// The programs are no longer here. The site draws them from the system's catalogue (see lib/programs.ts): the list
// this file used to carry had durations in weeks that nobody had recorded, and a page cannot be honest about hours
// while a hardcoded neighbour disagrees with it.

export const accreditations = [
  {
    id: "iso",
    abbr: "ISO",
    en: { name: "ISO 9001:2015", full: "International Organization for Standardization" },
    ar: { name: "أيزو 9001:2015", full: "المنظمة الدولية للتوحيد القياسي" },
  },
  {
    id: "eos",
    abbr: "EOS",
    en: { name: "EOS", full: "Egyptian Organization for Standardization & Quality" },
    ar: { name: "الهيئة المصرية", full: "الهيئة المصرية للمواصفات والجودة" },
  },
  {
    id: "ims",
    abbr: "IMS",
    en: { name: "IMS", full: "Integrated Management System Certified" },
    ar: { name: "IMS", full: "نظام الإدارة المتكامل معتمد" },
  },
  {
    id: "nqi",
    abbr: "NQI",
    en: { name: "NQI", full: "National Quality Institute Excellence Award" },
    ar: { name: "معهد الجودة", full: "جائزة التميز من المعهد الوطني للجودة" },
  },
] as const;

/* ─── Testimonials ────────────────────────────────────────────────────── */
export type Testimonial = {
  id: string;
  avatar: string;
  en: { quote: string; name: string; role: string };
  ar: { quote: string; name: string; role: string };
};

export const testimonials: Testimonial[] = [
  {
    id: "t1",
    avatar: "https://picsum.photos/seed/sara-face/120/120",
    en: {
      quote: "The applied diploma in Hotel Management transformed how I lead our operations team. The practical curriculum delivered immediate impact in our 5-star property.",
      name: "Sara El-Masry",
      role: "Operations Director, Nile Hotels Group",
    },
    ar: {
      quote: "دبلوم إدارة الفنادق التطبيقي غيّر أسلوب قيادتي لفريق العمليات. المنهج التطبيقي حقق أثراً فورياً في فندقنا الخمس نجوم.",
      name: "سارة المصري",
      role: "مديرة العمليات، مجموعة فنادق النيل",
    },
  },
  {
    id: "t2",
    avatar: "https://picsum.photos/seed/omar-face/120/120",
    en: {
      quote: "The Engineering Leadership programme elevated our entire maintenance department. We reduced downtime by 40% within three months of completion.",
      name: "Eng. Omar Hamed",
      role: "Chief Engineer, Red Sea Resort Group",
    },
    ar: {
      quote: "رفع برنامج القيادة الهندسية مستوى قسم الصيانة بأكمله. قلّصنا وقت التوقف بنسبة 40% خلال ثلاثة أشهر من إتمام البرنامج.",
      name: "م. عمر حامد",
      role: "المهندس الرئيسي، مجموعة منتجعات البحر الأحمر",
    },
  },
  {
    id: "t3",
    avatar: "https://picsum.photos/seed/layla-face/120/120",
    en: {
      quote: "Our staff completed the Customer Service and Quality programmes and guest satisfaction scores jumped by 28 points in our annual survey. Exceptional ROI.",
      name: "Layla Farouk",
      role: "Head of Training, Alexandria Tourism Authority",
    },
    ar: {
      quote: "أتمّ موظفونا برامج خدمة العملاء والجودة وارتفعت درجات رضا الضيوف بمقدار 28 نقطة في مسحنا السنوي. عائد استثمار استثنائي.",
      name: "ليلى فاروق",
      role: "رئيسة قسم التدريب، هيئة السياحة بالإسكندرية",
    },
  },
];

/* ─── News ────────────────────────────────────────────────────────────── */
export type NewsItem = {
  id: string;
  date: string;
  image: string;
  en: { title: string; excerpt: string; tag: string };
  ar: { title: string; excerpt: string; tag: string };
};

export const newsItems: NewsItem[] = [
  {
    id: "n1",
    date: "2026-03-15",
    image: "https://picsum.photos/seed/news-hospitality/600/400",
    en: {
      title: "New Applied Diploma Cohorts Open — Spring 2026",
      excerpt: "Registration is now open for the Spring 2026 intake across all Applied Diploma tracks including Hotel Management, Low Current Systems, and Leadership programmes.",
      tag: "Enrolment",
    },
    ar: {
      title: "فتح باب التسجيل للدبلومات التطبيقية — ربيع 2026",
      excerpt: "التسجيل مفتوح الآن لدفعة ربيع 2026 في جميع مسارات الدبلومات التطبيقية بما فيها إدارة الفنادق وأنظمة التيار الخفيف وبرامج القيادة.",
      tag: "تسجيل",
    },
  },
  {
    id: "n2",
    date: "2026-03-02",
    image: "https://picsum.photos/seed/news-research/600/400",
    en: {
      title: "AIAETAR Achieves ISO 9001:2015 Renewal for 2026",
      excerpt: "Our Quality Management System has been successfully re-certified for another three-year cycle, reaffirming our commitment to internationally accredited training standards.",
      tag: "Accreditation",
    },
    ar: {
      title: "المعهد يحصل على تجديد شهادة الأيزو 9001:2015 لعام 2026",
      excerpt: "تم تجديد اعتماد نظام إدارة الجودة لدينا بنجاح لدورة ثلاث سنوات أخرى، مما يؤكد التزامنا بمعايير التدريب المعتمدة دولياً.",
      tag: "اعتماد",
    },
  },
  {
    id: "n3",
    date: "2026-02-20",
    image: "https://picsum.photos/seed/news-partnership/600/400",
    en: {
      title: "New Engineering & Maintenance Track Launched",
      excerpt: "We have expanded our programme portfolio with 9 new Engineering, Maintenance, and Low Current Systems programmes responding directly to industry demand.",
      tag: "New Programme",
    },
    ar: {
      title: "إطلاق مسار الهندسة والصيانة الجديد",
      excerpt: "وسّعنا محفظة برامجنا بـ 9 برامج جديدة في الهندسة والصيانة وأنظمة التيار الخفيف استجابةً مباشرة لمتطلبات السوق.",
      tag: "برنامج جديد",
    },
  },
];

/* ─── Team ────────────────────────────────────────────────────────────── */
export type TeamMember = {
  id: string;
  image: string;
  en: { name: string; role: string; bio: string };
  ar: { name: string; role: string; bio: string };
};

export const teamMembers: TeamMember[] = [
  {
    id: "3",
    image: "/trainers/frahat.png",
    en: {
      name: "Farahat Ahmed Nassar",
      role: "Quality Manager - AIAETAR",
      bio: "Email: info@aiaetar.com. Highly experienced Quality Management professional with over 25 years of expertise in Integrated Management Systems (IMS), ISO standards implementation, auditing, and hospitality sector development. Professional Title: QMS & IMS Lead Specialist | Certified Quality Assurance Expert | ISO Consultant. Core Competencies: IMS Development, ISO Compliance, Audit Management, Training, Hospitality Quality Systems. Affiliations: General Trainer & Fellow of the National Council for Training and Education, IMS Lead Auditor, Certified Quality Control & Assurance Specialist (National Quality Institute & Egyptian Organization for Standardization). Professional Experience: Over 25 years in hotel and resort operations management; currently Operations Manager at A Capital Holding for Tourism Development. About AIAETAR: Professional institute specialized in tourism, hospitality, and administrative training aligned with international standards.",
    },
    ar: {
      name: "فرحات أحمد نصار",
      role: "مدير الجودة - المعهد الأمريكي",
      bio: "البريد الإلكتروني: info@aiaetar.com. خبير إدارة جودة بخبرة تتجاوز 25 عاماً في نظم الإدارة المتكاملة (IMS) وتطبيق معايير ISO والتدقيق وتطوير قطاع الضيافة. المسمى المهني: QMS & IMS Lead Specialist | Certified Quality Assurance Expert | ISO Consultant. الكفاءات الأساسية: تطوير IMS، الامتثال لمعايير ISO، إدارة التدقيق، التدريب، وأنظمة جودة الضيافة. العضويات والاعتمادات: مدرب عام وزميل المجلس القومي للتدريب والتعليم، مراجع رئيسي IMS، وأخصائي معتمد في ضبط وتوكيد الجودة من المعهد القومي للجودة والهيئة المصرية للمواصفات والجودة. الخبرة المهنية: أكثر من 25 عاماً في إدارة عمليات الفنادق والمنتجعات، ويشغل حالياً منصب مدير العمليات في A Capital Holding for Tourism Development. عن المعهد الأمريكي: معهد مهني متخصص في التدريب السياحي والفندقي والإداري وفق المعايير الدولية.",
    },
  },
  {
    id: "1",
    image: "/trainers/abdelkreem.png",
    en: {
      name: "Abdelkreem El-Behery",
      role: "Financial Systems & Accounts Reviewer",
      bio: "Senior consultant in financial systems and accounting review with extensive experience in governance, auditing controls, and institutional financial compliance.",
    },
    ar: {
      name: "عبدالكريم البحيري",
      role: "مراجع النظم المالية والحسابات",
      bio: "استشاري متخصص في مراجعة النظم المالية والحسابات بخبرة واسعة في الحوكمة والرقابة والامتثال المالي المؤسسي.",
    },
  },
  {
    id: "2",
    image: "/trainers/mo-khatab.png",
    en: {
      name: "Dr. Mohamed Khattab",
      role: "Food Safety Consultant",
      bio: "Specialist in food safety systems, HACCP implementation, and quality assurance practices for hospitality and food service operations.",
    },
    ar: {
      name: "دكتور محمد خطاب",
      role: "استشاري أمن وسلامة الغذاء",
      bio: "خبير في أنظمة سلامة الغذاء وتطبيقات الهاسب وضمان الجودة في المطاعم والفنادق والمنشآت الغذائية.",
    },
  },
 
  {
    id: "4",
    image: "/trainers/gehad-eldeen.png",
    en: { name: "Chef Jehad El-Deen Mohamed Ahmed", role: "Culinary & Kitchen Operations Trainer", bio: "A prominent culinary consultant with extensive experience in luxury hospitality kitchens. Combines culinary creativity with operational excellence in kitchen development, menu design, team leadership, and F&B quality standards." },
    ar: { name: "الشيف جهاد الدين محمد أحمد", role: "مدرب فنون الطهي وتشغيل المطابخ", bio: "أحد الكفاءات المهنية البارزة في فنون الطهي وإدارة تشغيل المطابخ الفندقية. يجمع بين الإبداع الطهوي والانضباط التشغيلي، ويساهم في تطوير البرامج التدريبية المتقدمة في الطهي وإدارة المطابخ الفندقية." },
  },
  
];

  // ───────────────────────── magazine: AIAETAR Hospitality & Management Review ─────────────────────────
  var MAG_CATS = [['tourism', 'السياحة والضيافة', 'Tourism & hospitality', 'globe'], ['lead', 'الإدارة والقيادة', 'Management & leadership', 'briefcase'], ['quality', 'الجودة ونظم الإدارة', 'Quality & management systems', 'shield-check'], ['food', 'سلامة الغذاء', 'Food safety', 'clipboard-check'], ['training', 'التدريب والتأهيل', 'Training & qualification', 'presentation'], ['sustain', 'الاستدامة', 'Sustainability', 'sparkles'], ['digital', 'التكنولوجيا الرقمية', 'Digital technology', 'monitor'], ['research', 'البحوث والدراسات', 'Research & studies', 'book-open']];
  function magCat(k) { return MAG_CATS.filter(function (c) { return c[0] === k; })[0] || MAG_CATS[0]; }
  var MAG_IMG = 'img/mag/', PRG_IMG = 'img/programs/';
  var MAG_STAT = { submitted: ['مستلم', 'Received', 'pending'], review: ['قيد المراجعة', 'Under review', 'pending'], changes: ['تعديلات مطلوبة', 'Changes requested', 'suspended'], accepted: ['مقبول', 'Accepted', 'valid'], scheduled: ['مجدول في عدد', 'Scheduled', 'valid'], published: ['منشور', 'Published', 'valid'], rejected: ['مرفوض', 'Rejected', 'revoked'] };
  function para(a) { return a.map(function (x) { return x; }); }
  store.mag = {
    subs: { total: 1284, confirmed: 1197, pending: 63, unsub: 24 },
    issues: [
      { id: '2026-12', n: 7, title: txt('مستقبل الإدارة المهنية للضيافة', 'The future of professional hospitality management'), cover: MAG_IMG + 'm2.jpg', pages: 40, status: 'scheduled', publishAt: '2026-12-01 09:00', views: 0, downloads: 0, prints: 0 },
      { id: '2026-11', n: 6, title: txt('التحول الرقمي في الفنادق', 'Digital transformation in hotels'), cover: MAG_IMG + 'm1.jpg', pages: 44, status: 'published', publishAt: '2026-11-01 09:00', views: 3812, downloads: 941, prints: 122 },
      { id: '2026-10', n: 5, title: txt('نظم الإدارة المتكاملة نحو أداء أعلى', 'Integrated management systems for higher performance'), cover: PRG_IMG + 'PRG-DIP-001.jpg', pages: 40, status: 'published', publishAt: '2026-10-01 09:00', views: 3240, downloads: 802, prints: 97 },
      { id: '2026-09', n: 4, title: txt('السياحة المستدامة على البحر الأحمر', 'Sustainable tourism on the Red Sea'), cover: MAG_IMG + 'm8.jpg', pages: 36, status: 'published', publishAt: '2026-09-01 09:00', views: 2975, downloads: 711, prints: 84 },
      { id: '2026-08', n: 3, title: txt('سلامة الغذاء من المورد للنزيل', 'Food safety from supplier to guest'), cover: MAG_IMG + 'm7.jpg', pages: 36, status: 'published', publishAt: '2026-08-01 09:00', views: 2610, downloads: 640, prints: 77 },
      { id: '2026-07', n: 2, title: txt('تجربة الضيف من الاستقبال للمغادرة', 'The guest journey from arrival to departure'), cover: MAG_IMG + 'm6.jpg', pages: 32, status: 'published', publishAt: '2026-07-01 09:00', views: 2288, downloads: 559, prints: 61 },
      { id: '2026-06', n: 1, title: txt('العدد الأول: الجودة كثقافة', 'Issue one: quality as a culture'), cover: MAG_IMG + 'm4.jpg', pages: 32, status: 'published', publishAt: '2026-06-01 09:00', views: 4105, downloads: 1033, prints: 140 }],
    articles: [
      { id: 'a1', slug: 'digital-transformation-in-hotels', track: 'MAG-2026-0001', lang: 'ar', title: txt('التحول الرقمي في الفنادق: فرص وتحديات', 'Digital transformation in hotels: opportunities and challenges'), author: ex('د. أحمد سامي', 'Dr. Ahmed Samy'), cat: 'digital', issue: '2026-11', page: 6, img: MAG_IMG + 'm1.jpg', status: 'published', reads: 1420,
        excerpt: txt('الفندق اللي بيستخدم بياناته صح بيقدّم خدمة أسرع وتجربة أوضح للنزيل.', 'A hotel that uses its data well serves faster and gives guests a clearer experience.'),
        body: ['التحول الرقمي في الفنادق مش شراء برامج جديدة، لكنه إعادة تصميم رحلة النزيل من أول الحجز لحد المغادرة. كل نقطة تواصل بتنتج بيانات ممكن تتحول لقرار أفضل.', 'أكبر فرصة هي ربط الأنظمة ببعض: نظام إدارة الممتلكات، والحجوزات، ونقاط البيع، والصيانة. لما البيانات تتحرك بين الأقسام من غير إعادة إدخال، الأخطاء بتقل والوقت بيتوفر.', 'التحدي الحقيقي هو الناس. التدريب العملي على الأدوات الجديدة، ووجود إجراءات تشغيل مكتوبة، بيخلّوا التغيير يستمر بعد ما حماس البداية يقل.'] },
      { id: 'a2', slug: 'integrated-management-systems', track: 'MAG-2026-0002', lang: 'ar', title: txt('نظم الإدارة المتكاملة نحو أداء أعلى', 'Integrated management systems for higher performance'), author: ex('م. طارق الشافعي', 'Eng. Tarek El-Shafei'), cat: 'quality', issue: '2026-10', page: 4, img: PRG_IMG + 'PRG-DIP-014.jpg', status: 'published', reads: 1188,
        excerpt: txt('سياسة واحدة وسجلات واحدة ومراجعة إدارة واحدة لأربع مواصفات.', 'One policy, one set of records and one management review for four standards.'),
        body: ['المنشأة اللي بتطبق الجودة والبيئة والسلامة وسلامة الغذاء كل واحدة لوحدها بتكرر نفس الشغل أربع مرات. النظام المتكامل بيجمعهم في دليل واحد.', 'الفكرة بتبدأ من تحليل السياق والمخاطر مرة واحدة، وبعدها كل إجراء بيخدم أكتر من مواصفة. ده بيقلل عدد الوثائق وبيسهّل المراجعة الداخلية.', 'النتيجة مش ورق أقل بس، لكن صورة أوضح للإدارة عن الأداء الحقيقي، وقرارات تحسين مبنية على مؤشرات مشتركة.'] },
      { id: 'a3', slug: 'sustainable-tourism-red-sea', track: 'MAG-2026-0003', lang: 'ar', title: txt('الاستدامة السياحية: مسؤولية نحو المستقبل', 'Sustainable tourism: a responsibility to the future'), author: ex('د. نادية عزت', 'Dr. Nadia Ezzat'), cat: 'sustain', issue: '2026-09', page: 8, img: MAG_IMG + 'm2.jpg', status: 'published', reads: 990,
        excerpt: txt('المياه والطاقة والشعاب المرجانية: ثلاث أولويات لأي منتجع على البحر.', 'Water, energy and coral reefs: three priorities for any coastal resort.'),
        body: ['المنتجعات الساحلية بتعتمد على نفس الموارد اللي بتجذب النزلاء: البحر النضيف والشعاب والمناظر الطبيعية. الحفاظ عليها جزء من الحفاظ على النشاط نفسه.', 'قياس استهلاك المياه والطاقة لكل غرفة مشغولة هو أول خطوة عملية، وبيكشف بسرعة فرص التوفير في المطابخ والمغاسل وأنظمة التكييف.', 'إشراك النزلاء بمعلومات واضحة عن برامج الاستدامة بيرفع رضاهم، وبيحوّل الاستدامة من تكلفة لقيمة مضافة في تجربة الإقامة.'] },
      { id: 'a4', slug: 'haccp-from-kitchen-to-guest', track: 'MAG-2026-0004', lang: 'ar', title: txt('من المطبخ للنزيل: تطبيق HACCP عملياً', 'From kitchen to guest: HACCP in practice'), author: ex('أ. منى عبد الرحمن', 'Ms. Mona Abdelrahman'), cat: 'food', issue: '2026-08', page: 5, img: MAG_IMG + 'm7.jpg', status: 'published', reads: 875,
        excerpt: txt('نقاط التحكم الحرجة بتبان في التفاصيل اليومية: درجة الحرارة والوقت والتتبع.', 'Critical control points live in daily details: temperature, time and traceability.'),
        body: ['خطة HACCP الناجحة هي اللي الطباخ بيطبقها من غير ما يرجع للملف. علشان كده الحدود الحرجة لازم تكون واضحة ومعلّقة في مكان الشغل.', 'التسجيل اليومي لدرجات الحرارة في الاستلام والتخزين والطهي والحفظ الساخن هو الدليل الأساسي وقت المراجعة، ومعاه سجل الإجراءات التصحيحية.', 'التدريب القصير المتكرر أفضل من دورة طويلة مرة في السنة، وخصوصاً مع تغيّر العمالة في المواسم.'] },
      { id: 'a5', slug: 'leading-front-office-teams', track: 'MAG-2026-0005', lang: 'ar', title: txt('قيادة فرق الاستقبال في المواسم العالية', 'Leading front-office teams in peak season'), author: ex('أ. سامية حلمي', 'Ms. Samia Helmy'), cat: 'lead', issue: '2026-11', page: 14, img: PRG_IMG + 'PRG-DIP-001.jpg', status: 'published', reads: 760,
        excerpt: txt('الموسم العالي بيختبر الفريق قبل ما يختبر الأنظمة.', 'Peak season tests the team before it tests the systems.'),
        body: ['أول عشر دقايق من الوردية بتحدد إيقاعها: مراجعة الوصولات المتوقعة، والطلبات الخاصة، والغرف الجاهزة، وتوزيع الأدوار بوضوح.', 'التمكين معناه إن موظف الاستقبال يقدر يحل مشكلة صغيرة فوراً من غير ما يستنى المدير، في حدود صلاحيات مكتوبة ومعروفة.', 'التقدير العلني للمواقف الجيدة بيرفع الروح المعنوية أكتر من أي حافز مادي في أسابيع الضغط.'] },
      { id: 'a6', slug: 'guest-satisfaction-indicators', track: 'MAG-2026-0006', lang: 'ar', title: txt('مؤشرات رضا النزلاء: نقيس إيه؟', 'Guest satisfaction indicators: what do we measure?'), author: ex('د. هبة منصور', 'Dr. Heba Mansour'), cat: 'quality', issue: '2026-12', page: 10, img: MAG_IMG + 'm6.jpg', status: 'scheduled', reads: 0,
        excerpt: txt('من التقييم العام لمؤشرات تشغيلية بتتربط بإجراءات واضحة.', 'From an overall score to operational indicators tied to clear actions.'),
        body: ['التقييم العام بيقول إحنا فين، لكنه مش بيقول نعمل إيه. المؤشرات التشغيلية زي وقت تسجيل الوصول ونسبة الشكاوى المقفولة في 24 ساعة بتوجّه التحسين.', 'ربط كل مؤشر بقسم ومسؤول وهدف رقمي بيحوّل الاستبيان لأداة إدارة يومية.', 'المراجعة الشهرية للمؤشرات مع الفريق، مش الإدارة بس، بتخلّي الكل شايف أثر شغله.'] },
      { id: 'a7', slug: 'on-the-job-training-small-hotels', track: 'MAG-2026-0007', lang: 'ar', title: txt('التدريب أثناء العمل في الفنادق الصغيرة', 'On-the-job training in small hotels'), author: ex('د. رانيا فؤاد', 'Dr. Rania Fouad'), cat: 'training', issue: '2026-12', page: 18, img: PRG_IMG + 'PRG-CRS-019.jpg', status: 'scheduled', reads: 0,
        excerpt: txt('ميزانية صغيرة وأثر كبير: التدريب جوه الوردية نفسها.', 'Small budget, big effect: training inside the shift itself.'),
        body: ['الفنادق الصغيرة غالباً مش بتقدر تفرّغ موظفين لدورات طويلة. البديل هو جلسات قصيرة مدتها 15 دقيقة في بداية الوردية.', 'المدرب الداخلي من نفس القسم بيفهم الواقع اليومي، ومع إعداد بسيط في مهارات التدريب بيبقى أكثر تأثيراً.', 'قياس الأثر بيكون بملاحظة الأداء وتقييمات النزلاء، مش بعدد ساعات التدريب.'] },
      { id: 'a8', slug: 'revenue-management-basics', track: 'MAG-2026-0008', lang: 'en', title: txt('أساسيات إدارة الإيرادات للفنادق البوتيك', 'Revenue management basics for boutique hotels'), author: ex('د. مارك إليس', 'Dr. Mark Ellis'), cat: 'lead', issue: '2026-11', page: 22, img: MAG_IMG + 'm4.jpg', status: 'published', reads: 512,
        excerpt: txt('مقال بالإنجليزية عن التسعير الديناميكي للمنشآت الصغيرة.', 'Dynamic pricing for small properties, without a revenue team.'),
        body: ['Boutique hotels rarely have a revenue team, yet they face the same demand swings as large chains. A simple weekly pricing review already captures most of the value.', 'Start with three signals: pick-up pace for the next 30 days, competitor rates for comparable rooms, and local events. Adjust in small steps and record why.', 'Over time, the record of decisions becomes the hotel’s own pricing playbook — the real asset behind any tool.'] },
      { id: 's1', slug: 'red-sea-hotels-sustainability', track: 'MAG-2026-0009', lang: 'ar', title: txt('الاستدامة في فنادق البحر الأحمر', 'Sustainability in Red Sea hotels'), author: ex('د. نادية عزت', 'Dr. Nadia Ezzat'), email: 'nadia.ezzat@univ.edu.eg', cat: 'sustain', status: 'review', file: 'red-sea-sustainability.docx', at: '2026-11-22 19:15', img: MAG_IMG + 'm8.jpg', excerpt: txt('دراسة حالة على ثلاث منشآت في الغردقة ومرسى علم.', 'A case study of three properties in Hurghada and Marsa Alam.') },
      { id: 's2', slug: 'ai-and-bookings', track: 'MAG-2026-0010', lang: 'ar', title: txt('أثر الذكاء الاصطناعي على الحجوزات', 'AI and the future of bookings'), author: ex('م. عمرو حافظ', 'Eng. Amr Hafez'), email: 'amr.hafez@mail.com', cat: 'digital', status: 'submitted', file: 'ai-bookings.pdf', at: '2026-11-24 08:10', excerpt: txt('إزاي المساعدات الذكية بتغيّر قرار الحجز.', 'How smart assistants change booking decisions.') },
      { id: 's3', slug: 'risk-management-tourism', track: 'MAG-2026-0011', lang: 'ar', title: txt('إدارة المخاطر في المنشآت السياحية', 'Risk management in tourism facilities'), author: ex('أ. كريم سالم', 'Mr. Karim Salem'), email: 'karim.salem@beachresort-eg.com', cat: 'quality', status: 'changes', note: txt('محتاج أمثلة عملية من منشآت مصرية، واختصار الجزء النظري.', 'Needs practical Egyptian examples and a shorter theory section.'), file: 'risk-v1.docx', at: '2026-11-15 12:00' },
      { id: 's4', slug: 'medical-tourism-egypt', track: 'MAG-2026-0012', lang: 'ar', title: txt('السياحة العلاجية في مصر', 'Medical tourism in Egypt'), author: ex('د. ليلى كامل', 'Dr. Laila Kamel'), email: 'laila.kamel@carehospital-eg.com', cat: 'tourism', status: 'accepted', file: 'medical-tourism.docx', at: '2026-11-10 10:30', img: MAG_IMG + 'm3.jpg' },
      { id: 's5', slug: 'influencer-marketing', track: 'MAG-2026-0013', lang: 'ar', title: txt('تسويق الفنادق عبر المؤثرين', 'Hotel marketing through influencers'), author: ex('أ. هالة سمير', 'Ms. Hala Samir'), email: 'hala.samir@mail.com', cat: 'tourism', status: 'rejected', note: txt('خارج نطاق المجلة المهني.', 'Outside the magazine’s professional scope.'), file: 'influencers.pdf', at: '2026-11-02 09:00' }]
  };
  function magIssue(id) { return store.mag.issues.filter(function (x) { return x.id === id; })[0]; }
  function magArt(slug) { return store.mag.articles.filter(function (x) { return x.slug === slug || x.id === slug; })[0]; }
  function issueLabel(i) { var p = i.id.split('-'); return T('العدد ' + i.n + ' · ' + MONTHS.ar[+p[1] - 1] + ' ' + p[0], 'Issue ' + i.n + ' · ' + MONTHS.en[+p[1] - 1] + ' ' + p[0]); }
  function canPublishMag() { return store.role === 'editor_chief' || store.role === 'ceo'; }

  // ── cover: masthead over the issue photo ──
  function MagCover(p) {
    var i = p.issue;
    return h('div', { className: 'mcover' + (p.small ? ' sm' : ''), style: { backgroundImage: 'url(' + i.cover + ')' } },
      h('div', { className: 'mc-top' }, h('img', { src: SEAL, alt: '' }), h('div', null, h('b', null, 'AIAETAR'), h('span', null, 'Hospitality & Management Review'))),
      h('div', { className: 'mc-ar' }, 'مجلة الضيافة والإدارة'),
      h('div', { className: 'mc-bot' }, h('b', null, P(i.title)), h('span', null, issueLabel(i))));
  }

  // ── public shell for magazine pages ──
  function MagNav(p) {
    var links = [['mag', T('المجلة', 'Magazine')], ['mag-issues', T('مكتبة الأعداد', 'Issue library')], ['mag-submit', T('أرسل مقالاً', 'Submit an article')], ['verify', T('التحقق', 'Verify')]];
    return h('div', { className: 'pub-bar mag-bar' }, h('a', { className: 'pub-brand', href: '#mag' }, h('img', { src: SEAL, alt: '' }), h('b', null, 'AIAETAR')),
      h('nav', { className: 'mag-links', 'aria-label': T('المجلة', 'Magazine') }, links.map(function (l) { return h('a', { key: l[0], href: '#' + l[0], 'aria-current': p.active === l[0] ? 'page' : undefined }, l[1]); })),
      h('div', { className: 'ai-row' }, h(LangBtn, { onDark: true }), h(ThemeBtn, { onDark: true })));
  }
  function MagShell(p) { return h('div', { className: 'site-scope mag-scope' }, h(MagNav, { active: p.active }), h('div', { className: 'public mag-public' }, p.children), h('footer', { className: 'mag-foot' }, h('span', null, '© 2026 AIAETAR · ' + INST_AR), h('a', { href: '#mag' }, T('سياسة الخصوصية', 'Privacy policy')))); }
  function track(i, kind) { i[kind] = (i[kind] || 0) + 1; }
  function ArtCard(p) { var a = p.a; return h('a', { className: 'art-card', href: '#mag-art-' + a.slug }, h('img', { src: a.img, alt: '' }), h('div', null, h('span', { className: 'art-cat' }, h(A.Icon, { name: magCat(a.cat)[3] }), T(magCat(a.cat)[1], magCat(a.cat)[2])), h('b', null, P(a.title)), h('p', null, P(a.excerpt)), h('span', { className: 'art-more' }, T('اقرأ المقال', 'Read the article')))); }

  function MagHome() {
    var st = useStore();
    var pub = st.mag.issues.filter(function (i) { return i.status === 'published'; });
    var latest = pub[0];
    var arts = st.mag.articles.filter(function (a) { return a.status === 'published'; }).slice(0, 4);
    var em = useState(''), email = em[0], setEmail = em[1];
    var sd = useState(false), sent = sd[0], setSent = sd[1];
    return h(MagShell, { active: 'mag' },
      h('section', { className: 'mag-hero enter' },
        h('div', { className: 'mh-txt' }, h('span', { className: 'pub-inst' }, T('مجلة شهرية رقمية · مجانية', 'Monthly digital magazine · free')), h('h1', null, 'AIAETAR', h('br'), 'Hospitality & Management Review'), h('p', { className: 'mh-ar' }, 'مجلة الضيافة والإدارة'), h('p', null, T('مرجع مهني للسياحة والضيافة والإدارة: معرفة، احترافية، تميّز.', 'A professional reference for tourism, hospitality and management: knowledge, professionalism, excellence.')),
          h('div', { className: 'ai-row' }, h(A.Button, { size: 'lg', icon: 'book-open-text', onClick: function () { go('mag-read-' + latest.id); } }, T('اقرأ أحدث عدد', 'Read the latest issue')), h(A.Button, { size: 'lg', variant: 'outline', icon: 'layout-grid', onClick: function () { go('mag-issues'); } }, T('كل الأعداد', 'All issues')))),
        h('button', { type: 'button', className: 'mh-cover', onClick: function () { go('mag-issue-' + latest.id); }, 'aria-label': issueLabel(latest) }, h(MagCover, { issue: latest }))),
      h('div', { className: 'mag-grid' },
        h('section', { className: 'ai-card mag-sec' }, h('h2', { className: 'card-h' }, T('أحدث المقالات', 'Latest articles')), h('div', { className: 'art-list' }, arts.map(function (a) { return h(ArtCard, { key: a.id, a: a }); }))),
        h('div', { className: 'stack' },
          h('section', { className: 'ai-card mag-sec' }, h('h2', { className: 'card-h' }, T('أعداد المجلة', 'Issues'), h('a', { className: 'card-link', href: '#mag-issues' }, T('عرض الكل', 'View all'))), h('div', { className: 'mini-covers' }, pub.slice(0, 6).map(function (i) { return h('a', { key: i.id, href: '#mag-issue-' + i.id, className: 'mini-cover' }, h(MagCover, { issue: i, small: true }), h('span', null, issueLabel(i))); }))),
          h('section', { className: 'ai-card mag-sec' }, h('h2', { className: 'card-h' }, T('تصنيفات المجلة', 'Categories')), h('ul', { className: 'cat-list' }, MAG_CATS.map(function (c) { var n = st.mag.articles.filter(function (a) { return a.cat === c[0] && a.status === 'published'; }).length; return h('li', { key: c[0] }, h(A.Icon, { name: c[3] }), h('span', null, T(c[1], c[2])), h('span', { className: 'ai-mono small muted' }, String(n))); }))))),
      h('div', { className: 'mag-grid two' },
        h('section', { className: 'ai-card mag-sec' }, h('h2', { className: 'card-h' }, T('اشترك في المجلة', 'Subscribe')), h('p', { className: 'muted', style: { marginTop: 0 } }, T('هيوصلك إيميل أول ما كل عدد ينزل. هنبعتلك إيميل تأكيد الأول، وتقدر تلغي في أي وقت.', 'Get an email when each issue is out. We send a confirmation email first, and you can unsubscribe any time.')),
          sent ? h(Notice, { tone: 'good', icon: 'mail' }, T('بعتنالك إيميل تأكيد. افتحه واضغط على الرابط علشان الاشتراك يتفعّل.', 'We sent a confirmation email. Open it and click the link to activate your subscription.')) :
          h('form', { className: 'sub-form', onSubmit: function (e) { e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email)) { toast(T('اكتب إيميل صحيح', 'Enter a valid email')); return; } st.mag.subs.pending++; st.mag.subs.total++; emit(); setSent(true); } },
            h('input', { className: 'ai-input', type: 'email', dir: 'ltr', 'aria-label': T('الإيميل', 'Email'), placeholder: 'name@example.com', value: email, onChange: function (e) { setEmail(e.target.value); } }), h(A.Button, { type: 'submit', icon: 'send' }, T('اشتراك', 'Subscribe')))),
        h('section', { className: 'ai-card mag-sec submit-cta' }, h(A.Icon, { name: 'file-pen' }), h('div', null, h('h2', { className: 'card-h' }, T('عندك مقال أو بحث؟', 'Have an article or study?')), h('p', { className: 'muted', style: { margin: 0 } }, T('ابعته من غير حساب، وهتاخد رقم متابعة وإيميل بكل تحديث.', 'Send it without an account; you get a tracking number and an email at each update.'))), h(A.Button, { icon: 'send', onClick: function () { go('mag-submit'); } }, T('أرسل مقالاً', 'Submit an article')))));
  }
  function MagIssues() {
    var st = useStore();
    var y = useState('all'), year = y[0], setYear = y[1];
    var pub = st.mag.issues.filter(function (i) { return i.status === 'published' && (year === 'all' || i.id.slice(0, 4) === year); });
    return h(MagShell, { active: 'mag-issues' },
      h('div', { className: 'pub-head enter' }, h('div', null, h('span', { className: 'pub-inst' }, 'AIAETAR Hospitality & Management Review'), h('h1', null, T('مكتبة الأعداد الشهرية', 'Monthly issue library')), h('p', null, T('الأرشيف كامل، ومفيش عدد بيتشال.', 'The full archive; no issue is ever removed.')))),
      h('div', { className: 'tabs', role: 'group' }, [['all', T('كل السنين', 'All years')], ['2026', '2026']].map(function (x) { return h('button', { key: x[0], type: 'button', className: 'tab', 'aria-pressed': year === x[0], onClick: function () { setYear(x[0]); } }, x[1]); })),
      h('div', { className: 'issue-grid enter' }, pub.map(function (i) { return h('div', { key: i.id, className: 'issue-tile' }, h('a', { href: '#mag-issue-' + i.id, 'aria-label': issueLabel(i) }, h(MagCover, { issue: i })), h('b', null, issueLabel(i)), h('span', { className: 'small muted' }, P(i.title)),
        h('div', { className: 'ai-row' }, h(A.Button, { size: 'sm', icon: 'book-open-text', onClick: function () { go('mag-read-' + i.id); } }, T('قراءة', 'Read')), h(A.Button, { size: 'sm', variant: 'outline', icon: 'download', onClick: function () { track(i, 'downloads'); emit(); toast(T('في النسخة الفعلية الـ PDF بيتحمل', 'In the real system the PDF downloads')); } }, 'PDF'))); })));
  }
  function MagIssue(p) {
    var st = useStore();
    var i = magIssue(p.id);
    if (!i || i.status !== 'published') return h(MagShell, { active: 'mag-issues' }, h(Card, { title: T('العدد ده مش متاح', 'This issue is not available') }, linkBtn(T('مكتبة الأعداد', 'Issue library'), 'mag-issues', 'navy')));
    var arts = st.mag.articles.filter(function (a) { return a.issue === i.id; }).sort(function (a, b) { return a.page - b.page; });
    return h(MagShell, { active: 'mag-issues' },
      h('div', { className: 'issue-page enter' },
        h('div', { className: 'ip-cover' }, h(MagCover, { issue: i })),
        h('div', { className: 'stack' }, h('span', { className: 'pub-inst' }, issueLabel(i)), h('h1', { className: 'ip-h' }, P(i.title)),
          h('div', { className: 'ai-row' }, h(A.Button, { size: 'lg', icon: 'book-open-text', onClick: function () { go('mag-read-' + i.id); } }, T('قراءة مباشرة', 'Read online')), h(A.Button, { size: 'lg', variant: 'outline', icon: 'download', onClick: function () { track(i, 'downloads'); emit(); toast(T('في النسخة الفعلية الـ PDF بيتحمل', 'In the real system the PDF downloads')); } }, T('تحميل PDF', 'Download PDF')), h(A.Button, { size: 'lg', variant: 'outline', icon: 'printer', onClick: function () { track(i, 'prints'); emit(); toast(T('الطباعة بتبعت الـ PDF الأصلي للطابعة', 'Printing sends the original PDF to the printer')); } }, T('طباعة', 'Print'))),
          h('section', { className: 'ai-card' }, h('h2', { className: 'card-h' }, T('محتويات العدد', 'In this issue')),
            h('ol', { className: 'toc' }, [{ t: T('افتتاحية العدد', 'Editorial'), p: 2 }].concat(arts.map(function (a) { return { t: P(a.title), p: a.page, slug: a.slug }; })).map(function (x, k) { return h('li', { key: k }, h('span', { className: 'toc-n ai-mono' }, String(k + 1)), x.slug ? h('a', { href: '#mag-art-' + x.slug }, x.t) : h('span', null, x.t), h('button', { type: 'button', className: 'toc-p ai-mono', onClick: function () { window.__magPage = x.p; go('mag-read-' + i.id); }, 'aria-label': T('افتح صفحة ', 'Open page ') + x.p }, x.p)); }))))),
      arts.length ? h('div', { className: 'art-list cols' }, arts.map(function (a) { return h(ArtCard, { key: a.id, a: a }); })) : null);
  }
  function MagArticle(p) {
    var st = useStore();
    var a = magArt(p.slug);
    if (!a || a.status !== 'published') return h(MagShell, { active: 'mag' }, h(Card, { title: T('المقال مش متاح', 'Article not available') }, linkBtn(T('المجلة', 'Magazine'), 'mag', 'navy')));
    var i = magIssue(a.issue);
    var more = st.mag.articles.filter(function (x) { return x.status === 'published' && x.id !== a.id; }).slice(0, 3);
    return h(MagShell, { active: 'mag' },
      h('article', { className: 'article enter', lang: a.lang, dir: a.lang === 'en' ? 'ltr' : 'rtl' },
        h('span', { className: 'art-cat' }, h(A.Icon, { name: magCat(a.cat)[3] }), T(magCat(a.cat)[1], magCat(a.cat)[2])),
        h('h1', null, a.lang === 'en' ? a.title.en : a.title.ar), h('div', { className: 'art-meta' }, h('b', null, P(a.author)), ' · ', h('span', null, issueLabel(i)), ' · ', h('span', null, T('صفحة ', 'Page ') + a.page)),
        h('img', { className: 'art-hero', src: a.img, alt: '' }),
        a.body.map(function (x, k) { return h('p', { key: k }, x); }),
        h('div', { className: 'ai-row' }, h(A.Button, { icon: 'book-open-text', onClick: function () { window.__magPage = a.page; go('mag-read-' + i.id); } }, T('اقرأ في العدد (صفحة ' + a.page + ')', 'Read in the issue (page ' + a.page + ')')), h(A.Button, { variant: 'outline', icon: 'share-2', onClick: function () { copy('https://aiaetar.com/magazine/articles/' + a.slug); } }, T('مشاركة', 'Share')))),
      h('section', { className: 'ai-card mag-sec' }, h('h2', { className: 'card-h' }, T('مقالات تانية', 'More articles')), h('div', { className: 'art-list cols' }, more.map(function (x) { return h(ArtCard, { key: x.id, a: x }); }))));
  }
  function MagSubmit() {
    var st = useStore();
    var f = useState({ name: '', email: '', title: '', cat: 'tourism', abstract: '', file: null, agree: false }), form = f[0], setForm = f[1];
    var er = useState({}), errs = er[0], setErrs = er[1];
    var dn = useState(null), done = dn[0], setDone = dn[1];
    var hm = useState(false), human = hm[0], setHuman = hm[1];
    var inp = useRef(null);
    function upd(k, v) { var o = Object.assign({}, form); o[k] = v; setForm(o); }
    function submit(e) { e.preventDefault(); var x = {};
      if (!form.name.trim()) x.name = T('الاسم مطلوب', 'Name is required'); if (!/^\S+@\S+\.\S+$/.test(form.email)) x.email = T('اكتب إيميل صحيح', 'Enter a valid email'); if (!form.title.trim()) x.title = T('العنوان مطلوب', 'Title is required');
      if (!form.file) x.file = T('ارفع ملف المقال', 'Upload the article file'); if (!form.agree) x.agree = T('لازم توافق على سياسة النشر', 'You must accept the publishing policy'); if (!human) x.human = T('أكّد إنك مش روبوت', 'Confirm you are human');
      setErrs(x); if (Object.keys(x).length) return;
      var trk = 'MAG-2026-' + pad(st.mag.articles.length + 1, 4);
      st.mag.articles.unshift({ id: 'n' + (++seq), slug: 'sub-' + seq, track: trk, lang: 'ar', title: txt(form.title, form.title), author: txt(form.name, form.name), email: form.email, cat: form.cat, status: 'submitted', file: form.file, at: now(), excerpt: txt(form.abstract, form.abstract) });
      st.inbox.unshift({ id: 'in' + (++seq), kind: 'article', from: txt(form.name, form.name), email: form.email, subject: txt('مقال: ' + form.title, 'Article: ' + form.title), body: txt(trk + ' · ' + T(magCat(form.cat)[1], magCat(form.cat)[2]), trk), at: now(), status: 'new' });
      emit(); setDone(trk); }
    function fe(k, l, type) { return h('div', { className: 'ai-field' + (errs[k] ? ' ai-field-error' : '') }, h('label', { className: 'ai-field-label', htmlFor: 'ms-' + k }, l, h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*')), h('input', { id: 'ms-' + k, className: 'ai-input', type: type || 'text', dir: type === 'email' ? 'ltr' : undefined, value: form[k], onChange: function (e) { upd(k, e.target.value); } }), errs[k] ? h('div', { className: 'ai-field-hint' }, errs[k]) : null); }
    return h(MagShell, { active: 'mag-submit' },
      h('div', { className: 'pub-head enter' }, h('div', null, h('span', { className: 'pub-inst' }, 'AIAETAR Hospitality & Management Review'), h('h1', null, T('أرسل مقالاً أو بحثاً', 'Submit an article or study')), h('p', null, T('من غير حساب. هتاخد رقم متابعة، وهيوصلك إيميل بكل تغيير في حالة المقال.', 'No account needed. You get a tracking number and an email at every status change.')))),
      done ? h(Card, { enter: true }, h('div', { className: 'success' }, h('div', { className: 'big' }, h(A.Icon, { name: 'circle-check' })), h('h2', { className: 'card-h', style: { margin: 0 } }, T('وصل مقالك', 'Your article arrived')), h('p', { style: { margin: 0 } }, T('رقم المتابعة: ', 'Tracking number: '), h('b', { className: 'ai-mono' }, done)), h('p', { className: 'muted', style: { margin: 0 } }, T('بعتنالك إيميل فيه رابط خاص لمتابعة الحالة ورفع نسخة معدّلة لو اتطلب.', 'We emailed you a private link to follow the status and upload a revision if asked.')))) :
      h('form', { className: 'ai-card form-grid enter', onSubmit: submit, noValidate: true },
        fe('name', T('الاسم الكامل', 'Full name')), fe('email', T('البريد الإلكتروني', 'Email'), 'email'), fe('title', T('عنوان المقال', 'Article title')),
        h('div', { className: 'ai-field' }, h('label', { className: 'ai-field-label', htmlFor: 'ms-cat' }, T('التصنيف', 'Category')), h(A.Select, { id: 'ms-cat', value: form.cat, options: MAG_CATS.map(function (c) { return { value: c[0], label: T(c[1], c[2]) }; }), onChange: function (e) { upd('cat', e.target.value); } })),
        h('div', { className: 'ai-field', style: { gridColumn: '1 / -1' } }, h('label', { className: 'ai-field-label', htmlFor: 'ms-abs' }, T('ملخص قصير', 'Short abstract')), h('textarea', { id: 'ms-abs', className: 'ai-textarea', value: form.abstract, onChange: function (e) { upd('abstract', e.target.value); } })),
        h('div', { className: 'ai-field' + (errs.file ? ' ai-field-error' : ''), style: { gridColumn: '1 / -1' } }, h('span', { className: 'ai-field-label' }, T('ملف المقال', 'Article file'), h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*')),
          h('div', { className: 'att-row' }, h('input', { ref: inp, type: 'file', hidden: true, accept: '.doc,.docx,.pdf', onChange: function (e) { var fl = e.target.files[0]; upd('file', fl ? fl.name : 'article.docx'); } }), h(A.Button, { size: 'sm', variant: 'outline', icon: 'upload', type: 'button', onClick: function () { inp.current && inp.current.click(); } }, T('رفع ملف', 'Upload file')), form.file ? h('span', { className: 'ai-mono small' }, form.file) : h(A.Button, { size: 'sm', variant: 'ghost', type: 'button', onClick: function () { upd('file', 'article-draft.docx'); } }, T('ملف تجريبي', 'Sample file'))),
          h('div', { className: 'ai-field-hint' }, errs.file || 'Word · PDF · 20MB')),
        h('label', { className: 'ack' + (errs.agree ? ' err' : ''), style: { gridColumn: '1 / -1' } }, h('input', { type: 'checkbox', checked: form.agree, onChange: function (e) { upd('agree', e.target.checked); } }), h('span', null, T('أوافق على سياسة النشر، وإن المقال أصلي ومش منشور قبل كده، وعلى حفظ بياناتي لغرض النشر.', 'I accept the publishing policy, confirm the article is original and unpublished, and agree to my data being kept for publishing.'))),
        h('label', { className: 'turnstile', style: { gridColumn: '1 / -1' } }, h('input', { type: 'checkbox', checked: human, onChange: function (e) { setHuman(e.target.checked); } }), T('أنا مش روبوت', 'I am human'), h('small', null, 'Cloudflare Turnstile')),
        Object.keys(errs).length ? h('div', { className: 'ai-field-hint', style: { gridColumn: '1 / -1', color: 'var(--status-revoked)' } }, errs.agree || errs.human || T('راجع الحقول المطلوبة', 'Check the required fields')) : null,
        h('div', { style: { gridColumn: '1 / -1' } }, h(A.Button, { size: 'lg', type: 'submit', icon: 'send' }, T('إرسال الطلب', 'Send')))));
  }

  // ── the reader: right-to-left page turning, TOC, thumbnails, zoom, full screen, search, page links ──
  function issuePages(i) {
    var arts = store.mag.articles.filter(function (a) { return a.issue === i.id; }).sort(function (a, b) { return a.page - b.page; });
    var pages = [{ kind: 'cover' }, { kind: 'toc', arts: arts }];
    var fill = [{ kind: 'news', t: 'أخبار المعهد', body: ['إطلاق منصة الشهادات الإلكترونية والتحقق بالـ QR.', 'بادجات التأهيل للمنشآت بصلاحية سنة وصفحة تحقق.', 'دفعات جديدة لبرامج الجودة وسلامة الغذاء.'] }, { kind: 'ad', t: 'برامج الشهر', img: PRG_IMG + 'PRG-DIP-004.jpg' }];
    arts.forEach(function (a) { while (pages.length + 1 < a.page) pages.push(fill[pages.length % 2]); pages.push({ kind: 'opener', a: a }); pages.push({ kind: 'text', a: a }); });
    while (pages.length < Math.min(i.pages, 12) - 1) pages.push(fill[pages.length % 2]);
    if (pages.length % 2) pages.push({ kind: 'notes' });
    pages.push({ kind: 'back' });
    return pages;
  }
  function pageText(pg) { return pg.kind === 'opener' ? P(pg.a.title) + ' ' + P(pg.a.excerpt) : pg.kind === 'text' ? pg.a.body.join(' ') : pg.kind === 'news' ? pg.t + ' ' + pg.body.join(' ') : pg.kind === 'toc' ? 'المحتويات ' + pg.arts.map(function (a) { return a.title.ar; }).join(' ') : pg.kind === 'ad' ? pg.t : ''; }
  function MagPage(p) {
    var pg = p.page, i = p.issue, n = p.n;
    var foot = n > 1 ? h('div', { className: 'pg-foot' }, h('span', null, 'AIAETAR Review · ' + issueLabel(i)), h('b', { className: 'ai-mono' }, String(n))) : null;
    var body;
    if (pg.kind === 'cover') return h('div', { className: 'mpage cover-page' }, h(MagCover, { issue: i }));
    if (pg.kind === 'back') body = h('div', { className: 'pg-back' }, h('img', { src: SEAL, alt: '' }), h('b', null, 'AIAETAR'), h('span', null, INST_AR), h('span', { className: 'ai-mono' }, 'aiaetar.com/magazine'));
    else if (pg.kind === 'toc') body = h('div', { className: 'pg-toc' }, h('h3', null, 'المحتويات'), h('div', { className: 'pg-ed' }, h('b', null, 'افتتاحية العدد'), h('p', null, 'في عدد ' + P(i.title) + ' بنجمع خبرات عملية من منشآت مصرية وعربية، بلغة قريبة من شغل الفرق اليومي.')), h('ol', null, pg.arts.map(function (a) { return h('li', { key: a.id }, h('span', null, a.title.ar), h('b', { className: 'ai-mono' }, String(a.page))); })));
    else if (pg.kind === 'opener') body = h('div', { className: 'pg-open' }, h('img', { src: pg.a.img, alt: '' }), h('span', { className: 'pg-cat' }, magCat(pg.a.cat)[1]), h('h3', { dir: pg.a.lang === 'en' ? 'ltr' : 'rtl' }, pg.a.lang === 'en' ? pg.a.title.en : pg.a.title.ar), h('p', { className: 'pg-by' }, pg.a.lang === 'en' ? pg.a.author.en : pg.a.author.ar), h('p', { dir: pg.a.lang === 'en' ? 'ltr' : 'rtl' }, pg.a.lang === 'en' ? pg.a.excerpt.en : pg.a.excerpt.ar));
    else if (pg.kind === 'text') body = h('div', { className: 'pg-text', dir: pg.a.lang === 'en' ? 'ltr' : 'rtl' }, pg.a.body.map(function (x, k) { return h('p', { key: k }, x); }), h('p', { className: 'pg-end' }, '■'));
    else if (pg.kind === 'news') body = h('div', { className: 'pg-news' }, h('h3', null, pg.t), h('ul', null, pg.body.map(function (x, k) { return h('li', { key: k }, x); })));
    else if (pg.kind === 'ad') body = h('div', { className: 'pg-ad' }, h('img', { src: pg.img, alt: '' }), h('b', null, pg.t), h('span', null, 'سجّل من صفحة البرنامج على aiaetar.com'));
    else body = h('div', { className: 'pg-notes' }, h('span', null, 'ملاحظات'));
    return h('div', { className: 'mpage' }, body, foot);
  }
  function MagReader(p) {
    var st = useStore();
    var i = magIssue(p.id);
    var pages = useMemo(function () { return i ? issuePages(i) : []; }, [p.id]);
    var start = window.__magPage || (function () { var m = /p=(\d+)/.exec(location.hash); return m ? +m[1] : 1; })(); window.__magPage = null;
    var narrow = typeof window !== 'undefined' && window.innerWidth < 820;
    function spreadOf(n) { return narrow ? n - 1 : (n <= 1 ? 0 : Math.floor(n / 2) * 2 - 1); }
    var sp = useState(spreadOf(Math.min(start, pages.length))), at = sp[0], setAt = sp[1];
    var fl = useState(null), flip = fl[0], setFlip = fl[1];
    var zm = useState(1), zoom = zm[0], setZoom = zm[1];
    var pn = useState(narrow ? null : 'toc'), panel = pn[0], setPanel = pn[1];
    var qq = useState(''), q = qq[0], setQ = qq[1];
    var wrap = useRef(null);
    useEffect(function () { if (i) track(i, 'views'); }, [p.id]);
    useEffect(function () { function k(e) { if (e.key === 'ArrowLeft') next(); else if (e.key === 'ArrowRight') prev(); } document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); }; });
    if (!i) return h(MagShell, { active: 'mag-issues' }, h(Card, { title: T('العدد مش موجود', 'Issue not found') }));
    var step = narrow ? 1 : (at === 0 ? 1 : 2);
    var right = narrow ? pages[at] : (at === 0 ? null : pages[at]);
    var left = narrow ? null : (at === 0 ? pages[0] : pages[at + 1]);
    var nRight = at + 1, nLeft = at === 0 ? 1 : at + 2;
    function goTo(n) { setFlip(null); setAt(spreadOf(Math.max(1, Math.min(n, pages.length)))); }
    function next() { if (flip || at + step >= pages.length) return; setFlip('next'); setTimeout(function () { setAt(at + step); setFlip(null); }, 620); }
    function prev() { if (flip || at === 0) return; setFlip('prev'); setTimeout(function () { setAt(Math.max(0, at - (narrow ? 1 : at === 1 ? 1 : 2))); setFlip(null); }, 620); }
    function full() { var el = wrap.current; if (!document.fullscreenElement && el && el.requestFullscreen) el.requestFullscreen().catch(function () {}); else if (document.exitFullscreen) document.exitFullscreen().catch(function () {}); }
    var results = q.trim().length > 1 ? pages.map(function (pg, k) { var tx = pageText(pg), at2 = normName(tx).indexOf(normName(q)); return at2 === -1 ? null : { n: k + 1, snip: tx.slice(Math.max(0, at2 - 24), at2 + 48) }; }).filter(Boolean) : [];
    var arts = pages.filter(function (pg) { return pg.kind === 'opener'; });
    var link = 'https://aiaetar.com/magazine/issues/' + i.id + '/read#p=' + (at === 0 ? 1 : nRight);
    var nextRight = pages[at + step], nextLeft = narrow ? null : pages[at + step + 1], prevLeft = at > 0 ? pages[at - 1] : null, prevRight = narrow ? pages[at - 1] : (at > 1 ? pages[at - 2] : null);
    return h('div', { className: 'reader' + (narrow ? ' narrow' : ''), ref: wrap, dir: 'rtl' },
      h('div', { className: 'rd-bar', dir: en() ? 'ltr' : 'rtl' },
        h('a', { className: 'rd-back', href: '#mag-issue-' + i.id }, h(A.Icon, { name: en() ? 'chevron-left' : 'chevron-right' }), h('span', null, issueLabel(i))),
        h('span', { className: 'rd-pg ai-mono' }, narrow ? nRight : at === 0 ? '1' : (left ? nRight + '–' + nLeft : nRight), ' / ', pages.length),
        h('div', { className: 'rd-tools' },
          [['toc', 'book-open', T('المحتويات', 'Contents')], ['thumbs', 'layout-grid', T('الصفحات', 'Pages')], ['search', 'search', T('بحث في العدد', 'Search the issue')]].map(function (x) { return h('button', { key: x[0], type: 'button', className: 'rd-btn', 'aria-pressed': panel === x[0], title: x[2], 'aria-label': x[2], onClick: function () { setPanel(panel === x[0] ? null : x[0]); } }, h(A.Icon, { name: x[1] })); }),
          h('button', { type: 'button', className: 'rd-btn', title: T('تصغير', 'Zoom out'), 'aria-label': T('تصغير', 'Zoom out'), disabled: zoom <= 1, onClick: function () { setZoom(Math.max(1, zoom - .25)); } }, h(A.Icon, { name: 'zoom-out' })),
          h('span', { className: 'ai-mono small rd-z' }, Math.round(zoom * 100) + '%'),
          h('button', { type: 'button', className: 'rd-btn', title: T('تكبير', 'Zoom in'), 'aria-label': T('تكبير', 'Zoom in'), disabled: zoom >= 2, onClick: function () { setZoom(Math.min(2, zoom + .25)); } }, h(A.Icon, { name: 'zoom-in' })),
          h('button', { type: 'button', className: 'rd-btn', title: T('ملء الشاشة', 'Full screen'), 'aria-label': T('ملء الشاشة', 'Full screen'), onClick: full }, h(A.Icon, { name: 'maximize' })),
          h('button', { type: 'button', className: 'rd-btn', title: T('مشاركة الصفحة', 'Share this page'), 'aria-label': T('مشاركة الصفحة', 'Share this page'), onClick: function () { copy(link); } }, h(A.Icon, { name: 'share-2' })),
          h('button', { type: 'button', className: 'rd-btn', title: T('تحميل PDF', 'Download PDF'), 'aria-label': T('تحميل PDF', 'Download PDF'), onClick: function () { track(i, 'downloads'); emit(); toast(T('في النسخة الفعلية الـ PDF بيتحمل', 'In the real system the PDF downloads')); } }, h(A.Icon, { name: 'download' })),
          h('button', { type: 'button', className: 'rd-btn', title: T('طباعة', 'Print'), 'aria-label': T('طباعة', 'Print'), onClick: function () { track(i, 'prints'); emit(); toast(T('الطباعة بتبعت الـ PDF الأصلي للطابعة', 'Printing sends the original PDF to the printer')); } }, h(A.Icon, { name: 'printer' })))),
      h('div', { className: 'rd-body' },
        panel ? h('aside', { className: 'rd-panel', dir: en() ? 'ltr' : 'rtl' },
          panel === 'toc' ? h('div', null, h('b', null, T('المحتويات', 'Contents')), h('ol', { className: 'rd-toc' }, [h('li', { key: 'c' }, h('button', { type: 'button', onClick: function () { goTo(1); } }, h('span', null, T('الغلاف', 'Cover')), h('b', { className: 'ai-mono' }, '1'))), h('li', { key: 't' }, h('button', { type: 'button', onClick: function () { goTo(2); } }, h('span', null, T('المحتويات والافتتاحية', 'Contents & editorial')), h('b', { className: 'ai-mono' }, '2')))].concat(arts.map(function (pg) { var n = pages.indexOf(pg) + 1; return h('li', { key: pg.a.id }, h('button', { type: 'button', onClick: function () { goTo(n); } }, h('span', null, P(pg.a.title)), h('b', { className: 'ai-mono' }, String(n)))); })))) :
          panel === 'thumbs' ? h('div', { className: 'rd-thumbs' }, pages.map(function (pg, k) { return h('button', { key: k, type: 'button', className: 'rd-th' + (k + 1 === nRight || (!narrow && k + 1 === nLeft) ? ' on' : ''), onClick: function () { goTo(k + 1); }, 'aria-label': T('صفحة ', 'Page ') + (k + 1) }, h('div', { className: 'th-scale' }, h(MagPage, { page: pg, issue: i, n: k + 1 })), h('span', { className: 'ai-mono' }, String(k + 1))); })) :
          h('div', null, h('input', { className: 'ai-input', autoFocus: true, placeholder: T('ابحث في نص العدد', 'Search the issue text'), value: q, onChange: function (e) { setQ(e.target.value); } }), h('div', { className: 'small muted', style: { margin: '8px 0' } }, q.trim().length > 1 ? results.length + T(' نتيجة', ' result(s)') : T('اكتب حرفين على الأقل', 'Type at least two letters')),
            h('ol', { className: 'rd-toc' }, results.map(function (r) { return h('li', { key: r.n }, h('button', { type: 'button', onClick: function () { goTo(r.n); } }, h('span', null, '…' + r.snip + '…'), h('b', { className: 'ai-mono' }, String(r.n)))); })))) : null,
        h('div', { className: 'rd-stage' },
          h('button', { type: 'button', className: 'rd-nav rd-prev', onClick: prev, disabled: at === 0, 'aria-label': T('الصفحة السابقة', 'Previous page') }, h(A.Icon, { name: 'chevron-right' })),
          h('div', { className: 'rd-scroll' }, h('div', { className: 'book' + (narrow ? ' single' : '') + (at === 0 && !narrow ? ' closed' : '') + (flip ? ' flip-' + flip : ''), style: { transform: 'scale(' + zoom + ')' } },
            narrow ? h('div', { className: 'leaf-one' }, h(MagPage, { page: flip === 'next' ? nextRight : flip === 'prev' ? prevRight : right, issue: i, n: flip === 'next' ? at + 2 : flip === 'prev' ? at : nRight })) : null,
            !narrow && (flip === 'prev' ? prevRight : right) ? h('div', { className: 'leaf-r' }, h(MagPage, { page: flip === 'prev' ? prevRight : right, issue: i, n: flip === 'prev' ? at - 1 : nRight })) : null,
            !narrow && (flip === 'next' ? nextLeft : left) ? h('div', { className: 'leaf-l' }, h(MagPage, { page: flip === 'next' ? nextLeft : left, issue: i, n: flip === 'next' ? at + step + 2 : nLeft })) : null,
            flip === 'next' ? h('div', { className: 'turn turn-next' + (narrow ? ' single' : '') }, h('div', { className: 'face front' }, h(MagPage, { page: narrow ? right : left, issue: i, n: narrow ? nRight : nLeft })), h('div', { className: 'face back' }, !narrow && nextRight ? h(MagPage, { page: nextRight, issue: i, n: at + step + 1 }) : null)) : null,
            flip === 'prev' ? h('div', { className: 'turn turn-prev' + (narrow ? ' single' : '') }, h('div', { className: 'face front' }, h(MagPage, { page: right, issue: i, n: nRight })), h('div', { className: 'face back' }, !narrow && prevLeft ? h(MagPage, { page: prevLeft, issue: i, n: at }) : null)) : null)),
          h('button', { type: 'button', className: 'rd-nav rd-next', onClick: next, disabled: at + step >= pages.length, 'aria-label': T('الصفحة التالية', 'Next page') }, h(A.Icon, { name: 'chevron-left' })))));
  }

  // ── magazine back office ──
  function MagazineAdmin() {
    var st = useStore();
    var tb = useState('issues'), tab = tb[0], setTab = tb[1];
    var rj = useState(null), dlg = rj[0], setDlg = rj[1];
    var sc = useState(null), sched = sc[0], setSched = sc[1];
    var chief = canPublishMag();
    function art(id) { return st.mag.articles.filter(function (a) { return a.id === id; })[0]; }
    function setStatus(a, s, note) { a.status = s; if (note) a.note = txt(note, note); log('edit', txt('مقال ' + a.track + ': ' + MAG_STAT[s][0], 'Article ' + a.track + ': ' + MAG_STAT[s][1]), note ? txt(note, note) : undefined); emit(); toast(T('اتغيّرت الحالة واتبعت إيميل للكاتب', 'Status changed; the author was emailed')); }
    var pipeline = ['submitted', 'review', 'changes', 'accepted', 'scheduled', 'published', 'rejected'];
    var head = h(PageHead, { title: sectionName('magazine'), sub: T('AIAETAR Hospitality & Management Review · عدد شهري ثنائي اللغة، مجاني للقراءة والتحميل والطباعة.', 'AIAETAR Hospitality & Management Review · a monthly bilingual issue, free to read, download and print.'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('magazine')]] },
      h(A.Button, { variant: 'outline', icon: 'globe', onClick: function () { go('mag'); } }, T('صفحة المجلة العامة', 'Public magazine page')), h(A.Button, { icon: 'plus', onClick: function () { go('mag-ed-new'); } }, T('عدد جديد', 'New issue')));
    var tabs = [['issues', T('الأعداد', 'Issues'), 'newspaper'], ['articles', T('المقالات والإرسالات', 'Articles & submissions'), 'file-pen'], ['subs', T('المشتركين', 'Subscribers'), 'mail'], ['stats', T('إحصائيات القراءة', 'Readership'), 'chart-column']];
    var body;
    if (tab === 'issues') body = h('div', { className: 'issue-grid admin' }, st.mag.issues.map(function (i) {
      return h('div', { key: i.id, className: 'issue-tile' }, h('a', { href: '#mag-ed-' + i.id }, h(MagCover, { issue: i, small: true })), h('b', null, issueLabel(i)), h('span', { className: 'small muted' }, P(i.title)),
        h('div', { className: 'ai-row', style: { gap: 6 } }, i.status === 'published' ? h('span', { className: 'ai-badge ai-badge-valid' }, T('منشور', 'Published')) : i.status === 'scheduled' ? h('span', { className: 'ai-badge ai-badge-pending' }, T('مجدول ', 'Scheduled ') + i.publishAt) : h('span', { className: 'ai-badge ai-badge-draft' }, T('مسودة', 'Draft'))),
        i.status === 'published' ? h('span', { className: 'small muted ai-mono' }, i.views.toLocaleString('en-US') + T(' مشاهدة · ', ' views · ') + i.downloads + T(' تحميل', ' downloads')) : null); }));
    else if (tab === 'articles') body = h(React.Fragment, null,
      h('div', { className: 'pipe' }, pipeline.map(function (s) { var n = st.mag.articles.filter(function (a) { return a.status === s; }).length; return h('div', { key: s, className: 'pipe-step' }, h('span', { className: 'ai-badge ai-badge-' + MAG_STAT[s][2] }, T(MAG_STAT[s][0], MAG_STAT[s][1])), h('b', { className: 'ai-mono' }, String(n))); })),
      h(A.DataTable, { key: 'a' + st.lang + st.mag.articles.length, title: T('المقالات', 'Articles'), pageSize: 8,
        columns: [{ key: 'track', label: T('رقم المتابعة', 'Tracking no.'), mono: true }, { key: 'title', label: T('العنوان', 'Title') }, { key: 'author', label: T('الكاتب', 'Author') }, { key: 'cat', label: T('التصنيف', 'Category'), filter: true }, { key: 'issue', label: T('العدد', 'Issue'), mono: true },
          { key: 's', label: T('الحالة', 'Status'), filter: true, filterValue: function (r) { return T(MAG_STAT[r.s][0], MAG_STAT[r.s][1]); }, render: function (r) { return h('span', { className: 'ai-badge ai-badge-' + MAG_STAT[r.s][2] }, T(MAG_STAT[r.s][0], MAG_STAT[r.s][1])); } }],
        rows: st.mag.articles.map(function (a) { return { id: a.id, track: a.track, title: P(a.title), author: P(a.author), cat: T(magCat(a.cat)[1], magCat(a.cat)[2]), issue: a.issue ? a.issue + ' · p' + a.page : '—', s: a.status }; }),
        renderDetail: function (r) { var a = art(r.id);
          return h('div', { className: 'stack' }, h(Detail, { items: [[T('الإيميل', 'Email'), a.email || '—', 1], [T('الملف', 'File'), a.file || (a.slug + '.docx'), 1], [T('وصل', 'Received'), a.at || '—', 1], a.note ? [T('ملاحظة التحرير', 'Editorial note'), P(a.note)] : null, [T('الملخص', 'Abstract'), P(a.excerpt) || '—']].filter(Boolean) }),
            h('div', { className: 'ai-row' },
              a.status === 'submitted' ? h(A.Button, { size: 'sm', icon: 'eye', onClick: function () { setStatus(a, 'review'); } }, T('بدء المراجعة', 'Start review')) : null,
              (a.status === 'review' || a.status === 'changes') && chief ? h(A.Button, { size: 'sm', icon: 'check', onClick: function () { setStatus(a, 'accepted'); } }, T('قبول', 'Accept')) : null,
              a.status === 'review' && chief ? h(A.Button, { size: 'sm', variant: 'outline', icon: 'pencil', onClick: function () { setDlg({ id: a.id, s: 'changes' }); } }, T('طلب تعديلات', 'Request changes')) : null,
              (a.status === 'review' || a.status === 'submitted') && chief ? h(A.Button, { size: 'sm', variant: 'outline', icon: 'ban', onClick: function () { setDlg({ id: a.id, s: 'rejected' }); } }, T('رفض', 'Reject')) : null,
              a.status === 'accepted' && chief ? h(A.Button, { size: 'sm', icon: 'calendar', onClick: function () { setSched(a.id); } }, T('جدولة في عدد', 'Schedule in an issue')) : null,
              a.status === 'published' ? linkBtn(T('صفحة المقال', 'Article page'), 'mag-art-' + a.slug, 'outline', 'globe') : null,
              !chief && (a.status === 'review' || a.status === 'accepted') ? h('span', { className: 'small muted' }, T('القرار لرئيس التحرير.', 'The decision belongs to the editor-in-chief.')) : null),
            sched === a.id ? h('div', { className: 'ai-row' }, st.mag.issues.filter(function (i) { return i.status !== 'published'; }).map(function (i) { return h(A.Button, { key: i.id, size: 'sm', variant: 'outline', onClick: function () { a.issue = i.id; a.page = 26; a.status = 'scheduled'; a.body = a.body || ['نص المقال بعد التحرير.']; a.img = a.img || MAG_IMG + 'm9.jpg'; setSched(null); setStatus(a, 'scheduled'); } }, issueLabel(i)); })) : null); } }));
    else if (tab === 'subs') body = h(React.Fragment, null,
      h('div', { className: 'kpi-grid' }, [[T('مشتركين', 'Subscribers'), st.mag.subs.total, 'mail'], [T('مؤكدين', 'Confirmed'), st.mag.subs.confirmed, 'circle-check'], [T('مستنيين تأكيد', 'Awaiting confirmation'), st.mag.subs.pending, 'hourglass'], [T('ألغوا الاشتراك', 'Unsubscribed'), st.mag.subs.unsub, 'ban']].map(function (k) { return h('div', { key: k[0], className: 'ai-card mini-kpi' }, h(A.Icon, { name: k[2] }), h('b', { className: 'ai-mono' }, k[1].toLocaleString('en-US')), h('span', null, k[0])); })),
      h(Notice, { icon: 'shield-check' }, T('الاشتراك بتأكيد مزدوج، وكل إيميل فيه رابط إلغاء. الإرسال بيمشي في الطابور وبيراعي حد إيميل المعهد اليومي. لو المشتركين زادوا هنحتاج مزوّد إرسال جماعي.', 'Double opt-in; every email has an unsubscribe link. Sending is queued within the institute email’s daily limit. A bulk email provider will be needed as the list grows.')));
    else body = h(React.Fragment, null,
      h('div', { className: 'kpi-grid' }, [[T('مشاهدات', 'Views'), st.mag.issues.reduce(function (a, i) { return a + i.views; }, 0), 'eye'], [T('تحميلات PDF', 'PDF downloads'), st.mag.issues.reduce(function (a, i) { return a + i.downloads; }, 0), 'download'], [T('طباعة', 'Prints'), st.mag.issues.reduce(function (a, i) { return a + i.prints; }, 0), 'printer'], [T('قراءات المقالات', 'Article reads'), st.mag.articles.reduce(function (a, x) { return a + (x.reads || 0); }, 0), 'file-text']].map(function (k) { return h('div', { key: k[0], className: 'ai-card mini-kpi' }, h(A.Icon, { name: k[2] }), h('b', { className: 'ai-mono' }, k[1].toLocaleString('en-US')), h('span', null, k[0])); })),
      h('div', { className: 'grid-2' },
        h(Card, { title: T('مشاهدات كل عدد', 'Views per issue') }, h('div', { className: 'hbars' }, st.mag.issues.filter(function (i) { return i.status === 'published'; }).map(function (i) { return h('div', { key: i.id, className: 'hbar' }, h('span', null, issueLabel(i)), h('i', { style: { width: (i.views / 4200 * 100) + '%' } }), h('b', { className: 'ai-mono' }, i.views.toLocaleString('en-US'))); }))),
        h(Card, { title: T('الأكثر قراءة', 'Most read') }, st.mag.articles.filter(function (a) { return a.reads; }).sort(function (a, b) { return b.reads - a.reads; }).slice(0, 5).map(function (a) { return h('div', { key: a.id, className: 'list-row' }, h('span', null, P(a.title)), h('b', { className: 'ai-mono' }, a.reads.toLocaleString('en-US'))); }),
          h('p', { className: 'small muted', style: { margin: '10px 0 0' } }, T('العدّ من السيرفر من غير كوكيز تتبّع. التفاصيل الإضافية من Google Analytics للي وافق على الكوكيز.', 'Server-side counts without tracking cookies. More detail from Google Analytics for visitors who accept cookies.')))));
    return h(React.Fragment, null, head,
      h('div', { className: 'tabs enter', role: 'tablist' }, tabs.map(function (x) { return h('button', { key: x[0], type: 'button', role: 'tab', className: 'tab', 'aria-selected': tab === x[0], onClick: function () { setTab(x[0]); } }, h(A.Icon, { name: x[2] }), x[1]); })),
      h('div', { className: 'enter stack' }, body),
      dlg ? h(ReasonDialog, { title: dlg.s === 'rejected' ? T('رفض المقال', 'Reject the article') : T('طلب تعديلات', 'Request changes'), body: T('الكاتب هيوصله إيميل بالملاحظة.', 'The author is emailed the note.'), tone: dlg.s === 'rejected' ? 'danger' : 'info', confirmLabel: dlg.s === 'rejected' ? T('رفض', 'Reject') : T('إرسال', 'Send'), onCancel: function () { setDlg(null); }, onConfirm: function (note) { var a = art(dlg.id); setDlg(null); setStatus(a, dlg.s, note); } }) : null);
  }
  function IssueEditor(p) {
    var st = useStore();
    var isNew = p.id === 'new';
    var base = isNew ? { id: '2027-01', n: 8, title: txt('', ''), cover: MAG_IMG + 'm5.jpg', pages: 0, status: 'draft', publishAt: '2027-01-01 09:00', views: 0, downloads: 0, prints: 0 } : magIssue(p.id);
    var f = useState({ ar: base.title.ar, en: base.title.en, when: base.publishAt.slice(0, 10), time: base.publishAt.slice(11) }), form = f[0], setForm = f[1];
    var pr = useState(isNew ? 'none' : 'done'), proc = pr[0], setProc = pr[1];
    var su = useStepUp();
    if (!base) return h(Card, { title: T('العدد مش موجود', 'Issue not found') });
    var arts = st.mag.articles.filter(function (a) { return a.issue === base.id; });
    var chief = canPublishMag();
    function save(status) {
      var i = isNew ? Object.assign({}, base) : base;
      i.title = txt(form.ar, form.en); i.publishAt = form.when + ' ' + form.time; i.pages = i.pages || 40; i.status = status;
      if (isNew) st.mag.issues.unshift(i);
      log('edit', txt((status === 'scheduled' ? 'جدولة ' : status === 'published' ? 'نشر ' : 'حفظ ') + 'العدد ' + i.id, (status === 'scheduled' ? 'Scheduled ' : status === 'published' ? 'Published ' : 'Saved ') + 'issue ' + i.id));
      emit(); toast(status === 'scheduled' ? T('اتجدول العدد، والإيميل هيروح للمشتركين وقت النشر', 'Scheduled; subscribers are emailed at publish time') : status === 'published' ? T('اتنشر العدد واتبعت للمشتركين', 'Published and sent to subscribers') : status === 'review' ? T('اتبعت لرئيس التحرير', 'Sent to the editor-in-chief') : T('اتحفظ', 'Saved')); go('s-magazine');
    }
    function upload() { setProc('working'); setTimeout(function () { setProc('done'); }, 1800); }
    var preview = Object.assign({}, base, { title: txt(form.ar || T('عنوان الغلاف', 'Cover title'), form.en || 'Cover title') });
    return h(React.Fragment, null,
      h(PageHead, { title: isNew ? T('عدد جديد', 'New issue') : issueLabel(base), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('magazine'), 's-magazine'], [isNew ? T('جديد', 'New') : base.id]] }),
      h('div', { className: 'split' },
        h('div', { className: 'stack' },
          h(Card, { title: T('بيانات العدد', 'Issue details'), enter: true }, h('div', { className: 'form-grid' },
            h(FormField, { sid: 'ie', f: { k: 'ar', l: T('موضوع الغلاف بالعربي', 'Cover topic (Arabic)'), req: 1 }, value: form.ar, onChange: function (v) { setForm(Object.assign({}, form, { ar: v })); } }),
            h(FormField, { sid: 'ie', f: { k: 'en', l: T('موضوع الغلاف بالإنجليزي', 'Cover topic (English)') }, value: form.en, onChange: function (v) { setForm(Object.assign({}, form, { en: v })); } }),
            h(FormField, { sid: 'ie', f: { k: 'when', l: T('تاريخ النشر', 'Publish date'), type: 'date' }, value: form.when, onChange: function (v) { setForm(Object.assign({}, form, { when: v })); } }),
            h(FormField, { sid: 'ie', f: { k: 'time', l: T('الساعة (القاهرة)', 'Time (Cairo)'), mono: 1 }, value: form.time, onChange: function (v) { setForm(Object.assign({}, form, { time: v })); } }))),
          h(Card, { title: T('ملف العدد PDF', 'Issue PDF') },
            proc === 'none' ? h('div', { className: 'drop', onClick: upload }, h('div', { className: 'ic' }, h(A.Icon, { name: 'upload' })), h('b', null, T('ارفع PDF العدد المصمم', 'Upload the designed issue PDF')), h('span', { className: 'small muted' }, T('بعد الرفع: الصفحات بتتحوّل صور للقارئ، والنص بيتسحب للبحث.', 'After upload: pages become images for the reader and the text is extracted for search.'))) :
            proc === 'working' ? h('div', null, h(Meter, { value: 64, tone: 'gold', label: T('جارٍ المعالجة', 'Processing') }), h('p', { className: 'small muted' }, T('تحويل الصفحات لصور WebP وسحب النص…', 'Converting pages to WebP and extracting text…'))) :
            h('div', { className: 'stack' }, h(Notice, { tone: 'good', icon: 'circle-check' }, h('span', { className: 'ai-mono' }, (base.pages || 40) + T(' صفحة', ' pages')), T(' · الصفحات اتحوّلت صور والنص اتسحب للبحث.', ' · pages converted and text extracted for search.')), h('div', { className: 'ai-row' }, h(A.Button, { size: 'sm', variant: 'outline', icon: 'upload', onClick: upload }, T('استبدال الملف', 'Replace file')), !isNew ? linkBtn(T('معاينة في القارئ', 'Preview in the reader'), 'mag-read-' + base.id, 'outline', 'book-open-text') : null))),
          h(Card, { title: T('مقالات العدد والفهرس', 'Articles & contents'), extra: h('span', { className: 'small muted ai-mono' }, String(arts.length)) },
            arts.length ? arts.map(function (a) { return h('div', { key: a.id, className: 'list-row' }, h('span', null, P(a.title)), h('span', { className: 'ai-mono small muted' }, T('صفحة ', 'p. ') + a.page)); }) : h('p', { className: 'muted', style: { margin: 0 } }, T('المقالات المقبولة بتتجدول في العدد من تبويب المقالات.', 'Accepted articles are scheduled into the issue from the Articles tab.'))),
          h('div', { className: 'panel-actions' }, linkBtn(T('رجوع', 'Back'), 's-magazine', 'ghost', null, 'md'),
            h(A.Button, { variant: 'outline', onClick: function () { save('draft'); } }, T('حفظ مسودة', 'Save draft')),
            chief ? h(A.Button, { icon: 'calendar', disabled: !form.ar || proc !== 'done', onClick: function () { su.ask(T('جدولة نشر العدد', 'Schedule the issue'), function () { save('scheduled'); }); } }, T('جدولة النشر', 'Schedule')) : h(A.Button, { icon: 'send', disabled: !form.ar || proc !== 'done', onClick: function () { save('review'); } }, T('إرسال لرئيس التحرير', 'Send to the editor-in-chief')),
            chief && !isNew && base.status !== 'published' ? h(A.Button, { variant: 'navy', icon: 'globe', disabled: proc !== 'done', onClick: function () { su.ask(T('نشر العدد الآن', 'Publish now'), function () { save('published'); }); } }, T('نشر الآن', 'Publish now')) : null)),
        h('div', { className: 'preview-pane' }, h('div', { className: 'lbl' }, h('span', null, T('الغلاف', 'Cover'))), h(MagCover, { issue: preview }))),
      su.el);
  }

  // ── website content (simple CMS) + email templates ──
  store.cms = [
    { id: 'about', kind: 'page', title: txt('من نحن', 'About us'), status: 'published', updated: '2026-11-10', body: txt('المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بيقدّم برامج تدريب وتأهيل ودعم فني للأفراد والمنشآت.', 'The American Institute of Applied Education for Tourism & Administrative Research offers training, qualification and technical support for individuals and facilities.') },
    { id: 'consulting', kind: 'page', title: txt('الاستشارات', 'Consulting'), status: 'published', updated: '2026-10-28', body: txt('تأهيل مؤسسي ونظم إدارة متكاملة وأدلة SOPs.', 'Organisational qualification, integrated management systems and SOP manuals.') },
    { id: 'privacy', kind: 'page', title: txt('سياسة الخصوصية', 'Privacy policy'), status: 'draft', updated: '2026-11-24', body: txt('طبقاً لقانون حماية البيانات الشخصية 151 لسنة 2020. (النص يراجعه محامي قبل النشر.)', 'Under the Personal Data Protection Law 151 of 2020. (A lawyer reviews the text before publishing.)') },
    { id: 'n1', kind: 'news', title: txt('إطلاق منصة الشهادات الإلكترونية', 'E-certificate platform launched'), status: 'published', updated: '2026-11-20', body: txt('أي جهة تقدر تتحقق من شهادات المعهد بالـ QR.', 'Any organisation can verify the institute’s certificates by QR.') },
    { id: 'n2', kind: 'news', title: txt('دفعة ديسمبر لبرنامج سلامة الغذاء', 'December food-safety cohort'), status: 'draft', updated: '2026-11-23', body: txt('التسجيل مفتوح من صفحة البرنامج.', 'Registration is open from the programme page.') },
    { id: 'r1', kind: 'resource', title: txt('دليل استخدام بادجات التأهيل', 'Qualification badges usage guide'), status: 'published', updated: '2026-11-05', body: txt('ملف PDF للتحميل.', 'A downloadable PDF.') }];
  var EMAILS = [['register', 'تأكيد التسجيل والدفع', 'Registration & payment', ['الاسم', 'البرنامج', 'الدفعة', 'المبلغ', 'رابط_رفع_الإيصال']], ['paid', 'تأكيد استلام الدفع', 'Payment received', ['الاسم', 'المبلغ', 'رقم_العملية']], ['reminder', 'تذكير بميعاد الدفعة', 'Cohort reminder', ['الاسم', 'البرنامج', 'الميعاد', 'المكان']], ['cert', 'الشهادة جاهزة', 'Certificate ready', ['الاسم_عربي', 'البرنامج', 'رقم_الشهادة', 'رابط_التحقق']], ['expiry', 'تذكير انتهاء الصلاحية', 'Expiry reminder', ['الاسم', 'رقم_الشهادة', 'تاريخ_الانتهاء']], ['lost', 'بدل فاقد', 'Replacement copy', ['الاسم', 'رابط_الشهادات']], ['digest', 'الملخص اليومي', 'Daily digest', ['عدد_المسودات', 'عدد_التحويلات']], ['security', 'تنبيه أمني', 'Security alert', ['الحدث', 'الوقت', 'الجهاز']], ['issue', 'عدد جديد من المجلة', 'New magazine issue', ['العدد', 'موضوع_الغلاف', 'رابط_العدد', 'رابط_الإلغاء']]];
  function ContentAdmin() {
    var st = useStore();
    var canEmail = st.role === 'ceo' || st.role === 'it';
    var tb = useState(st.role === 'it' ? 'emails' : 'pages'), tab = tb[0], setTab = tb[1];
    var ed = useState(null), edit = ed[0], setEdit = ed[1];
    var em = useState('cert'), emk = em[0], setEmk = em[1];
    var ebody = useState({}), bodies = ebody[0], setBodies = ebody[1];
    var e = EMAILS.filter(function (x) { return x[0] === emk; })[0];
    var defBody = 'السيد/ة {' + e[3][0] + '}،\n' + (emk === 'cert' ? 'يسعدنا إبلاغك بصدور شهادة إتمام برنامج «{البرنامج}» برقم {رقم_الشهادة}.\n[ عرض الشهادة ] → {رابط_التحقق}' : 'نص الرسالة مع المتغيرات: ' + e[3].map(function (v) { return '{' + v + '}'; }).join(' ')) + '\n\nDear {name_en}, …';
    var bodyTxt = bodies[emk] != null ? bodies[emk] : defBody;
    var unknown = (bodyTxt.match(/\{([^}]+)\}/g) || []).map(function (m) { return m.slice(1, -1); }).filter(function (v) { return e[3].indexOf(v) === -1 && v !== 'name_en'; });
    var tabs = [['pages', T('الصفحات', 'Pages')], ['news', T('الأخبار', 'News')], ['resource', T('الموارد', 'Resources')]].filter(function () { return st.role !== 'it'; }).concat(canEmail ? [['emails', T('قوالب الإيميل', 'Email templates')]] : []);
    var list = st.cms.filter(function (x) { return x.kind === (tab === 'pages' ? 'page' : tab); });
    return h(React.Fragment, null,
      h(PageHead, { title: sectionName('content'), sub: T('محتوى الموقع العام بالعربي والإنجليزي. البرامج والدفعات بتظهر أوتوماتيكياً من موديول البرامج.', 'Public site content in Arabic and English. Programmes and cohorts appear automatically from the programmes module.'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('content')]] }),
      h('div', { className: 'tabs enter', role: 'tablist' }, tabs.map(function (x) { return h('button', { key: x[0], type: 'button', role: 'tab', className: 'tab', 'aria-selected': tab === x[0], onClick: function () { setTab(x[0]); setEdit(null); } }, x[1]); })),
      tab !== 'emails' ? h('div', { className: 'grid-2' },
        h(A.DataTable, { key: tab + st.lang + st.cms.length, title: T('العناصر', 'Items'), pageSize: 8, onRowClick: function (r) { setEdit(r.id); },
          columns: [{ key: 'title', label: T('العنوان', 'Title') }, { key: 'updated', label: T('آخر تعديل', 'Updated'), mono: true }, { key: 's', label: T('الحالة', 'Status'), render: function (r) { return h('span', { className: 'ai-badge ai-badge-' + (r.s === 'published' ? 'valid' : 'draft') }, r.s === 'published' ? T('منشور', 'Published') : T('مسودة', 'Draft')); } }],
          rows: list.map(function (x) { return { id: x.id, title: P(x.title), updated: x.updated, s: x.status }; }) }),
        edit ? h(CmsEditor, { key: edit + st.lang, item: st.cms.filter(function (x) { return x.id === edit; })[0], onClose: function () { setEdit(null); } }) : h(Card, null, h('div', { className: 'empty' }, h(A.Icon, { name: 'file-pen' }), h('span', null, T('اختار عنصر علشان تعدّله بالعربي والإنجليزي.', 'Pick an item to edit it in Arabic and English.'))))) :
      h('div', { className: 'grid-2' },
        h(Card, { title: T('القوالب', 'Templates') }, EMAILS.map(function (x) { return h('button', { key: x[0], type: 'button', className: 'list-row as-btn' + (x[0] === emk ? ' on' : ''), onClick: function () { setEmk(x[0]); } }, h('span', null, T(x[1], x[2])), x[0] === emk ? h(A.Icon, { name: 'check' }) : null); })),
        h(Card, { title: T(e[1], e[2]), extra: h('span', { className: 'small muted' }, T('عربي وتحته إنجليزي', 'Arabic, then English')) },
          h('div', { className: 'ai-row', style: { marginBottom: 8 } }, e[3].map(function (v) { return h('button', { key: v, type: 'button', className: 'chip ai-mono', onClick: function () { var o = Object.assign({}, bodies); o[emk] = bodyTxt + ' {' + v + '}'; setBodies(o); } }, '{' + v + '}'); })),
          h('textarea', { className: 'ai-textarea', style: { minHeight: 180 }, value: bodyTxt, onChange: function (ev) { var o = Object.assign({}, bodies); o[emk] = ev.target.value; setBodies(o); }, 'aria-label': T('نص الرسالة', 'Message text') }),
          unknown.length ? h(Notice, { tone: 'bad', icon: 'triangle-alert' }, T('متغيرات مش معروفة ومش هيتحفظ: ', 'Unknown variables, cannot save: ') + unknown.map(function (v) { return '{' + v + '}'; }).join(' ')) : null,
          h('div', { className: 'email-prev' }, h('div', { className: 'ep-h' }, h('img', { src: SEAL, alt: '' }), h('b', null, 'AIAETAR')), h('div', { className: 'ep-b' }, bodyTxt.split('\n').map(function (l, k) { return h('p', { key: k }, l.replace(/\{([^}]+)\}/g, function (m, v) { return ({ 'الاسم_عربي': 'سارة محمود', 'الاسم': 'سارة محمود', 'البرنامج': 'أساسيات الجودة والاعتمادية', 'رقم_الشهادة': 'TRN-001-2026-00123', 'رابط_التحقق': 'aiaetar.com/verify/K7Q2-9XMA', name_en: 'Sara Mahmoud' })[v] || m; })); })), h('div', { className: 'ep-f' }, 'no-reply@aiaetar.com · ' + T('الرد بيروح لإيميل التواصل', 'Replies go to the contact email'))),
          h('div', { className: 'panel-actions' }, h(A.Button, { icon: 'check', disabled: !!unknown.length, onClick: function () { log('edit', txt('تعديل قالب إيميل: ' + e[1], 'Edited email template: ' + e[2])); emit(); toast(T('اتحفظ القالب', 'Template saved')); } }, T('حفظ القالب', 'Save template'))))));
  }
  function CmsEditor(p) {
    var x = p.item;
    var a = useState(x.title.ar), ta = a[0], setTa = a[1];
    var b = useState(x.title.en), te = b[0], setTe = b[1];
    var c = useState(x.body.ar), ba = c[0], setBa = c[1];
    var d = useState(x.body.en), be = d[0], setBe = d[1];
    function save(pub) { x.title = txt(ta, te); x.body = txt(ba, be); x.updated = today(); if (pub) x.status = 'published'; log('edit', txt('تعديل محتوى: ' + ta, 'Edited content: ' + te)); emit(); toast(pub ? T('اتنشر على الموقع', 'Published to the site') : T('اتحفظ', 'Saved')); }
    return h(Card, { title: T('تعديل', 'Edit'), enter: true },
      h('div', { className: 'form-grid' },
        h(FormField, { sid: 'cm', f: { k: 'ta', l: T('العنوان بالعربي', 'Title (Arabic)'), req: 1 }, value: ta, onChange: setTa }), h(FormField, { sid: 'cm', f: { k: 'te', l: T('العنوان بالإنجليزي', 'Title (English)') }, value: te, onChange: setTe }),
        h(FormField, { sid: 'cm', f: { k: 'ba', l: T('النص بالعربي', 'Text (Arabic)'), type: 'textarea' }, value: ba, onChange: setBa }), h(FormField, { sid: 'cm', f: { k: 'be', l: T('النص بالإنجليزي', 'Text (English)'), type: 'textarea' }, value: be, onChange: setBe })),
      h('div', { className: 'panel-actions' }, h(A.Button, { variant: 'ghost', onClick: p.onClose }, T('إغلاق', 'Close')), h(A.Button, { variant: 'outline', onClick: function () { save(false); } }, T('حفظ', 'Save')), h(A.Button, { icon: 'globe', onClick: function () { save(true); } }, T('نشر', 'Publish'))));
  }


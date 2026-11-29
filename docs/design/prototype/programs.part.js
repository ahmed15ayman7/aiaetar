  // ───────────────────────── programmes: cover, description, content (ready for the LMS) ─────────────────────────
  // The content tree is unit → lesson { title, type, minutes }. It is the shape the LMS (phase E) will read; attendance and tests stay out of scope here.
  var LESSON_TYPES = {
    video: { icon: 'circle-play', ar: 'فيديو', en: 'Video' },
    pdf: { icon: 'file-text', ar: 'ملف PDF', en: 'PDF' },
    reading: { icon: 'book-open', ar: 'قراءة', en: 'Reading' },
    live: { icon: 'video', ar: 'جلسة مباشرة', en: 'Live session' },
    task: { icon: 'briefcase', ar: 'تطبيق عملي', en: 'Practical task' }
  };
  var DELIVERY = { onsite: { ar: 'حضوري', en: 'On site' }, online: { ar: 'أونلاين', en: 'Online' }, blended: { ar: 'مدمج', en: 'Blended' } };
  var LEVELS = { basic: { ar: 'تأسيسي', en: 'Foundation' }, mid: { ar: 'متوسط', en: 'Intermediate' }, adv: { ar: 'متقدم', en: 'Advanced' } };
  var PLANG = { ar: { ar: 'العربية', en: 'Arabic' }, both: { ar: 'العربية والإنجليزية', en: 'Arabic & English' } };
  var PSTATUS = { published: { ar: 'منشور', en: 'Published' }, draft: { ar: 'مسودة', en: 'Draft' } };
  function U(ar, en, lessons) { return { t: { ar: ar, en: en }, lessons: lessons.map(function (l) { return { t: { ar: l[0], en: l[1] }, type: l[2], min: l[3] }; }) }; }
  var PROGRAM_DETAILS = {
    'PRG-DIP-001': { delivery: 'blended', level: 'mid', lang: 'both', weeks: 16, status: 'published', trainers: ['t4', 't3'], doc: 'DIP',
      desc: { ar: 'دبلومة تطبيقية تبني مدير ضيافة قادر يدير الاستقبال والإقامة والأغذية والمشروبات بمعايير جودة موحدة، ويقيس رضا النزلاء ويحسّنه.', en: 'An applied diploma that builds hospitality managers who run front office, rooms and F&B to one quality standard, and measure and improve guest satisfaction.' },
      audience: { ar: 'مشرفو ومديرو الأقسام في الفنادق والمنتجعات', en: 'Supervisors and department heads in hotels and resorts' }, prereq: { ar: 'مؤهل جامعي أو خبرة سنتين في قطاع الضيافة', en: 'A university degree or two years in hospitality' },
      objectives: [{ ar: 'تخطيط تشغيل الأقسام الفندقية وربطها بمؤشرات أداء', en: 'Plan hotel department operations against KPIs' }, { ar: 'تطبيق معايير الجودة في تجربة النزيل من الحجز للمغادرة', en: 'Apply quality standards across the guest journey' }, { ar: 'إدارة الإيرادات والتكاليف في الأغذية والمشروبات', en: 'Manage F&B revenue and costs' }, { ar: 'قيادة فرق العمل والتعامل مع الشكاوى', en: 'Lead teams and handle complaints' }],
      units: [U('أساسيات إدارة الضيافة', 'Hospitality management basics', [['مدخل لصناعة الضيافة', 'Introduction to hospitality', 'video', 45], ['الهيكل التنظيمي للفندق', 'Hotel organisation', 'reading', 30], ['دليل المصطلحات الفندقية', 'Hotel terminology guide', 'pdf', 20]]),
        U('إدارة المكاتب الأمامية', 'Front office management', [['دورة النزيل', 'The guest cycle', 'video', 50], ['أنظمة الحجز وإدارة الغرف', 'Reservations and room control', 'live', 120], ['محاكاة تسجيل الوصول', 'Check-in simulation', 'task', 90]]),
        U('الأغذية والمشروبات', 'Food & beverage', [['تكلفة الطبق والتسعير', 'Dish costing and pricing', 'video', 60], ['إدارة المخزون', 'Inventory control', 'pdf', 30], ['دراسة حالة: مطعم فندقي', 'Case study: a hotel restaurant', 'task', 120]]),
        U('الجودة وتجربة النزيل', 'Quality and guest experience', [['قياس رضا النزلاء', 'Measuring guest satisfaction', 'video', 45], ['التعامل مع الشكاوى', 'Handling complaints', 'live', 90]])] },
    'PRG-DIP-004': { delivery: 'onsite', level: 'mid', lang: 'ar', weeks: 12, status: 'published', trainers: ['t1'], doc: 'DIP',
      desc: { ar: 'دبلومة للمشرفين الداخليين على أنظمة الجودة: إزاي تبني خطة إشراف، وتتابع الإجراءات، وتسجل عدم المطابقة وتقفلها بإجراء تصحيحي.', en: 'A diploma for internal quality supervisors: building a supervision plan, following procedures, and logging and closing nonconformities.' },
      audience: { ar: 'مشرفو الجودة ومنسقو نظم الإدارة', en: 'Quality supervisors and management-system coordinators' }, prereq: { ar: 'خبرة عملية سنة على الأقل', en: 'At least one year of work experience' },
      objectives: [{ ar: 'فهم متطلبات ISO 9001 من منظور المشرف', en: 'Read ISO 9001 from a supervisor\'s view' }, { ar: 'إعداد خطة إشراف داخلي', en: 'Prepare an internal supervision plan' }, { ar: 'تسجيل عدم المطابقة ومتابعة الإجراء التصحيحي', en: 'Log nonconformities and follow corrective action' }],
      units: [U('نظم إدارة الجودة', 'Quality management systems', [['مبادئ الجودة السبعة', 'The seven quality principles', 'video', 40], ['قراءة في ISO 9001:2015', 'Reading ISO 9001:2015', 'pdf', 45]]),
        U('الإشراف الداخلي', 'Internal supervision', [['خطة الإشراف', 'The supervision plan', 'video', 50], ['قوائم الفحص', 'Checklists', 'pdf', 25], ['ورشة: إعداد قائمة فحص', 'Workshop: build a checklist', 'live', 120]]),
        U('عدم المطابقة والتحسين', 'Nonconformity and improvement', [['تحليل السبب الجذري', 'Root cause analysis', 'video', 45], ['تطبيق: تقرير F13', 'Practice: report F13', 'task', 90]])] },
    'PRG-DIP-014': { delivery: 'blended', level: 'adv', lang: 'both', weeks: 14, status: 'published', trainers: ['t1', 't4'], doc: 'DIP',
      desc: { ar: 'دبلومة متقدمة في الجودة والاعتمادية للمنشآت السياحية والفندقية، تجهّز المشارك يقود ملف التأهيل المؤسسي من تحليل الفجوات لحد جاهزية الاعتماد.', en: 'An advanced diploma in quality and accreditation for tourism and hotel facilities, preparing participants to lead institutional qualification from gap analysis to accreditation readiness.' },
      audience: { ar: 'مديرو الجودة والمسؤولون عن ملفات الاعتماد', en: 'Quality managers and accreditation leads' }, prereq: { ar: 'دبلومة الإشراف الداخلي أو ما يعادلها', en: 'The internal supervision diploma or equivalent' },
      objectives: [{ ar: 'إجراء تحليل فجوات F15', en: 'Run a gap analysis (F15)' }, { ar: 'بناء دليل إجراءات التشغيل القياسية', en: 'Build an SOP manual' }, { ar: 'إدارة ملف الجاهزية للاعتماد', en: 'Manage the accreditation-readiness file' }],
      units: [U('الاعتمادية في القطاع السياحي', 'Accreditation in tourism', [['الإطار الوطني للجودة', 'The national quality framework', 'video', 40], ['متطلبات الجهات المانحة', 'Certification-body requirements', 'reading', 35]]),
        U('تحليل الفجوات', 'Gap analysis', [['منهجية F15', 'The F15 method', 'video', 55], ['تطبيق ميداني', 'Field practice', 'task', 180]]),
        U('دليل الإجراءات SOPs', 'The SOP manual', [['هيكل الدليل', 'Manual structure', 'pdf', 30], ['كتابة إجراء تشغيل', 'Writing an SOP', 'live', 120]])] },
    'PRG-DIP-009': { delivery: 'onsite', level: 'mid', lang: 'ar', weeks: 10, status: 'published', trainers: ['t2'], doc: 'DIP',
      desc: { ar: 'دبلومة الأمن والسلامة السياحية: تقييم المخاطر، وخطط الطوارئ والإخلاء، وتأمين النزلاء والمرافق.', en: 'Tourism security and safety: risk assessment, emergency and evacuation plans, and protecting guests and premises.' },
      audience: { ar: 'مشرفو الأمن والسلامة في المنشآت السياحية', en: 'Security and safety supervisors in tourism facilities' }, prereq: { ar: 'لا يوجد', en: 'None' },
      objectives: [{ ar: 'تقييم المخاطر في المنشأة', en: 'Assess facility risks' }, { ar: 'إعداد خطة طوارئ وإخلاء', en: 'Prepare an emergency and evacuation plan' }, { ar: 'إدارة فريق الأمن', en: 'Manage a security team' }],
      units: [U('تقييم المخاطر', 'Risk assessment', [['منهجية تقييم المخاطر', 'Risk assessment method', 'video', 45], ['نموذج سجل المخاطر', 'Risk register template', 'pdf', 20]]),
        U('الطوارئ والإخلاء', 'Emergencies and evacuation', [['خطة الإخلاء', 'The evacuation plan', 'video', 40], ['تمرين إخلاء', 'Evacuation drill', 'task', 120]])] },
    'PRG-CRS-019': { delivery: 'onsite', level: 'basic', lang: 'ar', weeks: 3, status: 'published', trainers: ['t3'], doc: 'TRN',
      desc: { ar: 'دورة قصيرة في مهارات خدمة العملاء للعاملين في الخطوط الأمامية: التواصل، والاستماع، وحل المشكلات.', en: 'A short course in customer service for front-line staff: communication, listening and problem solving.' },
      audience: { ar: 'موظفو الاستقبال وعلاقات الضيوف', en: 'Reception and guest relations staff' }, prereq: { ar: 'لا يوجد', en: 'None' },
      objectives: [{ ar: 'التواصل الفعال مع العملاء', en: 'Communicate well with customers' }, { ar: 'تحويل الشكوى لفرصة', en: 'Turn a complaint into an opportunity' }],
      units: [U('أساسيات الخدمة', 'Service basics', [['من هو العميل؟', 'Who is the customer?', 'video', 30], ['لغة الجسد والتواصل', 'Body language and communication', 'video', 35], ['لعب أدوار', 'Role play', 'live', 90]])] },
    'PRG-CRS-027': { delivery: 'blended', level: 'basic', lang: 'ar', weeks: 4, status: 'published', trainers: ['t1'], doc: 'TRN',
      desc: { ar: 'دورة تأسيسية في مفاهيم الجودة والاعتمادية، مناسبة لأي موظف هيشارك في مشروع تأهيل مؤسسي.', en: 'A foundation course in quality and accreditation for any employee joining an institutional qualification project.' },
      audience: { ar: 'موظفو المنشآت المشاركة في التأهيل', en: 'Staff of facilities under qualification' }, prereq: { ar: 'لا يوجد', en: 'None' },
      objectives: [{ ar: 'فهم مفاهيم الجودة الأساسية', en: 'Understand core quality concepts' }, { ar: 'معرفة دور الموظف في نظام الإدارة', en: 'Know the employee\'s role in the management system' }, { ar: 'التعرف على الوثائق والسجلات', en: 'Recognise documents and records' }],
      units: [U('مفاهيم الجودة', 'Quality concepts', [['ما هي الجودة؟', 'What is quality?', 'video', 25], ['دورة PDCA', 'The PDCA cycle', 'video', 30]]),
        U('نظام الإدارة في المنشأة', 'The management system on site', [['الوثائق والسجلات', 'Documents and records', 'pdf', 20], ['جولة تطبيقية', 'Practical walkthrough', 'task', 60]])] },
    'PRG-CRS-025': { delivery: 'onsite', level: 'basic', lang: 'ar', weeks: 2, status: 'draft', trainers: [], doc: 'TRN',
      desc: { ar: 'الإسعافات الأولية والسلامة المهنية في بيئة العمل الفندقية.', en: 'First aid and occupational safety in hotel workplaces.' },
      audience: { ar: 'جميع العاملين', en: 'All staff' }, prereq: { ar: 'لا يوجد', en: 'None' },
      objectives: [{ ar: 'التعامل مع الإصابات الشائعة', en: 'Handle common injuries' }],
      units: [U('الإسعافات الأولية', 'First aid', [['تقييم المصاب', 'Assessing a casualty', 'video', 30], ['الإنعاش القلبي', 'CPR', 'live', 0]])] },
    'PRG-ONL-002': { delivery: 'online', level: 'basic', lang: 'both', weeks: 5, status: 'published', trainers: ['t2'], doc: 'TRN',
      desc: { ar: 'نسخة أونلاين من برنامج الأمن والسلامة، تتابعها على راحتك مع جلسات مباشرة أسبوعية.', en: 'The online edition of the security and safety programme, self-paced with weekly live sessions.' },
      audience: { ar: 'العاملون في المنشآت السياحية خارج القاهرة', en: 'Tourism staff outside Cairo' }, prereq: { ar: 'جهاز متصل بالإنترنت', en: 'An internet-connected device' },
      objectives: [{ ar: 'فهم أساسيات الأمن السياحي', en: 'Understand tourism security basics' }, { ar: 'التصرف السليم في الطوارئ', en: 'Act correctly in emergencies' }],
      units: [U('الأمن السياحي', 'Tourism security', [['مقدمة', 'Introduction', 'video', 20], ['حالات عملية', 'Case studies', 'reading', 30], ['جلسة أسئلة مباشرة', 'Live Q&A', 'live', 60]]),
        U('الطوارئ', 'Emergencies', [['خطوات التصرف', 'Response steps', 'video', 25], ['دليل الطوارئ', 'Emergency guide', 'pdf', 15]])] }
  };
  var TRAINERS = [{ id: 't1', name: ex('د. رانيا فؤاد', 'Dr. Rania Fouad'), spec: { ar: 'إدارة الجودة', en: 'Quality management' } }, { id: 't2', name: ex('م. ياسر محمد', 'Eng. Yasser Mohamed'), spec: { ar: 'الأمن والسلامة', en: 'Security & safety' } },
    { id: 't3', name: ex('أ. إيفون صابر', 'Ms. Evon Saber'), spec: { ar: 'خدمة العملاء', en: 'Customer service' } }, { id: 't4', name: ex('د. عبد الكريم', 'Dr. Abdelkarim'), spec: { ar: 'إدارة الفنادق', en: 'Hotel management' } }];
  function trainer(id) { return TRAINERS.filter(function (t) { return t.id === id; })[0]; }
  store.progx = {};
  function progData(code) {
    if (store.progx[code]) return store.progx[code];
    var base = PROGRAMS.filter(function (x) { return x.code === code; })[0], det = PROGRAM_DETAILS[code];
    if (!base) return null;
    var kindKey = /DIP/.test(code) ? 'dip' : /ONL/.test(code) ? 'onl' : 'crs';
    store.progx[code] = Object.assign({ code: code, name: { ar: base.ar, en: base.en }, kind: kindKey, hours: base.hours, enrolled: base.enrolled, cover: null, objectives: [], outcomes: [], units: [], trainers: [], status: 'draft', delivery: 'onsite', level: 'basic', lang: 'ar', weeks: 4, doc: 'TRN',
      desc: { ar: '', en: '' }, audience: { ar: '', en: '' }, prereq: { ar: '', en: '' } }, JSON.parse(JSON.stringify(det || {})));
    return store.progx[code];
  }
  var KINDS = { dip: { ar: 'دبلوم', en: 'Diploma' }, crs: { ar: 'دورة', en: 'Course' }, onl: { ar: 'أونلاين', en: 'Online' } };
  function progStats(d) {
    var lessons = 0, min = 0, missing = 0; d.units.forEach(function (u) { u.lessons.forEach(function (l) { lessons++; min += Number(l.min) || 0; if (!Number(l.min)) missing++; }); });
    return { units: d.units.length, lessons: lessons, min: min, hrs: Math.round(min / 6) / 10, missing: missing };
  }
  function readiness(d) {
    var s = progStats(d);
    return [
      { ok: !!d.cover, ar: 'صورة البرنامج', en: 'Programme image', soft: true },
      { ok: !!(d.desc && P(d.desc).trim().length >= 40), ar: 'وصف لا يقل عن 40 حرف', en: 'A description of 40+ characters' },
      { ok: d.objectives.filter(function (o) { return P(o).trim(); }).length >= 3, ar: '3 أهداف تعليمية على الأقل', en: 'At least 3 learning objectives' },
      { ok: s.units >= 1 && s.lessons >= 2, ar: 'وحدة ودرسين على الأقل', en: 'At least one unit and two lessons' },
      { ok: s.lessons > 0 && !s.missing, ar: 'مدة لكل درس', en: 'A duration for every lesson' },
      { ok: d.trainers.length > 0, ar: 'مدرب مسند', en: 'An assigned trainer' },
      { ok: !!d.doc, ar: 'الوثيقة الصادرة عند الإتمام', en: 'The document issued on completion' }];
  }
  // Branded generated cover: navy ground, gold geometry varied by the programme code. Used until a real image is uploaded.
  function autoCover(code, kind) {
    var x = 0; for (var i = 0; i < code.length; i++) x = (x * 31 + code.charCodeAt(i)) >>> 0;
    function rnd() { x = (x * 1103515245 + 12345) >>> 0; return (x >>> 8) / 16777216; }
    var cx = 520 + rnd() * 200, cy = 120 + rnd() * 160, rings = '', rays = '';
    for (var k = 0; k < 9; k++) rings += '<circle cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" r="' + (40 + k * 34) + '" fill="none" stroke="url(#g)" stroke-width="' + (k % 3 ? 1 : 2.4) + '" opacity="' + (0.85 - k * 0.07).toFixed(2) + '"/>';
    var n = 18 + Math.floor(rnd() * 10);
    for (var j = 0; j < n; j++) { var a = j / n * Math.PI * 2; rays += '<line x1="' + (cx + Math.cos(a) * 60).toFixed(0) + '" y1="' + (cy + Math.sin(a) * 60).toFixed(0) + '" x2="' + (cx + Math.cos(a) * 360).toFixed(0) + '" y2="' + (cy + Math.sin(a) * 360).toFixed(0) + '" stroke="#c4854a" stroke-width=".8" opacity=".22"/>'; }
    var label = { dip: 'PROFESSIONAL DIPLOMA', crs: 'TRAINING COURSE', onl: 'ONLINE PROGRAMME' }[kind] || 'PROGRAMME';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#153668"/><stop offset=".55" stop-color="#0c2c59"/><stop offset="1" stop-color="#06183a"/></linearGradient>' +
      '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a6c3a"/><stop offset=".35" stop-color="#ebd190"/><stop offset=".7" stop-color="#c4854a"/><stop offset="1" stop-color="#f5e6b8"/></linearGradient></defs>' +
      '<rect width="800" height="450" fill="url(#b)"/>' + rays + rings +
      '<polygon points="0,450 0,330 300,450" fill="url(#g)" opacity=".9"/><polygon points="0,450 0,372 196,450" fill="#0c2c59"/>' +
      '<text x="40" y="70" font-family="Montserrat,Arial,sans-serif" font-size="18" font-weight="600" letter-spacing="5" fill="#ebd190">' + label + '</text>' +
      '<text x="40" y="104" font-family="IBM Plex Mono,monospace" font-size="20" fill="#f5e6b8" opacity=".75">' + code + '</text>' +
      '<text x="760" y="420" text-anchor="end" font-family="Montserrat,Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="6" fill="#ebd190" opacity=".9">AIAETAR</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function coverOf(d) { return d.cover || autoCover(d.code, d.kind); }
  function mins(m) { m = Number(m) || 0; if (!m) return T('بدون مدة', 'No duration'); var hh = Math.floor(m / 60), mm = m % 60; return (hh ? hh + T(' س', 'h') : '') + (hh && mm ? ' ' : '') + (mm ? mm + T(' د', 'm') : ''); }

  function ProgramPage(p) {
    var st = useStore();
    var d = progData(p.code);
    var tb = useState('overview'), tab = tb[0], setTab = tb[1];
    var op = useState({ 0: true }), open = op[0], setOpen = op[1];
    if (!d || (store.sec.archived.programs || {})[p.code]) return h(Card, { title: T('البرنامج مش موجود أو اتأرشف', 'Programme not found or archived') }, linkBtn(sectionName('programs'), 's-programs', 'navy'));
    var s = progStats(d), ready = readiness(d), done = ready.filter(function (r) { return r.ok; }).length, pct = Math.round(done / ready.length * 100);
    var allOpen = d.units.every(function (_, i) { return open[i]; });
    return h(React.Fragment, null,
      h(PageHead, { title: P(d.name), sub: h('span', { className: 'ai-mono' }, d.code), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('programs'), 's-programs'], [P(d.name)]] },
        h(A.Button, { variant: 'navy', icon: 'pencil', onClick: function () { go('edit-programs-' + d.code); } }, T('تعديل البرنامج', 'Edit programme'))),
      h('section', { className: 'prog-hero enter' },
        h('div', { className: 'prog-cover' }, h('img', { src: coverOf(d), alt: T('صورة برنامج ', 'Cover of ') + P(d.name) }),
          !d.cover ? h('span', { className: 'prog-cover-tag' }, h(A.Icon, { name: 'sparkles' }), T('غلاف تلقائي', 'Auto cover')) : null),
        h('div', { className: 'prog-hero-b' },
          h('div', { className: 'ai-row' }, h('span', { className: 'ai-badge ' + (d.status === 'published' ? 'ai-badge-valid' : 'ai-badge-draft') }, P(PSTATUS[d.status])), h('span', { className: 'prog-chip' }, P(KINDS[d.kind])), h('span', { className: 'prog-chip' }, P(LEVELS[d.level]))),
          h('h2', null, P(d.name)), h('p', { className: 'prog-en' }, en() ? d.name.ar : d.name.en),
          h('p', { className: 'prog-desc' }, P(d.desc) || T('لسه مفيش وصف للبرنامج.', 'No description yet.')),
          h('div', { className: 'prog-facts' },
            [['clock', d.hours + T(' ساعة معتمدة', ' credit hours')], ['layers', s.units + T(' وحدات · ', ' units · ') + s.lessons + T(' درس', ' lessons')], ['monitor-play', P(DELIVERY[d.delivery])], ['calendar', d.weeks + T(' أسابيع', ' weeks')], ['languages', P(PLANG[d.lang])], ['users', d.enrolled + T(' مسجل', ' enrolled')]].map(function (f, i) {
              return h('span', { key: i }, h(A.Icon, { name: f[0] }), f[1]);
            })))),
      h('div', { className: 'tabs enter', role: 'tablist', 'aria-label': T('أقسام البرنامج', 'Programme sections') },
        [['overview', T('نظرة عامة', 'Overview')], ['content', T('محتوى البرنامج', 'Content'), s.lessons], ['trainers', T('المدربون', 'Trainers'), d.trainers.length], ['history', T('سجل التغييرات', 'History')]].map(function (t) {
          return h('button', { key: t[0], type: 'button', role: 'tab', className: 'tab', 'aria-selected': tab === t[0], 'aria-pressed': tab === t[0], onClick: function () { setTab(t[0]); } }, t[1], t[2] != null ? h('span', { className: 'n' }, String(t[2])) : null);
        })),
      h('div', { className: 'grid-2' },
        h('div', { className: 'stack' },
          tab === 'overview' ? h(React.Fragment, null,
            h(Card, { title: T('أهداف البرنامج', 'Learning objectives'), enter: true },
              d.objectives.length ? h('ol', { className: 'prog-obj' }, d.objectives.map(function (o, i) { return h('li', { key: i }, h('span', { className: 'ai-mono' }, String(i + 1)), P(o)); })) : h('p', { className: 'muted', style: { margin: 0 } }, T('لسه مفيش أهداف.', 'No objectives yet.'))),
            h(Card, { title: T('لمن هذا البرنامج', 'Who it is for'), enter: true },
              h(Detail, { items: [[T('الفئة المستهدفة', 'Audience'), P(d.audience)], [T('المتطلبات المسبقة', 'Prerequisites'), P(d.prereq)], [T('المستوى', 'Level'), P(LEVELS[d.level])], [T('الوثيقة عند الإتمام', 'Document on completion'), P(typeOf(d.doc))]] }))) : null,
          tab === 'content' ? h(Card, { title: T('محتوى البرنامج', 'Programme content'), enter: true,
              extra: d.units.length ? h('button', { type: 'button', className: 'ai-link-btn', onClick: function () { var o = {}; if (!allOpen) d.units.forEach(function (_, i) { o[i] = true; }); setOpen(o); } }, allOpen ? T('طي الكل', 'Collapse all') : T('فتح الكل', 'Expand all')) : null },
            h('div', { className: 'cur-sum' }, h('span', null, h('b', { className: 'ai-mono' }, String(s.units)), T(' وحدات', ' units')), h('span', null, h('b', { className: 'ai-mono' }, String(s.lessons)), T(' درس', ' lessons')), h('span', null, h('b', { className: 'ai-mono' }, String(s.hrs)), T(' ساعة محتوى', ' content hours')),
              h('span', { className: 'muted' }, T('من ', 'of ') + d.hours + T(' ساعة معتمدة', ' credit hours'))),
            d.units.length ? h('div', { className: 'cur' }, d.units.map(function (u, i) {
              var um = u.lessons.reduce(function (a, l) { return a + (Number(l.min) || 0); }, 0), isOpen = !!open[i];
              return h('div', { key: i, className: 'cur-unit' + (isOpen ? ' open' : '') },
                h('button', { type: 'button', className: 'cur-uh', 'aria-expanded': isOpen, onClick: function () { var o = Object.assign({}, open); o[i] = !isOpen; setOpen(o); } },
                  h('span', { className: 'cur-n ai-mono' }, String(i + 1)), h('span', { className: 'cur-ut' }, h('b', null, P(u.t)), h('small', null, u.lessons.length + T(' دروس · ', ' lessons · ') + mins(um))), h(A.Icon, { name: 'chevron-down', className: 'cur-chev' })),
                isOpen ? h('ol', { className: 'cur-ls' }, u.lessons.map(function (l, j) {
                  var lt = LESSON_TYPES[l.type] || LESSON_TYPES.reading;
                  return h('li', { key: j, className: 'cur-l' }, h('span', { className: 'cur-li t-' + l.type }, h(A.Icon, { name: lt.icon })), h('span', { className: 'cur-lt' }, P(l.t), h('small', null, P(lt))),
                    h('span', { className: 'cur-lm ai-mono' + (Number(l.min) ? '' : ' warn') }, mins(l.min)));
                })) : null);
            })) : h('div', { className: 'empty' }, h(A.Icon, { name: 'layers' }), h('span', null, T('لسه مفيش محتوى. أضف وحدات ودروس من تعديل البرنامج.', 'No content yet. Add units and lessons from Edit programme.')))) : null,
          tab === 'trainers' ? h(Card, { title: T('المدربون', 'Trainers'), enter: true },
            d.trainers.length ? h('div', { className: 'tr-list' }, d.trainers.map(function (id) { var t = trainer(id); return t ? h('div', { key: id, className: 'tr-row' }, h('span', { className: 'avatar' }, initial(t.name)), h('div', null, h('b', null, P(t.name)), h('span', { className: 'small muted' }, P(t.spec)))) : null; }))
              : h('div', { className: 'empty' }, h(A.Icon, { name: 'user-check' }), h('span', null, T('مفيش مدرب مسند للبرنامج.', 'No trainer assigned.')))) : null,
          tab === 'history' ? h(Card, { title: T('سجل التغييرات', 'Change history'), enter: true }, h(A.RecordTimeline, { events: localize(secHist('programs', d.code)) })) : null),
        h('aside', { className: 'stack' },
          h('section', { className: 'ai-card lms-card enter' },
            h('div', { className: 'lms-h' }, h(Ring, { value: pct, label: T('جاهزية البرنامج', 'Programme readiness') }),
              h('div', null, h('h3', null, T('الجاهزية لنظام LMS', 'LMS readiness')), h('p', null, pct === 100 ? T('البرنامج جاهز يتنقل لنظام التعلم أول ما يتفعّل.', 'Ready to move into the LMS once it is switched on.') : T('كمّل البنود الناقصة علشان البرنامج يبقى جاهز لنظام التعلم.', 'Complete the missing items to make it LMS-ready.')))),
            h('ul', { className: 'lms-list' }, ready.map(function (r, i) { return h('li', { key: i, className: r.ok ? 'ok' : r.soft ? 'soft' : 'no' }, h(A.Icon, { name: r.ok ? 'circle-check' : 'triangle-alert' }), T(r.ar, r.en), r.soft && !r.ok ? h('small', null, T(' (مستحسن)', ' (recommended)')) : null); })),
            pct < 100 ? h(A.Button, { variant: 'outline', size: 'sm', icon: 'pencil', onClick: function () { go('edit-programs-' + d.code); } }, T('كمّل البيانات', 'Complete the details')) : null,
            h('p', { className: 'small muted', style: { margin: 0 } }, T('الحضور والاختبارات والنتائج جزء من نظام LMS (المرحلة هـ). المحتوى هنا متخزن بنفس الشكل اللي النظام هيقرأه.', 'Attendance, tests and results belong to the LMS (phase E). Content here is stored in the shape the LMS will read.'))))));
  }

  // Add / edit a programme: details, image, description and objectives, content builder, document and trainers.
  function ProgramForm(p) {
    var st = useStore();
    var editing = !!p.code, src = editing ? progData(p.code) : null;
    var blank = { code: '', name: { ar: '', en: '' }, kind: 'crs', hours: '', enrolled: 0, cover: null, desc: { ar: '', en: '' }, audience: { ar: '', en: '' }, prereq: { ar: '', en: '' }, objectives: [{ ar: '', en: '' }], outcomes: [], units: [U('الوحدة الأولى', 'Unit one', [['', '', 'video', '']])], trainers: [], status: 'draft', delivery: 'onsite', level: 'basic', lang: 'ar', weeks: 4, doc: 'TRN' };
    var init = useMemo(function () { return JSON.parse(JSON.stringify(src || blank)); }, []);
    var ds = useState(init), d = ds[0], setD = ds[1];
    var es = useState({}), errs = es[0], setErrs = es[1];
    var sv = useState(false), saving = sv[0], setSaving = sv[1];
    var dz = useState(false), drag = dz[0], setDrag = dz[1];
    var fileRef = useRef(null);
    var L_ = en() ? 'en' : 'ar';
    if (editing && !src) return h(Card, { title: T('البرنامج مش موجود', 'Programme not found') }, linkBtn(sectionName('programs'), 's-programs', 'navy'));
    function upd(fn) { var n = JSON.parse(JSON.stringify(d)); fn(n); setD(n); }
    function setLoc(k, v) { upd(function (n) { n[k][L_] = v; if (!n[k].ar) n[k].ar = v; }); clearErr(k); }
    function clearErr(k) { if (errs[k]) { var e = Object.assign({}, errs); delete e[k]; setErrs(e); } }
    var changed = JSON.stringify(d) !== JSON.stringify(init);
    var code = editing ? d.code : ({ dip: 'PRG-DIP-', crs: 'PRG-CRS-', onl: 'PRG-ONL-' }[d.kind] + '###');
    function readFile(f) {
      if (!f) return;
      if (!/^image\//.test(f.type)) { toast(T('اختار ملف صورة (JPG أو PNG أو WebP)', 'Choose an image file (JPG, PNG or WebP)')); return; }
      if (f.size > 4 * 1024 * 1024) { toast(T('الصورة أكبر من 4 ميجا. صغّرها وجرب تاني', 'The image is over 4 MB. Reduce it and try again')); return; }
      var r = new FileReader(); r.onload = function () { upd(function (n) { n.cover = r.result; }); toast(T('اترفعت الصورة', 'Image uploaded')); }; r.readAsDataURL(f);
    }
    function submit(ev) {
      ev.preventDefault();
      var e = {};
      if (!d.name.ar.trim()) e.name = T('اكتب اسم البرنامج', 'Enter the programme name');
      if (!d.name.en.trim()) e.nameEn = T('اكتب الاسم بالإنجليزية', 'Enter the English name');
      if (!/^\d+$/.test(String(d.hours)) || Number(d.hours) <= 0) e.hours = T('اكتب عدد ساعات صحيح', 'Enter a valid number of hours');
      d.units.forEach(function (u, i) { if (!P(u.t).trim()) e['u' + i] = T('اكتب عنوان الوحدة', 'Enter the unit title'); u.lessons.forEach(function (l, j) { if (!P(l.t).trim()) e['l' + i + '-' + j] = T('اكتب عنوان الدرس', 'Enter the lesson title'); }); });
      setErrs(e);
      if (Object.keys(e).length) { var k = Object.keys(e)[0], el = document.getElementById('pf-' + k); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } toast(T('راجع الحقول المعلّمة', 'Check the highlighted fields')); return; }
      setSaving(true);
      setTimeout(function () {
        var S = store.sec, n = JSON.parse(JSON.stringify(d));
        n.hours = Number(n.hours); n.objectives = n.objectives.filter(function (o) { return P(o).trim(); });
        var row = { name: P(n.name), kind: P(KINDS[n.kind]), hours: n.hours };
        if (editing) {
          store.progx[n.code] = n; S.edits.programs = S.edits.programs || {}; S.edits.programs[n.code] = Object.assign({}, S.edits.programs[n.code] || {}, row);
          secHist('programs', n.code).unshift({ kind: 'edit', action: txt('تعديل البرنامج والمحتوى', 'Programme and content edited'), at: now(), actor: actor() });
          log('edit', txt('تعديل ' + n.code, 'Edited ' + n.code));
        } else {
          n.code = { dip: 'PRG-DIP-', crs: 'PRG-CRS-', onl: 'PRG-ONL-' }[n.kind] + pad(++seq, 3); store.progx[n.code] = n;
          S.added.programs = [Object.assign({ id: n.code, k: n.code, enrolled: 0 }, row)].concat(S.added.programs || []);
          secHist('programs', n.code).splice(0, 2, { kind: 'issue', action: txt('إنشاء البرنامج', 'Programme created'), at: now(), actor: actor() });
          log('edit', txt('إضافة برنامج: ' + n.name.ar, 'Added programme: ' + n.name.en));
        }
        emit(); toast(T('اتحفظ البرنامج واتسجل في سجل التدقيق', 'Programme saved and recorded in the audit log')); go('rec-programs-' + n.code);
      }, 500);
    }
    var s = progStats(d), ready = readiness(d), pct = Math.round(ready.filter(function (r) { return r.ok; }).length / ready.length * 100);
    function fld(id, label, input, err, hint, wide) { return h('div', { className: 'ai-field' + (err ? ' ai-field-error' : ''), style: wide ? { gridColumn: '1 / -1' } : undefined }, h('label', { className: 'ai-field-label', htmlFor: 'pf-' + id }, label), input, (err || hint) ? h('div', { className: 'ai-field-hint' }, err || hint) : null); }
    function sel(id, label, val, options, on) { return fld(id, label, h(A.Select, { id: 'pf-' + id, value: val, options: options, onChange: function (e) { on(e.target.value); } })); }
    function mapOpts(o) { return Object.keys(o).map(function (k) { return { value: k, label: P(o[k]) }; }); }
    function sec(n, title, body, extra) { return h('section', { className: 'ai-card form-sec enter' }, h('div', { className: 'form-sec-h' }, h('span', { className: 'step-n ai-mono' }, String(n)), h('h2', null, title), extra || null), body); }
    function move(arr, i, dlt) { var j = i + dlt; if (j < 0 || j >= arr.length) return; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    var title = editing ? T('تعديل: ', 'Edit: ') + P(src.name) : T('إضافة برنامج', 'Add programme');
    return h(React.Fragment, null,
      h(PageHead, { title: title, crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('programs'), 's-programs']].concat(editing ? [[P(src.name), 'rec-programs-' + src.code], [T('تعديل', 'Edit')]] : [[T('جديد', 'New')]]) }),
      h('form', { className: 'form-layout', onSubmit: submit, noValidate: true },
        h('div', { className: 'stack' },
          sec(1, T('البيانات الأساسية', 'Basic details'), h('div', { className: 'form-grid' },
            fld('name', T('اسم البرنامج *', 'Programme name *'), h('input', { id: 'pf-name', className: 'ai-input', value: d.name.ar, onChange: function (e) { upd(function (n) { n.name.ar = e.target.value; }); clearErr('name'); }, 'aria-invalid': errs.name ? 'true' : undefined }), errs.name),
            fld('nameEn', T('الاسم بالإنجليزية *', 'Name in English *'), h('input', { id: 'pf-nameEn', className: 'ai-input', dir: 'ltr', value: d.name.en, onChange: function (e) { upd(function (n) { n.name.en = e.target.value; }); clearErr('nameEn'); }, 'aria-invalid': errs.nameEn ? 'true' : undefined }), errs.nameEn, T('بيتكتب على الشهادة', 'Printed on the certificate')),
            editing ? fld('kind', T('النوع', 'Type'), h('div', { className: 'ro-field' }, P(KINDS[d.kind]), h('small', null, T('ثابت بعد الإنشاء لأنه جزء من الكود', 'Fixed after creation: it is part of the code')))) : sel('kind', T('النوع', 'Type'), d.kind, mapOpts(KINDS), function (v) { upd(function (n) { n.kind = v; }); }),
            fld('hours', T('الساعات المعتمدة *', 'Credit hours *'), h('input', { id: 'pf-hours', className: 'ai-input ai-mono', dir: 'ltr', inputMode: 'numeric', value: d.hours, onChange: function (e) { upd(function (n) { n.hours = e.target.value.replace(/[^\d]/g, ''); }); clearErr('hours'); }, 'aria-invalid': errs.hours ? 'true' : undefined }), errs.hours),
            sel('delivery', T('طريقة التنفيذ', 'Delivery'), d.delivery, mapOpts(DELIVERY), function (v) { upd(function (n) { n.delivery = v; }); }),
            sel('level', T('المستوى', 'Level'), d.level, mapOpts(LEVELS), function (v) { upd(function (n) { n.level = v; }); }),
            sel('lang', T('لغة البرنامج', 'Language'), d.lang, mapOpts(PLANG), function (v) { upd(function (n) { n.lang = v; }); }),
            fld('weeks', T('المدة بالأسابيع', 'Duration (weeks)'), h('input', { id: 'pf-weeks', className: 'ai-input ai-mono', dir: 'ltr', inputMode: 'numeric', value: d.weeks, onChange: function (e) { upd(function (n) { n.weeks = e.target.value.replace(/[^\d]/g, ''); }); } })),
            sel('status', T('الحالة', 'Status'), d.status, mapOpts(PSTATUS), function (v) { upd(function (n) { n.status = v; }); }))),
          sec(2, T('صورة البرنامج', 'Programme image'), h('div', { className: 'cover-edit' },
            h('div', { className: 'cover-prev' }, h('img', { src: coverOf(d), alt: '' }), !d.cover ? h('span', { className: 'prog-cover-tag' }, h(A.Icon, { name: 'sparkles' }), T('غلاف تلقائي', 'Auto cover')) : null),
            h('div', { className: 'dropzone' + (drag ? ' on' : ''), onDragOver: function (e) { e.preventDefault(); setDrag(true); }, onDragLeave: function () { setDrag(false); }, onDrop: function (e) { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files[0]); } },
              h(A.Icon, { name: 'image-plus' }), h('b', null, T('اسحب الصورة هنا', 'Drop the image here')), h('span', { className: 'small muted' }, T('JPG أو PNG أو WebP · مقاس 16:9 · أقصى حجم 4 ميجا', 'JPG, PNG or WebP · 16:9 · up to 4 MB')),
              h('input', { ref: fileRef, type: 'file', accept: 'image/*', hidden: true, onChange: function (e) { readFile(e.target.files[0]); e.target.value = ''; } }),
              h('div', { className: 'ai-row', style: { justifyContent: 'center' } }, h(A.Button, { variant: 'outline', size: 'sm', icon: 'upload', onClick: function () { fileRef.current && fileRef.current.click(); } }, T('اختيار صورة', 'Choose image')),
                d.cover ? h(A.Button, { variant: 'ghost', size: 'sm', icon: 'x', onClick: function () { upd(function (n) { n.cover = null; }); } }, T('استخدم الغلاف التلقائي', 'Use the auto cover')) : null)))),
          sec(3, T('الوصف والأهداف', 'Description and objectives'), h('div', { className: 'form-grid' },
            fld('desc', T('وصف البرنامج', 'Description'), h('textarea', { id: 'pf-desc', className: 'ai-textarea', rows: 4, value: P(d.desc), onChange: function (e) { setLoc('desc', e.target.value); } }), null, T('يظهر في صفحة البرنامج وفي نظام التعلم. ', 'Shown on the programme page and in the LMS. ') + P(d.desc).length + T(' حرف', ' characters'), true),
            fld('audience', T('الفئة المستهدفة', 'Audience'), h('input', { id: 'pf-audience', className: 'ai-input', value: P(d.audience), onChange: function (e) { setLoc('audience', e.target.value); } })),
            fld('prereq', T('المتطلبات المسبقة', 'Prerequisites'), h('input', { id: 'pf-prereq', className: 'ai-input', value: P(d.prereq), onChange: function (e) { setLoc('prereq', e.target.value); } })),
            h('div', { className: 'ai-field', style: { gridColumn: '1 / -1' } }, h('span', { className: 'ai-field-label' }, T('الأهداف التعليمية', 'Learning objectives')),
              h('div', { className: 'obj-ed' }, d.objectives.map(function (o, i) {
                return h('div', { key: i, className: 'obj-row' }, h('span', { className: 'cur-n ai-mono' }, String(i + 1)),
                  h('input', { className: 'ai-input', 'aria-label': T('الهدف ', 'Objective ') + (i + 1), value: P(o), placeholder: T('مثال: يطبّق المشارك...', 'e.g. The participant applies…'), onChange: function (e) { var v = e.target.value; upd(function (n) { n.objectives[i][L_] = v; if (!n.objectives[i].ar) n.objectives[i].ar = v; }); } }),
                  h('button', { type: 'button', className: 'icon-btn', 'aria-label': T('حذف الهدف ', 'Remove objective ') + (i + 1), onClick: function () { upd(function (n) { n.objectives.splice(i, 1); }); } }, h(A.Icon, { name: 'trash-2' })));
              }), h('button', { type: 'button', className: 'add-row', onClick: function () { upd(function (n) { n.objectives.push({ ar: '', en: '' }); }); } }, h(A.Icon, { name: 'plus' }), T('إضافة هدف', 'Add objective')))))),
          sec(4, T('محتوى البرنامج', 'Programme content'), h('div', { className: 'builder' },
            h('p', { className: 'small muted', style: { margin: 0 } }, T('رتّب البرنامج في وحدات، وكل وحدة فيها دروس بنوعها ومدتها. ده نفس الهيكل اللي نظام التعلم LMS هيعرضه للمتدرب.', 'Arrange the programme in units, each with typed, timed lessons. This is the structure the LMS will show trainees.')),
            d.units.map(function (u, i) {
              var um = u.lessons.reduce(function (a, l) { return a + (Number(l.min) || 0); }, 0);
              return h('div', { key: i, className: 'b-unit' },
                h('div', { className: 'b-uh' }, h('span', { className: 'cur-n ai-mono' }, String(i + 1)),
                  h('input', { id: 'pf-u' + i, className: 'ai-input b-ut' + (errs['u' + i] ? ' err' : ''), 'aria-label': T('عنوان الوحدة ', 'Unit title ') + (i + 1), placeholder: T('عنوان الوحدة', 'Unit title'), value: P(u.t), 'aria-invalid': errs['u' + i] ? 'true' : undefined, onChange: function (e) { var v = e.target.value; upd(function (n) { n.units[i].t[L_] = v; if (!n.units[i].t.ar) n.units[i].t.ar = v; }); clearErr('u' + i); } }),
                  h('span', { className: 'small muted ai-mono b-um' }, mins(um)),
                  h('div', { className: 'b-tools' },
                    h('button', { type: 'button', className: 'icon-btn', disabled: i === 0, 'aria-label': T('حرّك الوحدة لأعلى', 'Move unit up'), onClick: function () { upd(function (n) { move(n.units, i, -1); }); } }, h(A.Icon, { name: 'arrow-up' })),
                    h('button', { type: 'button', className: 'icon-btn', disabled: i === d.units.length - 1, 'aria-label': T('حرّك الوحدة لأسفل', 'Move unit down'), onClick: function () { upd(function (n) { move(n.units, i, 1); }); } }, h(A.Icon, { name: 'arrow-down' })),
                    h('button', { type: 'button', className: 'icon-btn danger', 'aria-label': T('حذف الوحدة ', 'Delete unit ') + (i + 1), onClick: function () { upd(function (n) { n.units.splice(i, 1); }); } }, h(A.Icon, { name: 'trash-2' })))),
                errs['u' + i] ? h('div', { className: 'ai-field-hint b-err' }, errs['u' + i]) : null,
                h('ol', { className: 'b-ls' }, u.lessons.map(function (l, j) {
                  var ek = 'l' + i + '-' + j;
                  return h('li', { key: j, className: 'b-l' },
                    h('span', { className: 'cur-li t-' + l.type }, h(A.Icon, { name: (LESSON_TYPES[l.type] || LESSON_TYPES.reading).icon })),
                    h('input', { id: 'pf-' + ek, className: 'ai-input' + (errs[ek] ? ' err' : ''), 'aria-label': T('عنوان الدرس', 'Lesson title'), placeholder: T('عنوان الدرس', 'Lesson title'), value: P(l.t), 'aria-invalid': errs[ek] ? 'true' : undefined, onChange: function (e) { var v = e.target.value; upd(function (n) { n.units[i].lessons[j].t[L_] = v; if (!n.units[i].lessons[j].t.ar) n.units[i].lessons[j].t.ar = v; }); clearErr(ek); } }),
                    h(A.Select, { className: 'b-type', 'aria-label': T('نوع الدرس', 'Lesson type'), value: l.type, options: Object.keys(LESSON_TYPES).map(function (k) { return { value: k, label: P(LESSON_TYPES[k]) }; }), onChange: function (e) { var v = e.target.value; upd(function (n) { n.units[i].lessons[j].type = v; }); } }),
                    h('label', { className: 'b-min' }, h('input', { className: 'ai-input ai-mono', dir: 'ltr', inputMode: 'numeric', 'aria-label': T('المدة بالدقائق', 'Duration in minutes'), value: l.min, onChange: function (e) { var v = e.target.value.replace(/[^\d]/g, ''); upd(function (n) { n.units[i].lessons[j].min = v; }); } }), h('span', null, T('دقيقة', 'min'))),
                    h('div', { className: 'b-tools' },
                      h('button', { type: 'button', className: 'icon-btn', disabled: j === 0, 'aria-label': T('حرّك الدرس لأعلى', 'Move lesson up'), onClick: function () { upd(function (n) { move(n.units[i].lessons, j, -1); }); } }, h(A.Icon, { name: 'arrow-up' })),
                      h('button', { type: 'button', className: 'icon-btn danger', 'aria-label': T('حذف الدرس', 'Delete lesson'), onClick: function () { upd(function (n) { n.units[i].lessons.splice(j, 1); }); } }, h(A.Icon, { name: 'trash-2' }))),
                    errs[ek] ? h('div', { className: 'ai-field-hint b-err' }, errs[ek]) : null);
                })),
                h('button', { type: 'button', className: 'add-row', onClick: function () { upd(function (n) { n.units[i].lessons.push({ t: { ar: '', en: '' }, type: 'video', min: '' }); }); } }, h(A.Icon, { name: 'plus' }), T('إضافة درس', 'Add lesson')));
            }),
            h('button', { type: 'button', className: 'add-row unit', onClick: function () { upd(function (n) { n.units.push({ t: { ar: '', en: '' }, lessons: [{ t: { ar: '', en: '' }, type: 'video', min: '' }] }); }); } }, h(A.Icon, { name: 'layers' }), T('إضافة وحدة', 'Add unit')))),
          sec(5, T('الوثيقة والمدربون', 'Document and trainers'), h('div', { className: 'form-grid' },
            sel('doc', T('الوثيقة عند الإتمام', 'Document on completion'), d.doc, DOC_TYPES.filter(function (x) { return x.who !== 'fac'; }).map(function (x) { return { value: x.k, label: P(x), hint: x.k }; }), function (v) { upd(function (n) { n.doc = v; }); }),
            h('div', { className: 'ai-field', style: { gridColumn: '1 / -1' } }, h('span', { className: 'ai-field-label' }, T('المدربون', 'Trainers')),
              h('div', { className: 'ai-row' }, TRAINERS.map(function (t) { var on = d.trainers.indexOf(t.id) !== -1;
                return h('button', { key: t.id, type: 'button', className: 'chip', 'aria-pressed': on, onClick: function () { upd(function (n) { var k = n.trainers.indexOf(t.id); if (k === -1) n.trainers.push(t.id); else n.trainers.splice(k, 1); }); } }, on ? h(A.Icon, { name: 'check' }) : null, P(t.name), h('small', { className: 'muted', style: { marginInlineStart: 6 } }, P(t.spec))); })))))),
        h('aside', { className: 'form-side' },
          h('section', { className: 'ai-card prog-card-prev' }, h('div', { className: 'pcp-img' }, h('img', { src: coverOf(d), alt: '' })),
            h('div', { className: 'pcp-b' }, h('span', { className: 'small muted ai-mono' }, code), h('b', null, P(d.name) || T('اسم البرنامج', 'Programme name')),
              h('div', { className: 'pcp-f' }, h('span', null, h(A.Icon, { name: 'clock' }), (d.hours || 0) + T(' ساعة', ' h')), h('span', null, h(A.Icon, { name: 'layers' }), s.units + T(' وحدات', ' units')), h('span', null, h(A.Icon, { name: 'circle-play' }), s.lessons + T(' درس', ' lessons'))))),
          h('section', { className: 'ai-card lms-card' }, h('div', { className: 'lms-h' }, h(Ring, { value: pct, label: T('الجاهزية', 'Readiness') }), h('div', null, h('h3', null, T('الجاهزية لنظام LMS', 'LMS readiness')), h('p', null, T('بتتحدث وانت بتكتب', 'Updates as you type')))),
            h('ul', { className: 'lms-list' }, ready.map(function (r, i) { return h('li', { key: i, className: r.ok ? 'ok' : r.soft ? 'soft' : 'no' }, h(A.Icon, { name: r.ok ? 'circle-check' : 'triangle-alert' }), T(r.ar, r.en)); })))),
        h('div', { className: 'form-bar' },
          h('span', { className: 'small' }, changed ? T('فيه تعديلات مش محفوظة', 'Unsaved changes') : T('مفيش تعديلات لسه', 'No changes yet')),
          h('div', { className: 'ai-row' }, h(A.Button, { variant: 'ghost', onClick: function () { go(editing ? 'rec-programs-' + d.code : 's-programs'); } }, T('إلغاء', 'Cancel')),
            h(A.Button, { variant: 'primary', type: 'submit', disabled: saving }, saving ? h('span', { className: 'spinner', 'aria-hidden': 'true' }) : null, saving ? T('جارٍ الحفظ', 'Saving') : editing ? T('حفظ التعديلات', 'Save changes') : T('حفظ البرنامج', 'Save programme'))))));
  }


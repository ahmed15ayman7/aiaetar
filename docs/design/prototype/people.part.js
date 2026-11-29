  // ───────────────────────── people: one personal-data model for trainees, trainers and panel users ─────────────────────────
  var GOVS = { '01': ['القاهرة', 'Cairo'], '02': ['الإسكندرية', 'Alexandria'], '03': ['بورسعيد', 'Port Said'], '04': ['السويس', 'Suez'], '11': ['دمياط', 'Damietta'], '12': ['الدقهلية', 'Dakahlia'], '13': ['الشرقية', 'Sharqia'], '14': ['القليوبية', 'Qalyubia'],
    '15': ['كفر الشيخ', 'Kafr El Sheikh'], '16': ['الغربية', 'Gharbia'], '17': ['المنوفية', 'Monufia'], '18': ['البحيرة', 'Beheira'], '19': ['الإسماعيلية', 'Ismailia'], '21': ['الجيزة', 'Giza'], '22': ['بني سويف', 'Beni Suef'], '23': ['الفيوم', 'Faiyum'],
    '24': ['المنيا', 'Minya'], '25': ['أسيوط', 'Asyut'], '26': ['سوهاج', 'Sohag'], '27': ['قنا', 'Qena'], '28': ['أسوان', 'Aswan'], '29': ['الأقصر', 'Luxor'], '31': ['البحر الأحمر', 'Red Sea'], '32': ['الوادي الجديد', 'New Valley'],
    '33': ['مطروح', 'Matrouh'], '34': ['شمال سيناء', 'North Sinai'], '35': ['جنوب سيناء', 'South Sinai'], '88': ['خارج الجمهورية', 'Born abroad'] };
  function govName(c) { var g = GOVS[c]; return g ? T(g[0], g[1]) : ''; }
  var GENDER = { m: { ar: 'ذكر', en: 'Male' }, f: { ar: 'أنثى', en: 'Female' } };
  var NATION = { eg: { ar: 'مصري', en: 'Egyptian' }, other: { ar: 'غير مصري', en: 'Non-Egyptian' } };
  var DEGREES = { phd: { ar: 'دكتوراه', en: 'PhD' }, msc: { ar: 'ماجستير', en: 'Master\'s' }, dip: { ar: 'دبلومة مهنية', en: 'Professional diploma' }, bsc: { ar: 'بكالوريوس / ليسانس', en: 'Bachelor\'s' }, sec: { ar: 'مؤهل متوسط', en: 'Secondary' } };
  // Egyptian national ID: C YYMMDD GG SSS G X (C = 2 for 1900s, 3 for 2000s; 13th digit odd = male). Birth date, gender and governorate are read from it.
  function nidInfo(n) {
    n = String(n || '');
    if (!/^[23]\d{13}$/.test(n)) return null;
    var y = (n[0] === '2' ? 1900 : 2000) + Number(n.slice(1, 3)), m = Number(n.slice(3, 5)), d = Number(n.slice(5, 7));
    var dt = new Date(y, m - 1, d); if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    var gov = n.slice(7, 9); if (!GOVS[gov]) return null;
    return { birth: y + '-' + pad(m, 2) + '-' + pad(d, 2), gender: Number(n[12]) % 2 ? 'm' : 'f', gov: gov };
  }
  function maskNid(n) { n = String(n || ''); return n.length === 14 ? n.slice(0, 7) + '•••••••' : n; }
  function ageOf(b) { if (!b) return ''; var t = today().split('-').map(Number), x = b.split('-').map(Number); var a = t[0] - x[0] - ((t[1] < x[1] || (t[1] === x[1] && t[2] < x[2])) ? 1 : 0); return a + T(' سنة', ' years'); }
  var PHONE_RE = /^01[0125]\d{8}$/, EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function fmtPhone(p) { p = String(p || ''); return p.length === 11 ? p.slice(0, 3) + ' ' + p.slice(3, 7) + ' ' + p.slice(7) : p; }

  // Trainers are the single source; a trainer's programmes are read from each programme's trainer list, so both pages always agree.
  store.trainers = [
    { id: 't1', name: 'د. رانيا فؤاد عبد الحميد', nameEn: 'Dr. Rania Fouad Abdelhamid', gender: 'f', nid: '28205120101826', birth: '1982-05-12', nat: 'eg', gov: '01', address: 'مدينة نصر، القاهرة', phone: '01001234567', phone2: '0224015566', email: 'r.fouad@aiaetar.com',
      spec: 'إدارة الجودة ونظم ISO', degree: 'phd', years: '17', rating: '4.8', status: 'active', joined: '2019-09-01', bio: 'استشارية نظم إدارة الجودة ومراجِعة رئيسية ISO 9001، قادت أكتر من 30 مشروع تأهيل مؤسسي لفنادق ومستشفيات.', userId: 'u9' },
    { id: 't2', name: 'م. ياسر محمد عبد العزيز', nameEn: 'Eng. Yasser Mohamed Abdelaziz', gender: 'm', nid: '27911032102335', birth: '1979-11-03', nat: 'eg', gov: '21', address: 'الدقي، الجيزة', phone: '01112345678', phone2: '', email: 'y.mohamed@aiaetar.com',
      spec: 'الأمن والسلامة المهنية', degree: 'msc', years: '20', rating: '4.6', status: 'active', joined: '2020-02-15', bio: 'مهندس سلامة وصحة مهنية، خبرة في خطط الطوارئ والإخلاء للمنشآت السياحية الكبرى.', userId: 'u10' },
    { id: 't3', name: 'أ. إيفون صابر جرجس', nameEn: 'Ms. Evon Saber Girgis', gender: 'f', nid: '28807150201448', birth: '1988-07-15', nat: 'eg', gov: '02', address: 'سموحة، الإسكندرية', phone: '01223456789', phone2: '', email: 'e.saber@aiaetar.com',
      spec: 'خدمة العملاء وتجربة النزيل', degree: 'bsc', years: '12', rating: '4.9', status: 'active', joined: '2021-06-01', bio: 'مدربة معتمدة في خدمة العملاء، عملت مديرة علاقات ضيوف في سلاسل فندقية دولية.', userId: '' },
    { id: 't4', name: 'د. عبد الكريم منصور الشاذلي', nameEn: 'Dr. Abdelkarim Mansour El-Shazly', gender: 'm', nid: '27502083101519', birth: '1975-02-08', nat: 'eg', gov: '31', address: 'الغردقة، البحر الأحمر', phone: '01534567890', phone2: '0653445120', email: 'a.mansour@aiaetar.com',
      spec: 'إدارة الفنادق والمنتجعات', degree: 'phd', years: '25', rating: '4.5', status: 'leave', joined: '2018-10-10', bio: 'مدير عام فنادق سابق ومحاضر في إدارة الضيافة، متخصص في تشغيل المنتجعات وإدارة الإيرادات.', userId: '' },
    { id: 't5', name: 'أ. محمود عادل الشافعي', nameEn: 'Mr. Mahmoud Adel El-Shafei', gender: 'm', nid: '29004252901131', birth: '1990-04-25', nat: 'eg', gov: '29', address: 'الكرنك، الأقصر', phone: '01098765432', phone2: '', email: 'm.elshafei@aiaetar.com',
      spec: 'الأغذية والمشروبات وسلامة الغذاء', degree: 'dip', years: '9', rating: '4.7', status: 'active', joined: '2024-01-20', bio: 'شيف تنفيذي ومدرب HACCP، متخصص في سلامة الغذاء وتكلفة المطابخ الفندقية.', userId: '' }
  ];
  function trainer(id) { return store.trainers.filter(function (t) { return t.id === id; })[0]; }
  function allProgCodes() { return PROGRAMS.map(function (x) { return x.code; }).concat((store.sec.added.programs || []).map(function (r) { return r.id; })).filter(function (c) { return !(store.sec.archived.programs || {})[c]; }); }
  function trainerProgs(id) { return allProgCodes().filter(function (c) { var d = progData(c); return d && d.trainers.indexOf(id) !== -1; }); }
  function setTrainerProgs(id, codes) { allProgCodes().forEach(function (c) { var d = progData(c); if (!d) return; var i = d.trainers.indexOf(id), want = codes.indexOf(c) !== -1; if (want && i === -1) d.trainers.push(id); if (!want && i !== -1) d.trainers.splice(i, 1); }); }
  function trainerName(t) { return en() ? (t.nameEn || t.name) : t.name; }

  // The shared form groups (personal + contact), reused by trainees, trainers and users.
  function personalGroup() {
    return [T('البيانات الشخصية', 'Personal details'), [
      { k: 'name', l: T('الاسم بالعربية', 'Name in Arabic'), req: 1 }, { k: 'nameEn', l: T('الاسم بالإنجليزية', 'Name in English'), req: 1, hint: T('بيتكتب على الشهادات زي ما هو', 'Printed on certificates exactly as written') },
      { k: 'nid', l: T('الرقم القومي', 'National ID'), mono: 1, req: 1, nid: 1, hint: T('تاريخ الميلاد والنوع والمحافظة بيتملوا منه تلقائيًا', 'Date of birth, gender and governorate are filled from it') },
      { k: 'gender', l: T('النوع', 'Gender'), opts: [{ value: 'm', label: P(GENDER.m) }, { value: 'f', label: P(GENDER.f) }], req: 1 },
      { k: 'birth', l: T('تاريخ الميلاد', 'Date of birth'), type: 'date' }, { k: 'nat', l: T('الجنسية', 'Nationality'), opts: [{ value: 'eg', label: P(NATION.eg) }, { value: 'other', label: P(NATION.other) }] },
      { k: 'gov', l: T('محافظة الميلاد', 'Governorate of birth'), opts: Object.keys(GOVS).map(function (c) { return { value: c, label: govName(c) }; }) }, { k: 'address', l: T('العنوان', 'Address') }]];
  }
  function contactGroup() {
    return [T('بيانات التواصل', 'Contact details'), [
      { k: 'phone', l: T('رقم الموبايل', 'Mobile number'), mono: 1, req: 1, pat: PHONE_RE, patMsg: T('رقم موبايل مصري 11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015', 'An 11-digit Egyptian mobile starting 010, 011, 012 or 015') },
      { k: 'phone2', l: T('رقم إضافي', 'Second number'), mono: 1, pat: /^0\d{8,10}$/, patMsg: T('اكتب رقم صحيح يبدأ بـ 0', 'Enter a valid number starting with 0') },
      { k: 'email', l: T('البريد الإلكتروني', 'Email'), mono: 1, type: 'email', req: 1, pat: EMAIL_RE, patMsg: T('اكتب بريد صحيح', 'Enter a valid email') }]];
  }
  var PERSON_KEYS = ['name', 'nameEn', 'nid', 'gender', 'birth', 'nat', 'gov', 'address', 'phone', 'phone2', 'email'];

  function Avatar(p) { var s = (p.name || '').replace(/^(د\.|م\.|أ\.|Dr\.|Eng\.|Ms\.|Mr\.)\s*/, ''); return h('span', { className: 'pf-av' + (p.big ? ' big' : ''), 'aria-hidden': 'true' }, s.charAt(0)); }
  function KV(p) { return h('dl', { className: 'kv pf-kv' }, p.items.filter(function (x) { return x && x[1] != null && x[1] !== ''; }).map(function (x, i) { return [h('dt', { key: 't' + i }, x[0]), h('dd', { key: 'd' + i, className: x[2] ? 'ai-mono' : undefined, dir: x[2] ? 'ltr' : undefined }, x[1])]; })); }

  // One profile page for a trainee, a trainer or a panel user.
  function ProfilePage(p) {
    var st = useStore();
    var id = p.id, row = secRow(id, p.rowId);
    var sh = useState(false), showNid = sh[0], setShowNid = sh[1];
    var cf = useState(false), confirm = cf[0], setConfirm = cf[1];
    if (!row) return h(Card, { title: T('السجل مش موجود أو اتأرشف', 'Record not found or archived') }, linkBtn(sectionName(id), 's-' + id, 'navy'));
    var name = en() ? (row.nameEn || row.name) : row.name, other = en() ? row.name : row.nameEn;
    var sub = id === 'trainers' ? row.spec : id === 'users' ? roleName(row.role) : T('متدرب · ', 'Trainee · ') + 'AIAETAR-' + row.id;
    function revealNid() { setShowNid(!showNid); if (!showNid) { log('view', txt('عرض الرقم القومي: ' + row.name, 'Viewed national ID: ' + (row.nameEn || row.name))); emit(); } }
    function archive() { var S = store.sec; S.archived[id] = S.archived[id] || {}; S.archived[id][row.id] = 1; log('edit', txt('أرشفة ' + row.name, 'Archived ' + (row.nameEn || row.name))); emit(); toast(T('اتأرشف السجل، وتقدر تسترجعه من الأرشيف', 'Archived. It can be restored from the archive')); go('s-' + id); }
    var nidBox = row.nid ? h('span', { className: 'nid-box' }, h('span', { className: 'ai-mono', dir: 'ltr' }, showNid ? row.nid : maskNid(row.nid)),
      h('button', { type: 'button', className: 'ai-link-btn', onClick: revealNid, 'aria-pressed': showNid }, showNid ? T('إخفاء', 'Hide') : T('إظهار', 'Show'))) : null;
    var progs = id === 'trainers' ? trainerProgs(row.id) : [];
    var u = id === 'users' ? STAFF.filter(function (x) { return x.id === row.id; })[0] : null;
    var linkedTrainer = id === 'users' ? store.trainers.filter(function (t) { return t.userId === row.id; })[0] : null;
    var linkedUser = id === 'trainers' && row.userId ? STAFF.filter(function (x) { return x.id === row.userId; })[0] : null;
    var statusBadge = id === 'users' ? h('span', { className: 'ai-badge ' + (u && u.active ? 'ai-badge-valid' : 'ai-badge-draft') }, u && u.active ? T('نشط', 'Active') : T('موقوف', 'Suspended'))
      : id === 'trainers' ? h('span', { className: 'ai-badge ' + (row.status === 'active' ? 'ai-badge-valid' : 'ai-badge-superseded') }, row.status === 'active' ? T('نشط', 'Active') : T('إجازة', 'On leave'))
      : h('span', { className: 'ai-badge ' + (row._flag ? 'ai-badge-draft' : 'ai-badge-valid') }, row.status);
    return h(React.Fragment, null,
      h(PageHead, { title: name, crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName(id), 's-' + id], [name]] },
        id === 'individuals' ? linkBtn(T('السجل الأكاديمي', 'Academic record'), 'tr-' + row.id, 'outline', 'file-text', 'md') : null,
        id !== 'users' ? h(A.Button, { variant: 'danger', icon: 'history', onClick: function () { setConfirm(true); } }, T('أرشفة', 'Archive')) : null,
        h(A.Button, { variant: 'navy', icon: 'pencil', onClick: function () { go('edit-' + id + '-' + row.id); } }, T('تعديل البيانات', 'Edit details'))),
      h('section', { className: 'pf-head enter' },
        h(Avatar, { name: row.name, big: true }),
        h('div', { className: 'pf-id' }, h('div', { className: 'ai-row' }, h('h2', null, name), statusBadge), other ? h('p', { className: 'pf-other' }, other) : null, h('p', { className: 'pf-sub' }, sub)),
        h('div', { className: 'pf-contact' },
          row.phone ? h('a', { className: 'pf-c', href: 'tel:' + row.phone }, h(A.Icon, { name: 'phone' }), h('span', { className: 'ai-mono', dir: 'ltr' }, fmtPhone(row.phone))) : null,
          row.email ? h('a', { className: 'pf-c', href: 'mailto:' + row.email }, h(A.Icon, { name: 'mail' }), h('span', { className: 'ai-mono', dir: 'ltr' }, row.email)) : null)),
      h('div', { className: 'grid-2' },
        h('div', { className: 'stack' },
          h(Card, { title: T('البيانات الشخصية', 'Personal details'), enter: true },
            h(KV, { items: [[T('الاسم بالعربية', 'Name in Arabic'), row.name], [T('الاسم بالإنجليزية', 'Name in English'), row.nameEn], [T('الرقم القومي', 'National ID'), nidBox], [T('النوع', 'Gender'), row.gender ? P(GENDER[row.gender]) : ''],
              [T('تاريخ الميلاد', 'Date of birth'), row.birth ? h('span', null, h('span', { className: 'ai-mono' }, row.birth), h('span', { className: 'muted small' }, ' · ' + ageOf(row.birth))) : ''],
              [T('الجنسية', 'Nationality'), row.nat ? P(NATION[row.nat]) : ''], [T('محافظة الميلاد', 'Governorate of birth'), govName(row.gov)], [T('العنوان', 'Address'), row.address]] })),
          h(Card, { title: T('بيانات التواصل', 'Contact details'), enter: true },
            h(KV, { items: [[T('رقم الموبايل', 'Mobile'), fmtPhone(row.phone), 1], [T('رقم إضافي', 'Second number'), row.phone2, 1], [T('البريد الإلكتروني', 'Email'), row.email, 1]] })),
          id === 'individuals' ? h(Card, { title: T('العمل والبرنامج', 'Work and programme'), enter: true },
            h(KV, { items: [[T('الرقم الأكاديمي', 'Academic no.'), 'AIAETAR-' + row.id, 1], [T('المؤهل الدراسي', 'Education'), row.degree ? P(DEGREES[row.degree]) : ''], [T('الوظيفة', 'Job title'), row.job], [T('جهة العمل', 'Employer'), row.place], [T('البرنامج', 'Programme'), row.prog], [T('تاريخ بدء البرنامج', 'Programme start'), row.start, 1], [T('الحالة', 'Status'), row.status]] })) : null,
          id === 'trainers' ? h(Card, { title: T('البيانات المهنية', 'Professional details'), enter: true },
            row.bio ? h('p', { className: 'pf-bio' }, row.bio) : null,
            h(KV, { items: [[T('التخصص', 'Specialty'), row.spec], [T('المؤهل العلمي', 'Academic degree'), row.degree ? P(DEGREES[row.degree]) : ''], [T('سنوات الخبرة', 'Years of experience'), row.years ? row.years + T(' سنة', ' years') : ''],
              [T('تقييم المتدربين', 'Trainee rating'), row.rating ? row.rating + ' / 5' : '', 1], [T('تاريخ الانضمام', 'Joined'), row.joined, 1], [T('حساب اللوحة', 'Panel account'), linkedUser ? h('a', { href: '#rec-users-' + linkedUser.id }, linkedUser.email) : T('مفيش حساب', 'No account')]] })) : null,
          id === 'users' ? h(Card, { title: T('الحساب والصلاحيات', 'Account and permissions'), enter: true },
            h(KV, { items: [[T('الدور', 'Role'), h(A.RoleBadge, { role: row.role })], [T('المسمى الوظيفي', 'Job title'), row.job], [T('القسم', 'Department'), row.dept], [T('الصلاحيات', 'Permissions'), (st.userPerms[row.id] || []).length + T(' من ', ' of ') + ALL_PERMS.length],
              [T('تاريخ إنشاء الحساب', 'Account created'), row.created, 1], [T('آخر دخول', 'Last sign-in'), row.last, 1], [T('ملف المدرب', 'Trainer profile'), linkedTrainer ? h('a', { href: '#rec-trainers-' + linkedTrainer.id }, trainerName(linkedTrainer)) : '']] }),
            h('div', { className: 'ai-row', style: { marginTop: 12 } }, h(A.Button, { size: 'sm', variant: 'outline', icon: 'user-cog', onClick: function () { go('s-users'); } }, T('تعديل الصلاحيات', 'Edit permissions')),
              h(A.Button, { size: 'sm', variant: 'outline', icon: 'link', onClick: function () { toast(T('اتبعت رابط التعيين لـ ', 'Reset link sent to ') + row.email); } }, T('رابط تعيين كلمة المرور', 'Password reset link')))) : null),
        h('div', { className: 'stack' },
          id === 'trainers' ? h(Card, { title: T('البرامج المسندة', 'Assigned programmes'), enter: true, extra: h('span', { className: 'count-pill' }, String(progs.length)) },
            progs.length ? h('div', { className: 'tp-list' }, progs.map(function (c) { var d = progData(c), s = progStats(d);
              return h('a', { key: c, className: 'tp-row', href: '#rec-programs-' + c }, h('img', { src: coverOf(d), alt: '' }), h('span', { className: 'tp-b' }, h('b', null, P(d.name)), h('small', null, h('span', { className: 'ai-mono' }, c), ' · ', P(KINDS[d.kind]), ' · ', s.lessons + T(' درس', ' lessons'))), h(A.Icon, { name: en() ? 'chevron-right' : 'chevron-left' }));
            })) : h('div', { className: 'empty soft' }, h(A.Icon, { name: 'layers' }), h('span', null, T('مفيش برامج مسندة. أسندها من تعديل البيانات.', 'No programmes assigned. Assign them from Edit details.'))),
            h('div', { style: { marginTop: 12 } }, h(A.Button, { size: 'sm', variant: 'outline', icon: 'pencil', onClick: function () { go('edit-trainers-' + row.id); } }, T('إدارة البرامج', 'Manage programmes')))) : null,
          h(Card, { title: T('سجل التغييرات', 'Change history'), enter: true }, h(A.RecordTimeline, { events: localize(secHist(id, row.id)) })))),
      confirm ? h('div', { className: 'overlay', onClick: function (e) { if (e.target === e.currentTarget) setConfirm(false); } },
        h(A.ConfirmDialog, { title: T('أرشفة ', 'Archive ') + name, body: T('السجل هيختفي من القوائم ويتنقل للأرشيف، ومش هيتمسح.', 'The record leaves the lists and moves to the archive. It is not deleted.'), confirmLabel: T('أرشفة', 'Archive'), onConfirm: archive, onCancel: function () { setConfirm(false); } })) : null);
  }


(function () {
  'use strict';
  var A = window.Aiaetar, h = React.createElement, useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useMemo = React.useMemo;
  var SEAL = 'img/seal.png', PATTERN = 'img/guilloche.png';

  // ───────────────────────── language ─────────────────────────
  var store = { lang: 'ar', theme: 'system', role: 'ceo' };
  function en() { return store.lang === 'en'; }
  function T(ar, enText) { return en() ? enText : ar; }
  function P(o) { return o == null ? '' : typeof o === 'string' ? o : (en() ? o.en : o.ar); }
  function ex(ar, enName) { return { ar: ar, en: enName }; }

  // ───────────────────────── reference data ─────────────────────────
  // The 20 approved certificate templates (AIAETAR 20 Certificate Templates 2026). Numbers: {code}-{template}-{year}-{serial}, e.g. TRN-001-2026-00045.
  var TPL_ROWS = [
    ['TRN', '001', 'ind', 'شهادة إتمام برنامج تدريبي', 'Training Completion Certificate', 'يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بأن', 'قد أتم بنجاح البرنامج التدريبي بعنوان:', '{prog}', 'بإجمالي عدد ساعات تدريبية قدرها {hours} ساعة، بعد استيفاء متطلبات البرنامج.'],
    ['ATT', '002', 'ind', 'شهادة حضور ومشاركة', 'Certificate of Attendance', 'يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بأن', 'قد حضر وشارك في البرنامج / ورشة العمل:', '{prog}', 'خلال الفترة من {from} إلى {to}، بإجمالي {hours} ساعة.'],
    ['DIP', '003', 'ind', 'شهادة الدبلوم المهني', 'Professional Diploma Certificate', 'يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بأن', 'قد استكمل بنجاح متطلبات الدبلوم المهني في:', '{prog}', 'بإجمالي {hours} ساعة تطبيقية، بعد استيفاء المقررات والتقييم والمشروع التطبيقي.'],
    ['QLF', '004', 'ind', 'شهادة التأهيل المهني', 'Professional Qualification Certificate', 'يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بأن', 'قد استوفى متطلبات برنامج التأهيل المهني في مجال:', '{field}', 'وفق منهجية التأهيل ومتطلبات التقييم وإثبات الكفاءة المحددة للبرنامج.'],
    ['TOT', '005', 'ind', 'شهادة إعداد وتأهيل المدربين', 'Training of Trainers Certificate', 'يشهد المعهد بأن', 'قد استكمل برنامج إعداد وتأهيل المدربين (TOT) في:', '{prog}', 'متضمنًا مهارات التدريب والعرض وإعداد الحقائب التدريبية وإدارة الجلسات وقياس فاعلية التدريب.'],
    ['IMS', '006', 'both', 'شهادة تأهيل نظم الإدارة المتكاملة', 'Integrated Management System Qualification', 'يشهد المعهد بأن', 'قد استكمل برنامج التأهيل والمواءمة لنظام الإدارة المتكامل ضمن النطاق التالي:', '{scope}', 'المراجع عند انطباقها: ISO 9001:2015 · ISO 14001:2015 · ISO 45001:2018 · ISO 22000:2018.'],
    ['ORG', '007', 'fac', 'شهادة استكمال برنامج تأهيل المنشأة', 'Organisational Qualification Certificate', 'يشهد المعهد بأن المنشأة', 'قد استكملت برنامج التأهيل المؤسسي في نطاق:', '{scope}', 'ويشمل النطاق {sites} وفق نتائج المراجعة والتحقق الموثقة.'],
    ['AUD', '008', 'ind', 'شهادة التأهيل في المراجعة الداخلية', 'Internal Auditing Qualification', 'يشهد المعهد بأن', 'قد استكمل برنامج التأهيل في المراجعة الداخلية لنظم الإدارة:', '{field}', 'ويشمل تخطيط المراجعة وتنفيذها وجمع الأدلة وتقييم عدم المطابقة وإعداد التقارير ومتابعة الإجراءات التصحيحية.'],
    ['EXC', '009', 'fac', 'شهادة التميز المؤسسي', 'Institutional Excellence Certificate', 'يمنح المعهد هذه الشهادة إلى', 'تقديرًا لتحقيق مستوى متميز في تطبيق ممارسات الجودة والتحسين المؤسسي وفق معايير:', '{scope}', 'مستوى التميز: {level} | تاريخ التقييم: {from}.'],
    ['APP', '010', 'both', 'شهادة شكر وتقدير', 'Certificate of Appreciation', 'يتقدم المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بخالص الشكر والتقدير إلى', 'تقديرًا لـ:', '{reason}', 'وإسهامًا في دعم الجودة والتطوير والتأهيل المؤسسي.'],
    ['QMS', '011', 'both', 'شهادة تأهيل نظام إدارة الجودة', 'Quality Management System Qualification', 'يشهد المعهد بأن', 'قد استكمل برنامج التأهيل والمواءمة لنظام إدارة الجودة وفق المرجع:', 'ISO 9001:2015', 'في حدود النطاق المحدد بملف التأهيل: {scope}.'],
    ['EMS', '012', 'both', 'شهادة تأهيل نظام الإدارة البيئية', 'Environmental Management System Qualification', 'يشهد المعهد بأن', 'قد استكمل برنامج التأهيل والمواءمة لممارسات الإدارة البيئية وفق المرجع:', 'ISO 14001:2015', 'ويشمل النطاق إدارة الموارد والطاقة والمياه والمخلفات والالتزامات والآثار البيئية.'],
    ['OHS', '013', 'both', 'شهادة تأهيل الصحة والسلامة المهنية', 'Occupational Health & Safety Qualification', 'يشهد المعهد بأن', 'قد استكمل برنامج التأهيل والمواءمة لممارسات الصحة والسلامة المهنية وفق المرجع:', 'ISO 45001:2018', 'ويشمل تحديد المخاطر وتقييمها والوقاية والاستعداد للطوارئ ومتابعة الحوادث.'],
    ['FSMS', '014', 'both', 'شهادة تأهيل نظام إدارة سلامة الغذاء', 'Food Safety Management System Qualification', 'يشهد المعهد بأن', 'قد استكمل برنامج التأهيل والمواءمة في مجال سلامة الغذاء وفق المرجع:', 'ISO 22000:2018', 'ويشمل نطاق التأهيل مبادئ HACCP والممارسات الصحية ومراقبة درجات الحرارة والتتبع والتحكم في المخاطر.'],
    ['HACCP', '015', 'both', 'شهادة التأهيل في تطبيق نظام HACCP', 'HACCP Implementation Qualification', 'يشهد المعهد بأن', 'قد استكمل برنامج التأهيل في تطبيق مبادئ تحليل المخاطر ونقاط التحكم الحرجة:', 'HACCP', 'ويشمل تحليل المخاطر وتحديد نقاط التحكم والحدود الحرجة والمراقبة والتحقق والتوثيق.'],
    ['CMP', '016', 'ind', 'شهادة الكفاءة المهنية', 'Professional Competency Certificate', 'يشهد المعهد بأن', 'قد استوفى متطلبات تقييم الكفاءة المهنية في تخصص:', '{field}', 'بناءً على معايير التقييم والأدلة العملية ونتائج التقييم الموثقة. مستوى الكفاءة: {level}.'],
    ['SPL', '017', 'ind', 'شهادة التخصص المهني', 'Professional Specialization Certificate', 'يشهد المعهد بأن', 'قد استكمل متطلبات التخصص المهني في:', '{field}', 'وفق المتطلبات المعرفية والتطبيقية والتقييم النهائي المحدد للبرنامج.'],
    ['QSE', '018', 'fac', 'شهادة التميز في الجودة والخدمة', 'Quality & Service Excellence Certificate', 'يمنح المعهد هذه الشهادة إلى', 'تقديرًا للتميز في تطبيق ممارسات الجودة وتحسين الخدمات ورفع مستوى رضا العملاء وفق:', '{scope}', 'مستوى التميز: {level} | تاريخ المنح: {from}.'],
    ['PAR', '019', 'fac', 'شهادة الشريك المؤسسي', 'Institutional Partnership Certificate', 'يتشرف المعهد بمنح هذه الشهادة إلى', 'تقديرًا للشراكة والتعاون المؤسسي في:', '{reason}', 'دعم برامج التدريب والتأهيل المهني وتطوير نظم الإدارة والجودة والتميز المؤسسي.'],
    ['QSA', '020', 'fac', 'جائزة نجمة الجودة', 'AIAETAR Quality Star Award', 'يمنح المعهد هذه الجائزة إلى', 'تقديرًا للتميز في تطبيق ممارسات الجودة والتحسين المستمر وفق برنامج:', 'AIAETAR-QSA-REG-001', 'مستوى الجائزة: {level} | تاريخ المنح: {from}.']
  ];
  var DOC_TYPES = TPL_ROWS.map(function (r) { var all = r[6] + ' ' + r[7] + ' ' + r[8], fl = []; all.replace(/\{(\w+)\}/g, function (m, k) { if (fl.indexOf(k) === -1) fl.push(k); return m; }); return { k: r[0], n: r[1], who: r[2], ar: r[3], en: r[4], intro: r[5], lead: r[6], subject: r[7], tail: r[8], fields: fl, model: { ar: 'قالب ' + r[1], en: 'Template ' + r[1] } }; });
  var FIELD_L = { prog: ['البرنامج', 'Programme'], hours: ['الساعات', 'Hours'], from: ['التاريخ / من', 'Date / from'], to: ['إلى', 'To'], field: ['المجال أو التخصص', 'Field or specialty'], scope: ['النطاق', 'Scope'], sites: ['الإدارات والمواقع المشمولة', 'Departments and sites covered'], level: ['المستوى', 'Level'], reason: ['السبب / طبيعة الشراكة', 'Reason / nature of the partnership'] };
  var VALIDITY = { IMS: 12, QMS: 12, EMS: 12, OHS: 12, FSMS: 12, HACCP: 12 };
  function typeOf(k) { for (var i = 0; i < DOC_TYPES.length; i++) if (DOC_TYPES[i].k === k) return DOC_TYPES[i]; return DOC_TYPES[0]; }

  // Programme names from the site's own catalogue (src/lib/data.ts)
  var PROGRAMS = [
    { code: 'PRG-DIP-001', ar: 'إدارة الفنادق والضيافة', en: 'Hotel & Hospitality Management', kind: { ar: 'دبلوم', en: 'Diploma' }, hours: 120, enrolled: 34 },
    { code: 'PRG-DIP-004', ar: 'الإشراف الداخلي وإدارة الجودة', en: 'Internal Supervision & Quality Management', kind: { ar: 'دبلوم', en: 'Diploma' }, hours: 96, enrolled: 21 },
    { code: 'PRG-DIP-014', ar: 'الجودة والاعتمادية السياحية والفندقية', en: 'Tourism & Hotel Quality & Accreditation', kind: { ar: 'دبلوم', en: 'Diploma' }, hours: 96, enrolled: 18 },
    { code: 'PRG-DIP-009', ar: 'الأمن والسلامة السياحية', en: 'Tourism Security & Safety', kind: { ar: 'دبلوم', en: 'Diploma' }, hours: 80, enrolled: 26 },
    { code: 'PRG-CRS-019', ar: 'مهارات خدمة العملاء', en: 'Customer Service Skills', kind: { ar: 'دورة', en: 'Course' }, hours: 24, enrolled: 42 },
    { code: 'PRG-CRS-027', ar: 'أساسيات الجودة والاعتمادية', en: 'Quality & Accreditation Fundamentals', kind: { ar: 'دورة', en: 'Course' }, hours: 30, enrolled: 37 },
    { code: 'PRG-CRS-025', ar: 'الإسعافات الأولية والسلامة المهنية', en: 'First Aid & Occupational Safety', kind: { ar: 'دورة', en: 'Course' }, hours: 16, enrolled: 55, validity: 12 },
    { code: 'PRG-ONL-002', ar: 'الأمن والسلامة (أونلاين)', en: 'Security & Safety (Online)', kind: { ar: 'أونلاين', en: 'Online' }, hours: 40, enrolled: 63 }
  ];
  function program(code) { for (var i = 0; i < PROGRAMS.length; i++) if (PROGRAMS[i].code === code) return PROGRAMS[i]; return PROGRAMS[0]; }

  var PEOPLE = [
    { id: 'STD-0412', name: ex('سارة محمود عبد الله', 'Sara Mahmoud Abdullah'), nid: '29901013100248', gender: 'f', birth: '1999-01-01', nat: 'eg', gov: '31', address: 'الدهار، الغردقة', phone: '01014752236', phone2: '', email: 'sara.mahmoud@palmhotel-eg.com', degree: 'bsc', start: '2026-02-01', prog: 'PRG-DIP-004', done: 1, job: { ar: 'مشرفة جودة', en: 'Quality supervisor' }, place: ex('فندق النخيل', 'Palm Hotel') },
    { id: 'STD-0398', name: ex('أحمد علي حسن', 'Ahmed Ali Hassan'), nid: '29507153501136', gender: 'm', birth: '1995-07-15', nat: 'eg', gov: '35', address: 'خليج نعمة، شرم الشيخ', phone: '01117390415', phone2: '0693601122', email: 'ahmed.hassan@beachresort-eg.com', degree: 'bsc', start: '2025-09-14', prog: 'PRG-DIP-001', done: 1, job: { ar: 'مدير استقبال', en: 'Front office manager' }, place: ex('منتجع الشاطئ', 'Beach Resort') },
    { id: 'STD-0431', name: ex('منى حسن إبراهيم', 'Mona Hassan Ibrahim'), nid: '30003222900421', gender: 'f', birth: '2000-03-22', nat: 'eg', gov: '29', address: 'البر الشرقي، الأقصر', phone: '01226604518', phone2: '', email: 'mona.ibrahim@nilehotel-eg.com', degree: 'bsc', start: '2026-10-01', prog: 'PRG-CRS-019', done: 0, job: { ar: 'موظفة علاقات ضيوف', en: 'Guest relations officer' }, place: ex('فندق النيل', 'Nile Hotel') },
    { id: 'STD-0377', name: ex('كريم يوسف سالم', 'Karim Youssef Salem'), nid: '29309083501752', gender: 'm', birth: '1993-09-08', nat: 'eg', gov: '35', address: 'الهضبة، شرم الشيخ', phone: '01552840963', phone2: '', email: 'karim.salem@beachresort-eg.com', degree: 'dip', start: '2026-03-01', prog: 'PRG-DIP-009', done: 1, job: { ar: 'مشرف أمن', en: 'Security supervisor' }, place: ex('منتجع الشاطئ', 'Beach Resort') },
    { id: 'STD-0445', name: ex('ليلى مصطفى كامل', 'Laila Mostafa Kamel'), nid: '30104110102269', gender: 'f', birth: '2001-04-11', nat: 'eg', gov: '01', address: 'مصر الجديدة، القاهرة', phone: '01009917325', phone2: '', email: 'laila.kamel@carehospital-eg.com', degree: 'bsc', start: '2026-08-10', prog: 'PRG-CRS-027', done: 1, job: { ar: 'منسقة جودة', en: 'Quality coordinator' }, place: ex('مستشفى الرعاية', 'Care Hospital') }
  ];
  function person(id) { for (var i = 0; i < PEOPLE.length; i++) if (PEOPLE[i].id === id) return PEOPLE[i]; return PEOPLE[0]; }
  var FACILITIES = [
    { code: 'FAC-HTL-012', loc: 'الغردقة – البحر الأحمر – جمهورية مصر العربية', name: ex('فندق النخيل', 'Palm Hotel'), sector: { ar: 'فنادق ومنتجعات', en: 'Hotels & resorts' }, scope: { ar: 'تأهيل مؤسسي · IMS', en: 'Organizational qualification · IMS' }, review: '2027-02-10', ready: true },
    { code: 'FAC-HTL-019', loc: 'شرم الشيخ – جنوب سيناء – جمهورية مصر العربية', name: ex('منتجع الشاطئ', 'Beach Resort'), sector: { ar: 'فنادق ومنتجعات', en: 'Hotels & resorts' }, scope: { ar: 'مراجعة داخلية', en: 'Internal audit' }, review: '2026-12-18', ready: true },
    { code: 'FAC-HSP-004', loc: 'القاهرة – جمهورية مصر العربية', name: ex('مستشفى الرعاية', 'Care Hospital'), sector: { ar: 'منشآت صحية', en: 'Healthcare' }, scope: { ar: 'تحليل فجوات F15', en: 'Gap analysis F15' }, review: '2027-01-05', ready: false },
    { code: 'FAC-HTL-027', loc: 'الأقصر – جمهورية مصر العربية', name: ex('فندق النيل', 'Nile Hotel'), sector: { ar: 'فنادق ومنتجعات', en: 'Hotels & resorts' }, scope: { ar: 'استشارة جودة', en: 'Quality consultancy' }, review: '2027-03-22', ready: true }
  ];
  function facility(code) { for (var i = 0; i < FACILITIES.length; i++) if (FACILITIES[i].code === code) return FACILITIES[i]; return FACILITIES[0]; }

  var ROLE_ACCESS = {
    ceo: ['individuals', 'facilities', 'programs', 'trainers', 'certificates', 'contracts', 'quality', 'reports', 'users'],
    education: ['individuals', 'facilities', 'programs', 'trainers', 'certificates', 'contracts', 'reports'],
    quality: ['facilities', 'certificates', 'quality', 'reports'],
    certificates: ['individuals', 'programs', 'certificates', 'reports'],
    trainer: [],
    it: ['users'], editor_chief: ['magazine', 'content', 'inbox'], editor: ['magazine', 'content'],
    trainee: [], facility: []
  };
  ROLE_ACCESS.ceo = ROLE_ACCESS.ceo.concat(['approvals', 'badges', 'magazine', 'content', 'inbox']); ROLE_ACCESS.it = ['users', 'content']; ROLE_ACCESS.education = ROLE_ACCESS.education.concat(['inbox']); ROLE_ACCESS.quality = ROLE_ACCESS.quality.concat(['badges']); ROLE_ACCESS.certificates = ROLE_ACCESS.certificates.concat(['badges']);
  var CAN_ISSUE = { certificates: 1 };
  var CAN_APPROVE = { ceo: 1 };
  var CAN_REVOKE = { ceo: 1, certificates: 1 };
  var USER_OF = { ceo: { ar: 'د. فرحات', en: 'Dr. Farhat' }, education: ex('أ. سامية', 'Ms. Samia'), quality: ex('م. طارق', 'Eng. Tarek'), certificates: ex('منى حسن', 'Mona Hassan'), trainer: ex('د. رانيا فؤاد', 'Dr. Rania Fouad'), trainee: ex('سارة محمود', 'Sara Mahmoud'), facility: ex('فندق النخيل', 'Palm Hotel'), it: ex('م. خالد', 'Eng. Khaled'), editor_chief: ex('د. هبة', 'Dr. Heba'), editor: ex('أ. يوسف', 'Mr. Youssef') };
  var LMS_IDS = ['attendance', 'assessment'];
  A.SECTIONS = A.SECTIONS.filter(function (s) { return LMS_IDS.indexOf(s.id) === -1; });
  function sectionName(id) { var s = A.SECTIONS.filter(function (x) { return x.id === id; })[0]; return s ? (en() ? A.SECTION_EN[id] : s.ar) : id; }

  // ───────────────────────── store ─────────────────────────
  var seq = 160;
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  function code4() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 8; i++) { s += c.charAt(Math.floor(Math.random() * c.length)); if (i === 3) s += '-'; } return s; }
  function today() { return '2026-11-24'; }
  function now() { var d = new Date(); return today() + ' ' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2); }
  function txt(ar, enText) { return { ar: ar, en: enText }; }
  var CEO = { ar: 'د. فرحات · المدير التنفيذي', en: 'Dr. Farhat · Chief Executive' }, OFFICER = ex('منى حسن · مسؤول الشهادات', 'Mona Hassan · Certificates Officer'), EDU = ex('مدير قطاع التعليم والتأهيل', 'Education & Qualification Director');

  store.docs = [
    { id: 'd1', no: 'TRN-001-2026-00123', verify: 'K7Q2-9XMA', type: 'TRN', pid: 'STD-0412', program: 'PRG-CRS-027', from: '2026-09-06', place: 'القاهرة', date: '2026-10-14', status: 'valid', version: 1, history: [
      { kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: '2026-10-14 13:40', actor: CEO },
      { kind: 'issue', action: txt('توليد الرقم وملف PDF الموقّع', 'Number and signed PDF generated'), at: '2026-10-14 13:02', actor: OFFICER }] },
    { id: 'd2', no: 'DIP-003-2026-00047', verify: 'P3XD-H8RW', type: 'DIP', pid: 'STD-0398', program: 'PRG-DIP-001', date: '2026-09-09', status: 'valid', version: 2, versions: [{ v: 1, date: '2026-09-02', sha: '9f2c…a71e', note: txt('الاسم الإنجليزي كان فيه خطأ', 'The English name had an error') }], history: [
      { kind: 'approve', action: txt('اعتماد التصحيح v2 بنفس الرقم', 'Correction v2 approved, same number'), at: '2026-09-09 12:00', actor: CEO },
      { kind: 'edit', action: txt('طلب تصحيح v2 (CERT-F06)', 'Correction v2 requested (CERT-F06)'), at: '2026-09-09 11:20', actor: OFFICER, note: txt('السبب: تصحيح الاسم بالإنجليزية · المرفق: passport-copy.pdf', 'Reason: English name corrected · Attachment: passport-copy.pdf') },
      { kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: '2026-09-02 10:05', actor: CEO }] },
    { id: 'd4', no: 'ORG-007-2026-00009', verify: 'F4LN-7CZE', type: 'ORG', fac: 'FAC-HTL-012', program: 'PRG-DIP-014', fields: { scope: 'نظم الإدارة المتكاملة وأدلة التشغيل القياسية SOPs', sites: 'الاستقبال والإشراف الداخلي والأغذية والمشروبات' }, date: '2026-08-21', status: 'revoked', revokedAt: '2026-11-02', history: [
      { kind: 'revoke', action: txt('إلغاء الوثيقة (CERT-F08)', 'Document revoked (CERT-F08)'), at: '2026-11-02 10:14', actor: CEO, note: txt('السبب: قرار إداري مسبب · انتهاء نطاق التأهيل دون تجديد.', 'Reason: reasoned administrative decision · scope ended without renewal.') },
      { kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: '2026-08-21 09:30', actor: CEO }] },
    { id: 'd5', no: 'AUD-008-2026-00158', verify: 'W2EV-6YJT', type: 'AUD', pid: 'STD-0445', program: 'PRG-CRS-027', fields: { field: 'ISO 9001:2015 · ISO 19011:2018' }, date: '—', status: 'pending', warn: txt('الاسم في الملف مختلف عن السجل', 'Name in the file differs from the record'), history: [
      { kind: 'edit', action: txt('أُرسلت للاعتماد', 'Sent for approval'), at: '2026-11-23 15:10', actor: OFFICER }] },
    { id: 'd6', no: 'ATT-002-2026-00141', verify: 'M6GH-4PBN', type: 'ATT', pid: 'STD-0377', program: 'PRG-CRS-025', from: '2026-07-26', to: '2026-07-30', place: 'دهب', date: '2026-07-30', expires: '2027-07-30', status: 'valid', history: [
      { kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: '2026-07-30 14:15', actor: CEO }] },
    { id: 'd7', no: 'FSMS-014-2026-00004', verify: 'B8NK-3ZQF', type: 'FSMS', fac: 'FAC-HTL-019', program: 'PRG-DIP-014', fields: { scope: 'المطبخ الرئيسي والأغذية والمشروبات' }, date: '2026-06-11', expires: '2027-06-11', status: 'valid', history: [
      { kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: '2026-06-11 12:30', actor: CEO }] },
    { id: 'd8', no: 'CMP-016-2026-00021', verify: 'T5VC-8JHD', type: 'CMP', pid: 'STD-0398', program: 'PRG-DIP-014', fields: { field: 'مشرف جودة فندقية', level: 'متقدم' }, date: '2026-05-18', status: 'valid', history: [
      { kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: '2026-05-18 11:45', actor: CEO }] },
    { id: 'd9', no: 'QMS-011-2026-00012', verify: 'H2RW-5KTD', type: 'QMS', fac: 'FAC-HTL-027', program: 'PRG-DIP-014', fields: { scope: 'الاستقبال وخدمة النزلاء والإشراف الداخلي' }, date: '2026-04-02', expires: '2027-04-02', status: 'suspended', suspendedAt: '2026-11-15', history: [
      { kind: 'revoke', action: txt('تعليق الوثيقة مؤقتاً (CERT-F08)', 'Document suspended (CERT-F08)'), at: '2026-11-15 09:20', actor: CEO, note: txt('السبب: تغيير جوهري من غير إعادة تقييم · نقل المطبخ لموقع جديد.', 'Reason: material change without re-assessment · kitchen moved to a new site.') },
      { kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: '2026-04-02 10:00', actor: CEO }] },
    { id: 'd10', no: 'ATT-002-2025-00088', verify: 'N8QZ-3MVA', type: 'ATT', pid: 'STD-0431', program: 'PRG-CRS-025', from: '2025-09-20', to: '2025-09-22', date: '2025-09-22', expires: '2026-09-22', status: 'valid', history: [
      { kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: '2025-09-22 15:30', actor: CEO }] },
    { id: 'd11', no: 'QSA-020-2026-00003', verify: 'Z5CE-7WPL', type: 'QSA', fac: 'FAC-HTL-012', program: 'PRG-DIP-014', fields: { level: 'أربع نجوم', from: '2026-11-20' }, date: '—', status: 'pending', history: [
      { kind: 'edit', action: txt('أُرسلت للاعتماد', 'Sent for approval'), at: '2026-11-24 10:05', actor: OFFICER }] }
  ];
  store.payments = [
    { id: 'PAY-0041', pid: 'STD-0431', program: 'PRG-CRS-019', cohort: 'CH-2026-11-A', fee: 2400, amount: 2400, ref: 'IPN 7781 2345', file: 'instapay-2345.jpg', at: '2026-11-23 18:22', status: 'uploaded' },
    { id: 'PAY-0042', pid: 'STD-0445', program: 'PRG-CRS-027', cohort: 'CH-2026-11-B', fee: 3000, amount: 2700, discount: 300, dreason: txt('خصم مجموعة منشأة', 'Facility group discount'), ref: 'IPN 7781 9013', file: 'transfer.png', at: '2026-11-24 09:05', status: 'uploaded' },
    { id: 'PAY-0043', name: ex('هالة سمير', 'Hala Samir'), program: 'PRG-CRS-019', cohort: 'CH-2026-11-A', fee: 2400, amount: 2400, ref: 'IPN 7782 0457', file: 'receipt.jpg', at: '2026-11-24 11:40', status: 'uploaded' },
    { id: 'PAY-0031', pid: 'STD-0398', program: 'PRG-DIP-001', cohort: 'CH-2025-09-A', fee: 12000, amount: 12000, ref: 'IPN 7702 1188', at: '2025-09-01 10:20', status: 'confirmed' },
    { id: 'PAY-0035', pid: 'STD-0377', program: 'PRG-DIP-009', cohort: 'CH-2026-03-A', fee: 8000, amount: 8000, ref: 'IPN 7706 5519', at: '2026-03-02 13:05', status: 'confirmed' },
    { id: 'PAY-0038', pid: 'STD-0412', program: 'PRG-DIP-004', cohort: 'CH-2026-02-A', fee: 9500, amount: 9500, ref: 'IPN 7710 3321', at: '2026-02-03 12:10', status: 'confirmed' },
    { id: 'PAY-0044', name: ex('عمر خالد', 'Omar Khaled'), program: 'PRG-CRS-019', cohort: 'CH-2026-12-A', fee: 2400, amount: 2400, status: 'awaiting' }
  ];
  store.badges = [
    { id: 'g1', no: 'BDG-QMS-2026-00012', verify: 'G4QM-8TRA', field: 'QMS', fac: 'FAC-HTL-012', issued: '2026-11', expires: '2027-11', status: 'valid', version: 1, reqs: [1, 1, 1, 1, 1, 1, 1, 1], scope: txt('الاستقبال وخدمة النزلاء والإشراف الداخلي', 'Front office, guest services and housekeeping') },
    { id: 'g2', no: 'BDG-FSMS-2025-00004', verify: 'G7FS-2KLM', field: 'FSMS', fac: 'FAC-HTL-019', issued: '2025-12', expires: '2026-12', status: 'valid', version: 1, reqs: [1, 1, 1, 1, 1, 1, 1, 1], scope: txt('المطبخ الرئيسي والأغذية والمشروبات', 'Main kitchen and F&B') },
    { id: 'g3', no: 'BDG-IMS-2026-00015', verify: 'G9IM-5WXC', field: 'IMS', fac: 'FAC-HTL-012', issued: '—', expires: '—', status: 'pending', version: 1, reqs: [1, 1, 1, 1, 1, 1, 0, 0] },
    { id: 'g4', no: 'BDG-OHS-2026-00009', verify: 'G3OH-6PZN', field: 'OHS', fac: 'FAC-HTL-027', issued: '2026-04', expires: '2027-04', status: 'suspended', version: 1, reqs: [1, 1, 1, 1, 1, 1, 1, 1], removeBy: '2026-11-29', history: [{ kind: 'revoke', action: txt('تعليق البادج', 'Badge suspended'), at: '2026-11-15 09:30', actor: CEO, note: txt('عدم مطابقة جسيمة في المراجعة الميدانية.', 'Major nonconformity in the field audit.') }] },
    { id: 'g5', no: 'BDG-DONE-2026-00007', verify: 'G2DN-4QHE', field: 'DONE', fac: 'FAC-HTL-019', issued: '2026-06', expires: '2027-06', status: 'valid', version: 1, reqs: [1, 1, 1, 1, 1, 1, 1, 1] }
  ];
  store.inbox = [
    { id: 'in1', kind: 'register', from: ex('يوسف نبيل', 'Youssef Nabil'), email: 'youssef.nabil@mail.com', subject: txt('طلب تسجيل · مهارات خدمة العملاء', 'Registration · Customer Service Skills'), body: txt('الدفعة: CH-2026-12-A · الرقم القومي 29606180102345 · الموبايل 01098765432', 'Cohort: CH-2026-12-A · National ID 29606180102345 · Mobile 01098765432'), program: 'PRG-CRS-019', at: '2026-11-24 08:40', status: 'new' },
    { id: 'in2', kind: 'verify', from: ex('إدارة الموارد البشرية · شركة سياحية', 'HR · a tourism company'), email: 'hr@tourco-eg.com', subject: txt('محاولة تحقق: TRN-001-2025-00999', 'Verification attempt: TRN-001-2025-00999'), body: txt('متقدم لوظيفة قدّم الشهادة دي، والرقم مش موجود عندكم.', 'A job applicant submitted this certificate and the number is not on your register.'), at: '2026-11-23 13:02', status: 'new' },
    { id: 'in3', kind: 'article', from: ex('د. نادية عزت', 'Dr. Nadia Ezzat'), email: 'nadia.ezzat@univ.edu.eg', subject: txt('مقال: الاستدامة في فنادق البحر الأحمر', 'Article: Sustainability in Red Sea hotels'), body: txt('MAG-2026-0007 · التصنيف: الاستدامة', 'MAG-2026-0007 · Category: Sustainability'), at: '2026-11-22 19:15', status: 'new', owner: 'editor_chief' },
    { id: 'in4', kind: 'contact', from: ex('فندق النيل', 'Nile Hotel'), email: 'gm@nilehotel-eg.com', subject: txt('استفسار عن تجديد البادج', 'Badge renewal enquiry'), body: txt('محتاجين نعرف خطوات المراجعة السنوية.', 'We need the steps for the annual review.'), at: '2026-11-21 10:30', status: 'replied', owner: 'quality' },
    { id: 'in5', kind: 'data', from: ex('سارة محمود', 'Sara Mahmoud'), email: 'sara.mahmoud@palmhotel-eg.com', subject: txt('طلب نسخة من بياناتي', 'Request for a copy of my data'), body: txt('طبقاً لقانون حماية البيانات الشخصية 151 لسنة 2020.', 'Under the Personal Data Protection Law 151 of 2020.'), at: '2026-11-20 16:45', status: 'new' }
  ];
  store.delegation = { to: 'education', from: '2026-12-01', until: '2026-12-10', active: false };
  store.audit = [
    { kind: 'revoke', action: txt('إلغاء ORG-007-2026-00009', 'Revoked ORG-007-2026-00009'), at: '2026-11-02 10:14', actor: CEO, note: txt('انتهاء نطاق التأهيل دون تجديد.', 'Qualification scope ended without renewal.') },
    { kind: 'export', action: txt('تصدير سجل الشهادات إلى Excel', 'Exported the certificate register to Excel'), at: '2026-10-30 09:02', actor: EDU },
    { kind: 'edit', action: txt('تعديل بيانات برنامج PRG-DIP-004', 'Edited programme PRG-DIP-004'), at: '2026-10-21 16:40', actor: EDU },
    { kind: 'approve', action: txt('اعتماد TRN-001-2026-00123', 'Approved TRN-001-2026-00123'), at: '2026-10-14 13:40', actor: CEO }
  ];
  store.notes = [
    { title: txt('وثيقة بانتظار اعتمادك', 'A document awaits your approval'), body: txt('AUD-008-2026-00158 · التأهيل في المراجعة الداخلية', 'AUD-008-2026-00158 · Internal Auditing Qualification'), time: '2026-11-23 15:10', unread: true, go: 's-approvals' },
    { title: txt('تعاقد ينتهي قريبًا', 'Contract ending soon'), body: txt('CTR-2026-021 · مستشفى الرعاية · 2026-12-31', 'CTR-2026-021 · Care Hospital · 2026-12-31'), time: '2026-11-22 18:05', unread: true, go: 's-contracts' },
    { title: txt('تم إلغاء وثيقة', 'A document was revoked'), body: txt('ORG-007-2026-00009', 'ORG-007-2026-00009'), time: '2026-11-02 10:14', go: 'doc-d4' }
  ];
  store.checks = [];
  store.perms = JSON.parse(JSON.stringify(ROLE_ACCESS));

  var listeners = [];
  function emit() { listeners.forEach(function (f) { f(); }); }
  function useStore() { var s = useState(0); useEffect(function () { var f = function () { s[1](function (x) { return x + 1; }); }; listeners.push(f); return function () { listeners = listeners.filter(function (g) { return g !== f; }); }; }, []); return store; }
  function roleName(r) { return en() ? A.ROLES[r].en : A.ROLES[r].ar; }
  function me() { return USER_OF[store.role]; }
  function actor() { return { ar: me().ar + ' · ' + A.ROLES[store.role].ar, en: me().en + ' · ' + A.ROLES[store.role].en }; }
  function log(kind, action, note) { store.audit.unshift({ kind: kind, action: action, at: now(), actor: actor(), note: note }); }
  function notify(title, body, go) { store.notes.unshift({ title: title, body: body, time: now(), unread: true, go: go }); }
  function holderObj(d) { return d.holderObj || (d.fac ? facility(d.fac).name : person(d.pid).name); }
  function holder(d) { return P(holderObj(d)); }
  function findDoc(q) { q = String(q || '').trim().toUpperCase(); for (var i = 0; i < store.docs.length; i++) { var d = store.docs[i]; if (d.no === q || d.verify === q) return d; } return null; }
  function newNumber(type) { var t = typeOf(type); seq += 1; return t.k + '-' + t.n + '-2026-' + pad(seq, 5); }
  function localize(list) { return list.map(function (e) { return { kind: e.kind, action: P(e.action), at: e.at, actor: P(e.actor), note: P(e.note) }; }); }
  function initial(o) { return P(o).replace(/^(د\.|م\.|أ\.|Dr\.|Eng\.|Ms\.)\s*/, '').charAt(0); }

  var toastTimer, setToastRef;
  function toast(msg) { if (setToastRef) { setToastRef(msg); clearTimeout(toastTimer); toastTimer = setTimeout(function () { setToastRef(null); }, 2800); } }
  function copy(text) {
    try { navigator.clipboard.writeText(text).then(function () { toast(T('اتنسخ الرابط', 'Link copied')); }, function () { toast(T('حدّد الرابط وانسخه', 'Select the link and copy it')); }); }
    catch (e) { toast(T('حدّد الرابط وانسخه', 'Select the link and copy it')); }
  }

  function applyLang(l) { store.lang = l; A.setLang(l); var el = document.getElementById('app'); el.dir = l === 'en' ? 'ltr' : 'rtl'; el.lang = l; document.documentElement.lang = l; emit(); }
  function applyTheme(t) { store.theme = t; if (t === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); emit(); }

  // ───────────────────────── routing ─────────────────────────
  function useRoute() {
    var s = useState(location.hash.slice(1) || 'login');
    useEffect(function () { var f = function () { s[1](location.hash.slice(1) || 'login'); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return function () { window.removeEventListener('hashchange', f); }; }, []);
    return s[0];
  }
  function go(r) { if (location.hash.slice(1) === r) { window.dispatchEvent(new HashChangeEvent('hashchange')); } else { location.hash = r; } }

  // ───────────────────────── small pieces ─────────────────────────
  function Card(p) { return h('section', { className: 'ai-card' + (p.enter ? ' enter' : ''), style: p.style }, p.title ? h('h2', { className: 'card-h' }, p.title, p.extra || null) : null, p.children); }
  function PageHead(p) {
    return h('div', { className: 'ph enter' },
      h('div', { style: { minWidth: 0 } },
        p.crumbs ? h('nav', { className: 'crumbs', 'aria-label': T('مسار التنقل', 'Breadcrumb') }, p.crumbs.map(function (c, i) {
          return h(React.Fragment, { key: i }, i ? h('span', { 'aria-hidden': 'true' }, en() ? '›' : '‹') : null, c[1] ? h('a', { href: '#' + c[1] }, c[0]) : h('span', null, c[0]));
        })) : null,
        h('h1', null, p.title), p.sub ? h('p', { className: 'ph-sub' }, p.sub) : null),
      h('div', { className: 'ph-actions' }, p.children));
  }
  function Notice(p) { return h('div', { className: 'notice ' + (p.tone || ''), role: p.tone === 'bad' ? 'alert' : 'status' }, h(A.Icon, { name: p.icon || 'file-text' }), h('div', null, p.children)); }
  function linkBtn(label, route, variant, icon, size) { return h(A.Button, { variant: variant || 'outline', size: size || 'sm', icon: icon, onClick: function () { go(route); } }, label); }
  function Meter(p) { return h('div', { className: 'meter ' + (p.tone || ''), role: 'meter', 'aria-valuenow': p.value, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': p.label }, h('i', { style: { width: Math.max(0, Math.min(100, p.value)) + '%' } })); }
  function Ring(p) {
    var r = 50, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, p.value));
    return h('svg', { className: 'ring', viewBox: '0 0 120 120', role: 'img', 'aria-label': p.label + ' ' + v },
      h('circle', { className: 'bg', cx: 60, cy: 60, r: r }),
      h('circle', { className: 'fg', cx: 60, cy: 60, r: r, strokeDasharray: c, strokeDashoffset: c * (1 - v / 100), transform: 'rotate(-90 60 60)' }),
      h('text', { x: 60, y: 62, textAnchor: 'middle' }, String(v)), h('text', { className: 'sub', x: 60, y: 82, textAnchor: 'middle' }, '/100'));
  }
  var INST = { ar: 'المعهد الأمريكي للدراسات التطبيقية للسياحة والبحوث الإدارية', en: 'American Institute of Applied Education for Tourism & Administrative Research' };
  function vlink(code) { return 'https://aiaetar.com/' + store.lang + '/verify/' + code; }
  function QR(p) {
    return h('div', { className: 'qr-card' + (p.big ? ' big' : '') },
      h(A.QRCode, { value: vlink(p.code), logoSrc: SEAL, label: T('رمز QR للتحقق من الوثيقة ', 'QR code to verify document ') + p.code }),
      p.plain ? null : h('div', { className: 'qr-cap' }, h('b', null, T('امسح للتحقق', 'Scan to verify')), h('span', { className: 'ai-mono' }, p.code)));
  }
  // Certificate content per approved model, worded exactly as the institute's certificate package.
  var PARTNERS = [{ src: 'img/nqi-eos.jpg', alt: 'المعهد القومي للجودة وهيئة المواصفات والجودة', label: 'المعهد القومي للجودة (NQI) وهيئة المواصفات والجودة' }, { src: 'img/oxford.jpg', alt: 'كلية أكسفورد للاقتصاد', label: 'كلية أكسفورد للاقتصاد' }];
  var ISO_REFS = ['ISO 9001:2015', 'ISO 14001:2015', 'ISO 45001:2018', 'ISO 22000:2018', 'ISO 19011'];
  var AI_IMS = 'AIAETAR – QMS – IMS', STMT = 'يشهد المعهد الأمريكي للدراسات التطبيقية للسياحة والبحوث الإدارية بأن السيد / السيدة';
  function F() { return h.apply(null, [React.Fragment, null].concat([].slice.call(arguments))); }
  function B_(t) { return h('b', null, t); }
  function LTR(t) { return h('bdi', { dir: 'ltr' }, t); }
  function clean(s) { return String(s || ''); }
  var INST_AR = 'المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية';
  var DISCLAIMER = 'مستند تأهيل / تدريب صادر عن AIAETAR وفق نطاقه المبيّن، ولا يُعد اعتمادًا حكوميًا أو شهادة مطابقة ISO صادرة عن جهة منح شهادات معتمدة.';
  function fieldVal(d, k) { var f = d.fields || {}; if (f[k]) return f[k]; var prog = program(d.program); if (k === 'prog') return prog.ar; if (k === 'hours') return String(prog.hours); if (k === 'from') return d.from || d.date; if (k === 'to') return d.to || d.date; if (k === 'scope') return d.fac ? facility(d.fac).scope.ar : prog.ar; if (k === 'sites') return 'جميع الإدارات والمواقع'; if (k === 'field') return prog.ar; return '—'; }
  function fill(str, d) { return String(str).replace(/\{(\w+)\}/g, function (m, k) { return fieldVal(d, k); }); }
  function certProps(d) {
    var t = typeOf(d.type);
    return { logoSrc: SEAL, patternSrc: PATTERN, partners: [], watermark: 'mid', family: d.fac ? 'institution' : 'individual', instLabel: INST_AR,
      eyebrow: 'AIAETAR • ' + t.en.toUpperCase(), title: t.ar, statement: t.intro, name: clean(holderObj(d).ar),
      lines: [fill(t.lead, d), { text: fill(t.subject, d), strong: true }, fill(t.tail, d)],
      cells: [{ label: 'تاريخ الإصدار', value: d.date, mono: true }, { label: 'الصلاحية', value: d.expires || 'دائمة', mono: !!d.expires }].concat(d.version > 1 ? [{ label: 'الإصدار', value: 'v' + d.version, mono: true }] : []),
      note: DISCLAIMER, number: d.no, idLabel: 'رقم الشهادة', verifyUrl: vlink(d.verify), issued: d.date, status: d.status,
      signs: [['المفوض بالتوقيع', 'د. فرحات · المدير التنفيذي'], ['ختم المعهد', 'AIAETAR']] };
  }
  function CertFor(p) { return h(A.CertificateTemplate, certProps(p.doc)); }

  // ───────────────────────── preview tool (outside the design) ─────────────────────────
  function DevPanel() {
    var st = useStore();
    var o = useState(false), open = o[0], setOpen = o[1];
    useEffect(function () { function k(e) { if (e.key === 'Escape') setOpen(false); } document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); }; }, []);
    function pick(r) { store.role = r; emit(); var cur = location.hash.slice(1); if (cur !== 'verify' && cur !== 'login' && cur !== 'logout') go('home'); toast(T('بقيت بتشوف المنصة كـ ', 'Now viewing as ') + roleName(r)); }
    return h('div', { className: 'dev' + (open ? ' open' : ''), dir: st.lang === 'en' ? 'ltr' : 'rtl' },
      open ? h('div', { className: 'dev-panel', role: 'dialog', 'aria-label': T('أداة المعاينة', 'Preview tool') },
        h('div', { className: 'dev-h' }, h('b', null, 'PROTOTYPE'), h('span', null, T('أداة معاينة، مش جزء من التصميم', 'Preview tool, not part of the design'))),
        h('div', { className: 'dev-l', id: 'dev-roles-l' }, T('عرض كـ', 'View as')),
        h('div', { className: 'dev-roles', role: 'radiogroup', 'aria-labelledby': 'dev-roles-l' }, Object.keys(A.ROLES).map(function (r) {
          return h('button', { key: r, type: 'button', role: 'radio', 'aria-checked': st.role === r, className: 'dev-role', onClick: function () { pick(r); } },
            h('span', { className: 'dev-dot', 'aria-hidden': 'true' }), roleName(r), r === 'ceo' ? h('small', null, T('افتراضي', 'default')) : null);
        })),
        h('div', { className: 'dev-l' }, T('انتقال سريع', 'Jump to')),
        h('div', { className: 'dev-links' },
          h('a', { href: '#login' }, T('الدخول', 'Sign in')), h('a', { href: '#home' }, T('اللوحة', 'Dashboard')), h('a', { href: '#verify' }, T('التحقق العام', 'Public verify')), h('a', { href: '#mag' }, T('المجلة', 'Magazine')), h('a', { href: '#pay-PAY-0044' }, T('رفع إيصال', 'Upload receipt')))) : null,
      h('button', { type: 'button', className: 'dev-fab', 'aria-expanded': open, 'aria-label': T('أداة المعاينة · عرض كـ: ', 'Preview tool · View as: ') + roleName(st.role), title: T('عرض كـ: ', 'View as: ') + roleName(st.role), onClick: function () { setOpen(!open); } },
        h(A.Icon, { name: 'sliders-horizontal' }), h('span', null, T('عرض كـ: ', 'View as: ') + roleName(st.role))));
  }

  // language + theme controls that belong to the real interface
  function LangBtn(p) {
    var st = useStore();
    return h('button', { type: 'button', className: 'hbtn' + (p.onDark ? ' dark' : ''), title: st.lang === 'ar' ? 'English' : 'العربية', 'aria-label': st.lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية', onClick: function () { applyLang(st.lang === 'ar' ? 'en' : 'ar'); } },
      h(A.Icon, { name: 'languages' }), h('span', { className: 'hbtn-t' }, st.lang === 'ar' ? 'EN' : 'ع'));
  }
  function ThemeBtn(p) {
    var st = useStore();
    var next = { system: 'dark', dark: 'light', light: 'system' }[st.theme];
    var icon = { system: 'monitor', dark: 'moon', light: 'sun' }[st.theme];
    var label = { system: T('المظهر: تلقائي', 'Theme: auto'), dark: T('المظهر: داكن', 'Theme: dark'), light: T('المظهر: فاتح', 'Theme: light') }[st.theme];
    return h('button', { type: 'button', className: 'hbtn theme' + (p.onDark ? ' dark' : ''), title: label, 'aria-label': label, onClick: function () { applyTheme(next); } }, h(A.Icon, { name: icon }));
  }

  // ───────────────────────── header ─────────────────────────
  function Header(p) {
    var st = useStore();
    var pn = useState(null), pop = pn[0], setPop = pn[1];
    var ref = useRef(null);
    useEffect(function () {
      function out(e) { if (ref.current && !ref.current.contains(e.target)) setPop(null); }
      function k(e) { if (e.key === 'Escape') setPop(null); }
      document.addEventListener('mousedown', out); document.addEventListener('keydown', k);
      return function () { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', k); };
    }, []);
    var unread = st.notes.filter(function (x) { return x.unread; }).length;
    var name = P(me());
    return h('header', { className: 'hdr' },
      h('button', { type: 'button', className: 'hbtn menu-btn', 'aria-label': T('القائمة', 'Menu'), title: T('القائمة', 'Menu'), onClick: p.onMenu }, h(A.Icon, { name: 'menu' })),
      h('div', { className: 'hdr-title' }, h('span', { className: 'hdr-eyebrow' }, 'AIAETAR · ' + T('لوحة التحكم المركزية', 'Central control panel')), h('b', null, p.title)),
      h('button', { type: 'button', className: 'searchbox', onClick: p.onSearch, 'aria-label': T('بحث سريع', 'Quick search') }, h(A.Icon, { name: 'search' }), h('span', { className: 'sb-t' }, T('ابحث عن قسم أو وثيقة أو متدرب', 'Search sections, documents or trainees')), h('span', { className: 'sb-s' }, T('ابحث', 'Search')), h('kbd', null, 'Ctrl K')),
      h('div', { className: 'hdr-actions', ref: ref },
        h('button', { type: 'button', className: 'hbtn search-icon', 'aria-label': T('بحث', 'Search'), title: T('بحث', 'Search'), onClick: p.onSearch }, h(A.Icon, { name: 'search' })),
        h(LangBtn), h(ThemeBtn),
        h('button', { type: 'button', className: 'hbtn', 'aria-label': T('الإشعارات', 'Notifications') + (unread ? ' (' + unread + ')' : ''), title: T('الإشعارات', 'Notifications'), 'aria-expanded': pop === 'notes', onClick: function () { setPop(pop === 'notes' ? null : 'notes'); } },
          h(A.Icon, { name: 'bell' }), unread ? h('span', { className: 'hbadge ai-mono', 'aria-hidden': 'true' }, String(unread)) : null),
        h('span', { className: 'hdr-sep', 'aria-hidden': 'true' }),
        h('button', { type: 'button', className: 'user-chip', 'aria-expanded': pop === 'user', 'aria-haspopup': 'menu', onClick: function () { setPop(pop === 'user' ? null : 'user'); } },
          h('span', { className: 'av' }, initial(me())), h('span', { className: 'uc-t' }, h('b', null, name), h('small', null, roleName(st.role))), h(A.Icon, { name: 'chevron-down' })),
        pop === 'notes' ? h('div', { className: 'pop' }, h(A.NotificationList, {
          items: st.notes.slice(0, 6).map(function (x) { return { title: P(x.title), body: P(x.body), time: x.time, unread: x.unread }; }),
          onMarkAll: function () { st.notes.forEach(function (x) { x.unread = false; }); emit(); },
          onOpen: function (x, i) { var nn = st.notes[i]; nn.unread = false; setPop(null); emit(); if (nn.go) go(nn.go); } })) : null,
        pop === 'user' ? h('div', { className: 'pop menu', role: 'menu' },
          h('div', { className: 'menu-h' }, h('span', { className: 'av lg' }, initial(me())), h('div', null, h('b', null, name), h('small', { className: 'ai-mono' }, ({ ceo: 'ceo', education: 'education', quality: 'quality', certificates: 'certificates', trainer: 'r.fouad', trainee: 'trainee', facility: 'facility' }[st.role]) + '@aiaetar.com'), h(A.RoleBadge, { role: st.role }))),
          h('button', { type: 'button', role: 'menuitem', className: 'menu-i', onClick: function () { setPop(null); toast(T('الملف الشخصي ضمن إعدادات الحساب', 'Profile lives in account settings')); } }, h(A.Icon, { name: 'user' }), T('الملف الشخصي', 'Profile')),
          st.perms[st.role].indexOf('users') !== -1 ? h('button', { type: 'button', role: 'menuitem', className: 'menu-i', onClick: function () { setPop(null); go('s-users'); } }, h(A.Icon, { name: 'settings' }), T('المستخدمون والصلاحيات', 'Users & permissions')) : null,
          h('div', { className: 'menu-sep', role: 'separator' }),
          h('button', { type: 'button', role: 'menuitem', className: 'menu-i danger', onClick: function () { setPop(null); go('logout'); } }, h(A.Icon, { name: 'log-out' }), T('تسجيل الخروج', 'Sign out'))) : null));
  }

  // ───────────────────────── sign-out page ─────────────────────────
  function Logout() {
    var st = useStore();
    var d = useState(false), done = d[0], setDone = d[1];
    var name = P(me());
    function out() { log('view', txt('تسجيل خروج', 'Signed out')); emit(); setDone(true); }
    return h('div', { className: 'site-scope' },
      h('div', { className: 'pub-bar' }, h('div', { className: 'pub-brand' }, h('img', { src: SEAL, alt: '' }), h('b', null, 'AIAETAR')), h('div', { className: 'ai-row' }, h(LangBtn, { onDark: true }))),
      h('div', { className: 'logout enter' },
        h('div', { className: 'ai-card logout-card' },
          h('div', { className: 'lo-ic' + (done ? ' ok' : '') }, h(A.Icon, { name: done ? 'circle-check' : 'log-out' })),
          done ? h(React.Fragment, null,
            h('h1', null, T('تم تسجيل الخروج', 'You are signed out')),
            h('p', null, T('اتقفلت جلستك بأمان واتسجلت العملية في سجل التدقيق. لو الجهاز ده مشترك، اقفل المتصفح.', 'Your session was closed safely and recorded in the audit log. On a shared device, close the browser.')),
            h('div', { className: 'lo-actions' }, h(A.Button, { variant: 'primary', size: 'lg', icon: 'log-in', onClick: function () { go('login'); } }, T('تسجيل الدخول مرة أخرى', 'Sign in again')), linkBtn(T('صفحة التحقق العامة', 'Public verification'), 'verify', 'outline', 'qr-code', 'lg'))) :
          h(React.Fragment, null,
            h('h1', null, T('تسجيل الخروج من لوحة التحكم؟', 'Sign out of the control panel?')),
            h('div', { className: 'lo-who' }, h('span', { className: 'av' }, initial(me())), h('div', null, h('b', null, name), h('small', null, roleName(st.role)))),
            h('p', null, T('أي تعديل مش محفوظ في الصفحات المفتوحة هيضيع.', 'Any unsaved changes on open pages will be lost.')),
            h('div', { className: 'lo-actions' }, h(A.Button, { variant: 'danger', size: 'lg', icon: 'log-out', onClick: out }, T('تسجيل الخروج', 'Sign out')), linkBtn(T('رجوع للوحة التحكم', 'Back to the control panel'), 'home', 'ghost', null, 'lg'))))));
  }

  // ───────────────────────── login ─────────────────────────
  function Login() {
    var st = useStore();
    var e = useState('officer@aiaetar.com'), email = e[0], setEmail = e[1];
    var pw = useState('prototype'), pass = pw[0], setPass = pw[1];
    var sh = useState(false), show = sh[0], setShow = sh[1];
    var er = useState(null), err = er[0], setErr = er[1];
    var ld = useState(false), loading = ld[0], setLoading = ld[1];
    var stg = useState('cred'), stage = stg[0], setStage = stg[1];
    var rm = useState(true), remember = rm[0], setRemember = rm[1];
    var oc = useState(''), otp = oc[0], setOtp = oc[1];
    var TWOFA = { ceo: 1, certificates: 1, it: 1 };
    function submit(ev) {
      ev.preventDefault();
      if (stage === 'otp') { if (!/^\d{6}$/.test(otp)) { setErr(T('اكتب الكود المكون من 6 أرقام من تطبيق المصادقة', 'Enter the 6-digit code from your authenticator app')); return; } setErr(null); setLoading(true); setTimeout(function () { log('view', txt('تسجيل دخول بـ 2FA', 'Signed in with 2FA')); emit(); go('home'); }, 500); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setErr(T('اكتب بريد إلكتروني صحيح، زي name@aiaetar.com', 'Enter a valid email, such as name@aiaetar.com')); return; }
      if (!pass) { setErr(T('اكتب كلمة المرور', 'Enter your password')); return; }
      if (TWOFA[st.role]) { setErr(null); setStage('otp'); return; }
      setErr(null); setLoading(true);
      setTimeout(function () { log('view', txt('تسجيل دخول', 'Signed in')); emit(); go(st.role === 'trainee' || st.role === 'facility' ? 'verify' : 'home'); }, 650);
    }
    var pick = ['ceo', 'certificates', 'education', 'quality', 'it', 'editor_chief', 'editor'];
    return h('div', { className: 'site-scope' }, h('div', { className: 'login-wrap' },
      h('div', { className: 'brand-panel' },
        h('div', { className: 'inst-id' }, h('img', { src: SEAL, alt: T('شارة AIAETAR', 'AIAETAR badge') }), h('div', null, h('b', null, 'AIAETAR'), h('span', null, P(INST)))),
        h('h2', null, T('منصة التأهيل والشهادات الإلكترونية', 'Qualification and e-certificate platform')),
        h('ul', null,
          h('li', null, h(A.Icon, { name: 'award' }), T('وثائق برقم فريد ورمز تحقق وQR', 'Documents with a unique number, verification code and QR')),
          h('li', null, h(A.Icon, { name: 'history' }), T('سجل لا يُمسح: الإلغاء والاستبدال محفوظين', 'A record never erased: revocations and replacements are kept')),
          h('li', null, h(A.Icon, { name: 'shield-check' }), T('صلاحيات محددة لكل مستخدم، وكود 2FA للعمليات الحساسة', 'Permissions set per user, and a 2FA code for sensitive actions')))),
      h('div', { className: 'form-panel' }, h('div', { className: 'form-tools' }, h(LangBtn, { onDark: true }), h(ThemeBtn, { onDark: true })), h('form', { className: 'login enter', onSubmit: submit, noValidate: true },
        h('div', null, h('h1', null, T('تسجيل الدخول', 'Sign in')), h('p', { className: 'muted', style: { margin: '4px 0 0' } }, T('لوحة تحكم AIAETAR للموظفين المخوّلين.', 'AIAETAR control panel for authorized staff.'))),
        stage !== 'cred' ? null : h(A.Field, { key: 'em-' + st.lang, id: 'login-email', label: T('البريد الإلكتروني', 'Email'), type: 'email', mono: true, defaultValue: email, onChange: function (x) { setEmail(x.target.value); setErr(null); }, error: err && err.indexOf('@') !== -1 ? err : undefined }),
        stage !== 'cred' ? null : h('div', { className: 'pw' },
          h(A.Field, { key: 'pw-' + show + st.lang, id: 'login-pass', label: T('كلمة المرور', 'Password'), type: show ? 'text' : 'password', defaultValue: pass, onChange: function (x) { setPass(x.target.value); setErr(null); }, error: err && err.indexOf('@') === -1 ? err : undefined }),
          h('button', { type: 'button', className: 'icon-btn', style: { bottom: err && err.indexOf('@') === -1 ? 27 : 1 }, 'aria-label': show ? T('إخفاء كلمة المرور', 'Hide password') : T('إظهار كلمة المرور', 'Show password'), 'aria-pressed': show, onClick: function () { setShow(!show); } }, h(A.Icon, { name: 'eye' }))),
        stage !== 'cred' ? h('div', { className: 'stack' }, h(Notice, { icon: 'shield-check' }, T('دورك بيطلب التحقق بخطوتين. افتح تطبيق المصادقة واكتب الكود.', 'Your role requires two-step verification. Open your authenticator app and enter the code.')),
          h('div', { className: 'ai-field' + (err ? ' ai-field-error' : '') }, h('label', { className: 'ai-field-label', htmlFor: 'login-otp' }, T('كود التحقق', 'Verification code')), h('input', { id: 'login-otp', className: 'ai-input ai-mono su-code', inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6, autoFocus: true, value: otp, onChange: function (x) { setOtp(x.target.value.replace(/\D/g, '')); setErr(null); } }), h('div', { className: 'ai-field-hint' }, err || T('في النموذج أي 6 أرقام بتنفع. أو استخدم كود استرداد.', 'In the prototype any 6 digits work. Or use a recovery code.'))),
          h(A.Button, { variant: 'ghost', type: 'button', onClick: function () { setStage('cred'); setOtp(''); setErr(null); } }, T('رجوع', 'Back'))) :
        h('div', null, h('div', { className: 'ai-field-label', style: { marginBottom: 6 } }, T('ادخل كـ (للمعاينة)', 'Sign in as (preview)')),
          h('div', { className: 'rolepick' }, pick.map(function (r) { return h('button', { key: r, type: 'button', className: 'chip', 'aria-pressed': st.role === r, onClick: function () { store.role = r; emit(); } }, roleName(r)); }))),
        stage === 'cred' ? h('label', { className: 'ack' }, h('input', { type: 'checkbox', checked: remember, onChange: function (x) { setRemember(x.target.checked); } }), h('span', null, T('تذكّرني على الجهاز ده (لحد 24 ساعة)', 'Remember me on this device (up to 24 hours)'))) : null,
        h(A.Button, { variant: 'primary', size: 'lg', type: 'submit', disabled: loading }, loading ? h('span', { className: 'spinner', 'aria-hidden': 'true' }) : null, loading ? T('جارٍ الدخول', 'Signing in') : stage === 'otp' ? T('تأكيد الدخول', 'Confirm sign-in') : T('دخول', 'Sign in')),
        h('p', { className: 'sample', style: { margin: 0 } }, T('نموذج أولي: أي بريد صحيح وكلمة مرور بتدخلك.', 'Prototype: any valid email and password signs you in.'), ' ', h('a', { href: '#verify', style: { color: 'var(--accent-ink)' } }, T('بتتحقق من شهادة؟', 'Verifying a certificate?')))))));
  }

  // ───────────────────────── command palette ─────────────────────────
  function Palette(p) {
    var st = useStore();
    var q = useState(''), query = q[0], setQuery = q[1];
    var s = useState(0), sel = s[0], setSel = s[1];
    var inp = useRef(null);
    useEffect(function () { inp.current && inp.current.focus(); }, []);
    var items = [];
    var allowed = st.perms[st.role];
    A.SECTIONS.forEach(function (x) { if (allowed.indexOf(x.id) !== -1) items.push({ g: T('الأقسام', 'Sections'), icon: x.icon, label: sectionName(x.id), route: 's-' + x.id }); });
    if (CAN_ISSUE[st.role]) { items.push({ g: T('إجراءات', 'Actions'), icon: 'award', label: T('إصدار وثيقة', 'Issue a document'), route: 'issue' }); items.push({ g: T('إجراءات', 'Actions'), icon: 'upload', label: T('إصدار جماعي من Excel', 'Bulk issue from Excel'), route: 'bulk' }); }
    items.push({ g: T('إجراءات', 'Actions'), icon: 'qr-code', label: T('صفحة التحقق العامة', 'Public verification page'), route: 'verify' });
    if (allowed.indexOf('certificates') !== -1) st.docs.forEach(function (d) { items.push({ g: T('الوثائق', 'Documents'), icon: 'file-text', label: holder(d) + ' · ' + P(typeOf(d.type)), hint: d.no, route: 'doc-' + d.id }); });
    if (allowed.indexOf('individuals') !== -1) PEOPLE.forEach(function (x) { items.push({ g: T('الأفراد', 'Individuals'), icon: 'users', label: P(x.name), hint: 'AIAETAR-' + x.id, route: 'tr-' + x.id }); });
    var ql = query.trim().toLowerCase();
    var list = items.filter(function (i) { return !ql || (i.label + ' ' + (i.hint || '')).toLowerCase().indexOf(ql) !== -1; }).slice(0, 14);
    var cur = Math.min(sel, Math.max(0, list.length - 1));
    function pick(i) { p.onClose(); go(i.route); }
    function key(e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel(Math.min(cur + 1, list.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(Math.max(cur - 1, 0)); }
      else if (e.key === 'Enter' && list[cur]) { e.preventDefault(); pick(list[cur]); }
      else if (e.key === 'Escape') p.onClose();
    }
    var lastG = null;
    return h('div', { className: 'overlay', onClick: function (e) { if (e.target === e.currentTarget) p.onClose(); } },
      h('div', { className: 'cmd', role: 'dialog', 'aria-modal': 'true', 'aria-label': T('بحث سريع', 'Quick search') },
        h('div', { className: 'cmd-in' }, h(A.Icon, { name: 'search' }),
          h('input', { ref: inp, id: 'cmd-q', value: query, placeholder: T('ابحث عن قسم أو وثيقة أو متدرب', 'Search sections, documents or trainees'), 'aria-label': T('بحث', 'Search'), role: 'combobox', 'aria-expanded': true, 'aria-controls': 'cmd-list', 'aria-activedescendant': list[cur] ? 'cmd-' + cur : undefined,
            onChange: function (e) { setQuery(e.target.value); setSel(0); }, onKeyDown: key }),
          h('kbd', { className: 'ai-mono small muted' }, 'Esc')),
        h('div', { className: 'cmd-list', id: 'cmd-list', role: 'listbox' }, list.length ? list.map(function (i, n) {
          var head = i.g !== lastG ? h('div', { key: 'g' + n, className: 'cmd-g' }, i.g) : null; lastG = i.g;
          return [head, h('button', { key: n, id: 'cmd-' + n, type: 'button', role: 'option', 'aria-selected': n === cur, className: 'cmd-i', onMouseEnter: function () { setSel(n); }, onClick: function () { pick(i); } },
            h(A.Icon, { name: i.icon }), h('span', null, i.label), i.hint ? h('small', null, i.hint) : null)];
        }) : h('div', { className: 'cmd-empty' }, T('مفيش نتايج. جرّب رقم وثيقة أو اسم.', 'No results. Try a document number or a name.')))));
  }

  // ───────────────────────── dashboard shell ─────────────────────────
  function Shell(p) {
    var st = useStore();
    var o = useState(false), menu = o[0], setMenu = o[1];
    var c = useState(false), cmd = c[0], setCmd = c[1];
    useEffect(function () {
      function k(e) { if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); setCmd(true); } }
      document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); };
    }, []);
    var allowed = st.perms[st.role];
    var pendingN = st.docs.filter(function (d) { return d.status === 'pending'; }).length;
    var sections = A.SECTIONS.filter(function (s) { return allowed.indexOf(s.id) !== -1; }).map(function (s) {
      var ac = approvalsCount(st), inb = st.inbox.filter(function (x) { return x.status === 'new'; }).length;
      return s.id === 'approvals' && ac ? Object.assign({}, s, { count: ac }) : s.id === 'inbox' && inb ? Object.assign({}, s, { count: inb }) : s.id === 'certificates' && pendingN && !CAN_APPROVE[st.role] ? Object.assign({}, s, { count: pendingN }) : s;
    });
    return h('div', { className: 'shell' },
      h('div', { className: 'side-wrap' + (menu ? ' open' : ''), onClick: function (e) { if (e.target === e.currentTarget) setMenu(false); } },
        h(A.Sidebar, { key: st.role + ':' + p.active + ':' + st.lang + ':' + allowed.join(), active: p.active, logoSrc: SEAL, sections: sections, user: { name: P(me()), role: roleName(st.role) },
          onSelect: function (id) { setMenu(false); go(id === 'home' ? 'home' : 's-' + id); } })),
      h('main', null,
        h('div', { className: 'inst-strip' }, h('img', { src: SEAL, alt: '' }), h('div', null, h('b', null, 'AIAETAR'), h('span', null, P(INST))), h('span', { className: 'inst-badge' }, 'QMS · IMS')),
        h(Header, { title: p.title, onMenu: function () { setMenu(true); }, onSearch: function () { setCmd(true); } }),
        p.children),
      cmd ? h(Palette, { onClose: function () { setCmd(false); } }) : null);
  }

  function NoAccess() {
    return h(Card, { title: T('القسم ده مش ضمن صلاحيات دورك', 'This section is outside your role\'s permissions'), enter: true },
      h('p', { className: 'muted', style: { margin: 0 } }, T('غيّر الدور من شريط المعاينة، أو ارجع للرئيسية.', 'Switch the role from the prototype bar, or go back home.')),
      h('div', { className: 'panel-actions' }, linkBtn(T('الرئيسية', 'Home'), 'home', 'navy')));
  }

  // ───────────────────────── home ─────────────────────────
  function approve(d, quiet) {
    if (d.pendingVersion) {
      var pv = d.pendingVersion; d.versions = d.versions || []; d.versions.push({ v: d.version || 1, date: d.date, sha: '7c1d…' + pad(seq % 1000, 3) + 'e', note: pv.reason });
      d.version = pv.v; d.holderObj = pv.holderObj; d.date = today(); delete d.pendingVersion;
      d.history.unshift({ kind: 'approve', action: txt('اعتماد التصحيح v' + d.version + ' بنفس الرقم', 'Correction v' + d.version + ' approved, same number'), at: now(), actor: actor() });
      log('approve', txt('اعتماد تصحيح ' + d.no + ' v' + d.version, 'Approved correction ' + d.no + ' v' + d.version));
    } else {
      d.status = 'valid'; d.date = today();
      if (!d.expires) { var m = VALIDITY[d.type] || program(d.program).validity; if (m) d.expires = addMonths(today(), m); }
      d.history.unshift({ kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: now(), actor: actor(), note: isDelegate() ? txt('بالتفويض من د. فرحات', 'Under Dr. Farhat\'s delegation') : undefined });
      log('approve', txt('اعتماد ' + d.no, 'Approved ' + d.no)); notify(txt('اتعتمدت وثيقة', 'Document approved'), txt(d.no, d.no), 'doc-' + d.id);
    }
    if (!quiet) { emit(); toast(T('اتعتمدت الوثيقة وبقت متاحة للتحقق', 'Approved. The document is now verifiable')); }
  }
  // ── charts: smooth monotone curves (no overshoot), gradient areas, crosshair + tooltip ──
  var CHART_SEQ = 0;
  function useUid(pfx) { return useMemo(function () { return pfx + (++CHART_SEQ); }, []); }
  function smoothPath(pts) {
    var n = pts.length; if (n < 2) return '';
    var dx = [], s = [], m = [];
    for (var i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; s[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
    m[0] = s[0]; m[n - 1] = s[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2;
    for (i = 0; i < n - 1; i++) { if (s[i] === 0) { m[i] = m[i + 1] = 0; continue; } var a = m[i] / s[i], b = m[i + 1] / s[i], t = a * a + b * b; if (t > 9) { t = 3 / Math.sqrt(t); m[i] = t * a * s[i]; m[i + 1] = t * b * s[i]; } }
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) { var h3 = dx[i] / 3; d += ' C' + (pts[i][0] + h3).toFixed(1) + ' ' + (pts[i][1] + m[i] * h3).toFixed(1) + ' ' + (pts[i + 1][0] - h3).toFixed(1) + ' ' + (pts[i + 1][1] - m[i + 1] * h3).toFixed(1) + ' ' + pts[i + 1][0].toFixed(1) + ' ' + pts[i + 1][1].toFixed(1); }
    return d;
  }
  var MONTHS = { ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
  function month(i) { return MONTHS[en() ? 'en' : 'ar'][i % 12]; }
  function Spark(p) {
    var uid = useUid('sp'), hv = useState(null), hi = hv[0], setHi = hv[1];
    var v = p.data, W = 200, H = 52, mx = Math.max.apply(null, v), mn = Math.min.apply(null, v), span = (mx - mn) || 1;
    var pts = v.map(function (x, i) { return [3 + i * ((W - 6) / (v.length - 1)), H - 6 - ((x - mn) / span) * (H - 16)]; });
    var line = smoothPath(pts), k = hi == null ? pts.length - 1 : hi, q = pts[k];
    function move(e) { var r = e.currentTarget.getBoundingClientRect(); var x = (e.clientX - r.left) / r.width * W; setHi(Math.max(0, Math.min(pts.length - 1, Math.round((x - 3) / ((W - 6) / (pts.length - 1)))))); }
    var off = (12 - v.length);
    return h('div', { className: 'spark-wrap' },
      h('svg', { className: 'spark', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', 'aria-hidden': 'true', onPointerMove: move, onPointerLeave: function () { setHi(null); } },
        h('defs', null, h('linearGradient', { id: uid, x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop', { offset: 0, className: 'spark-g0' }), h('stop', { offset: 1, className: 'spark-g1' }))),
        h('path', { d: line + ' L' + pts[pts.length - 1][0] + ' ' + H + ' L' + pts[0][0] + ' ' + H + ' Z', fill: 'url(#' + uid + ')' }),
        h('path', { className: 'spark-l', d: line, pathLength: 1 }),
        hi != null ? h('line', { className: 'spark-x', x1: q[0], x2: q[0], y1: 0, y2: H }) : null),
      h('span', { className: 'spark-dot', style: { left: (q[0] / W * 100) + '%', top: (q[1] / H * 100) + '%' } }),
      hi != null ? h('span', { className: 'spark-tip' + (q[0] / W > .6 ? ' flip' : ''), style: { left: (q[0] / W * 100) + '%' } }, h('b', { className: 'ai-mono' }, v[k].toLocaleString('en-US')), ' ', month(k + off)) : null);
  }
  // Monthly issue trend: wavy area for this year, dashed line for last year, same unit (documents) on one axis.
  function TrendChart(p) {
    var uid = useUid('tr'), hv = useState(null), hi = hv[0], setHi = hv[1], tb = useState(false), table = tb[0], setTable = tb[1], rg = useState(12), range = rg[0], setRange = rg[1];
    var box = useRef(null), ws = useState(760), cw = ws[0], setCw = ws[1];
    useEffect(function () { var el = box.current; if (!el || !window.ResizeObserver) return; var ro = new ResizeObserver(function (e) { var w = Math.round(e[0].contentRect.width); if (w > 0) setCw(Math.max(280, w)); }); ro.observe(el); return function () { ro.disconnect(); }; }, [table]);
    var from = 12 - range, series = p.series.map(function (s) { return Object.assign({}, s, { data: s.data.slice(from) }); });
    var W = cw, H = cw < 560 ? 230 : 280, L = 40, Rp = cw < 560 ? 52 : 64, T_ = 18, Bt = 36, n = range;
    var all = []; series.forEach(function (s) { s.data.forEach(function (x) { if (x != null) all.push(x); }); });
    var top = Math.ceil(Math.max.apply(null, all) * 1.12 / 50) * 50, ticks = [0, top / 4, top / 2, top * 3 / 4, top];
    function X(i) { return L + i * ((W - L - Rp) / (n - 1)); } function Y(v) { return T_ + (H - T_ - Bt) * (1 - v / top); }
    var geo = series.map(function (s) { var pts = []; s.data.forEach(function (x, i) { if (x != null) pts.push([X(i), Y(x)]); }); return { s: s, pts: pts, d: smoothPath(pts) }; });
    function move(e) { var r = e.currentTarget.getBoundingClientRect(); var x = (e.clientX - r.left) / r.width * W; setHi(Math.max(0, Math.min(n - 1, Math.round((x - L) / ((W - L - Rp) / (n - 1)))))); }
    function key(e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var d = e.key === 'ArrowRight' ? 1 : -1; setHi(hi == null ? n - 1 : Math.max(0, Math.min(n - 1, hi + d))); } if (e.key === 'Escape') setHi(null); }
    var sum = function (s) { return s.data.reduce(function (a, x) { return a + (x || 0); }, 0); };
    var tipLeft = hi == null ? 0 : X(hi) / W * 100;
    return h('div', { className: 'trend' },
      h('div', { className: 'trend-bar' },
        h('div', { className: 'trend-legend' }, series.map(function (s) { return h('span', { key: s.key, className: 'tl-item' }, h('i', { className: 'tl-sw ' + s.cls }), s.label, h('b', { className: 'ai-mono' }, sum(s).toLocaleString('en-US'))); })),
        h('div', { className: 'seg-sm', role: 'group', 'aria-label': T('الفترة', 'Range') },
          [[6, T('6 أشهر', '6 months')], [12, T('12 شهر', '12 months')]].map(function (o) { return h('button', { key: o[0], type: 'button', 'aria-pressed': range === o[0], onClick: function () { setRange(o[0]); setHi(null); } }, o[1]); }),
          h('button', { type: 'button', 'aria-pressed': table, onClick: function () { setTable(!table); } }, h(A.Icon, { name: 'rows-3' }), T('جدول', 'Table')))),
      table ? h('div', { className: 'trend-table' }, h('table', null,
        h('thead', null, h('tr', null, h('th', null, T('الشهر', 'Month')), series.map(function (s) { return h('th', { key: s.key }, s.label); }))),
        h('tbody', null, series[0].data.map(function (_, i) { return h('tr', { key: i }, h('td', null, month(from + i)), series.map(function (s) { return h('td', { key: s.key, className: 'ai-mono' }, s.data[i] == null ? '—' : s.data[i].toLocaleString('en-US')); })); })))) :
      h('div', { className: 'trend-plot', ref: box },
        h('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', tabIndex: 0, 'aria-label': p.label + '. ' + T('استخدم الأسهم لعرض كل شهر', 'Use the arrow keys to read each month'), onPointerMove: move, onPointerLeave: function () { setHi(null); }, onKeyDown: key, onBlur: function () { setHi(null); } },
          h('defs', null, h('linearGradient', { id: uid, x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop', { offset: 0, className: 'tr-g0' }), h('stop', { offset: .85, className: 'tr-g1' }))),
          ticks.map(function (t, i) { return h('g', { key: i }, h('line', { className: i ? 'tr-grid' : 'tr-base', x1: L, x2: W - Rp + 8, y1: Y(t), y2: Y(t) }), h('text', { className: 'tr-yl', x: L - 10, y: Y(t) + 4, textAnchor: 'end' }, Math.round(t).toLocaleString('en-US'))); }),
          series[0].data.map(function (_, i) { var step = W < 560 ? (n <= 6 ? 2 : 3) : (n <= 6 ? 1 : 2); return (i % step === (n - 1) % step) ? h('text', { key: i, className: 'tr-xl' + (hi === i ? ' on' : ''), x: X(i), y: H - 12, textAnchor: 'middle' }, month(from + i)) : null; }),
          geo.map(function (g, gi) { var last = g.pts[g.pts.length - 1]; return h('g', { key: g.s.key, className: 'tr-s ' + g.s.cls },
            gi === 0 ? h('path', { className: 'tr-area', d: g.d + ' L' + last[0] + ' ' + Y(0) + ' L' + g.pts[0][0] + ' ' + Y(0) + ' Z', fill: 'url(#' + uid + ')' }) : null,
            h('path', { className: 'tr-line' + (g.s.dash ? ' dash' : ''), d: g.d, pathLength: 1, key: range }),
            h('circle', { className: 'tr-end', cx: last[0], cy: last[1], r: 4.5 }),
            h('text', { className: 'tr-dl', x: last[0] + 9, y: last[1] + 4 }, g.s.short)); }),
          hi != null ? h('g', null, h('line', { className: 'tr-cross', x1: X(hi), x2: X(hi), y1: T_ - 6, y2: Y(0) }),
            geo.map(function (g) { var v = g.s.data[hi]; return v == null ? null : h('circle', { key: g.s.key, className: 'tr-hot ' + g.s.cls, cx: X(hi), cy: Y(v), r: 5.5 }); })) : null),
        hi != null ? h('div', { className: 'trend-tip' + (tipLeft > 58 ? ' flip' : ''), style: { left: tipLeft + '%' }, role: 'status' },
          h('div', { className: 'tt-h' }, month(from + hi)),
          series.map(function (s) { var v = s.data[hi]; return h('div', { key: s.key, className: 'tt-r' }, h('i', { className: 'tl-sw ' + s.cls }), h('b', { className: 'ai-mono' }, v == null ? '—' : v.toLocaleString('en-US')), h('span', null, s.label)); }),
          series[0].data[hi] != null && series[1] && series[1].data[hi] ? h('div', { className: 'tt-d ai-mono' }, (function () { var d = Math.round((series[0].data[hi] - series[1].data[hi]) / series[1].data[hi] * 100); return (d >= 0 ? '+' : '') + d + '%'; })(), ' ', T('عن العام الماضي', 'vs last year')) : null) : null));
  }
  function Kpi(p) {
    var up = p.delta >= 0, good = p.invert ? !up : up;
    return h('button', { type: 'button', className: 'kpi-card enter', onClick: p.onClick, 'aria-label': p.label + ' ' + p.value },
      h('div', { className: 'kpi-top' }, h('span', { className: 'kpi-ic ' + (p.tone || '') }, h(A.Icon, { name: p.icon })), h('span', { className: 'kpi-l' }, p.label),
        p.delta != null ? h('span', { className: 'delta ' + (good ? 'up' : 'down') }, (up ? '▲ ' : '▼ ') + Math.abs(p.delta) + '%') : null),
      h('div', { className: 'kpi-v' }, p.value),
      h(Spark, { data: p.spark }),
      h('div', { className: 'kpi-f' }, p.foot));
  }
  function Donut(p) {
    var hv = useState(null), hi = hv[0], setHi = hv[1];
    var total = p.parts.reduce(function (a, x) { return a + x.v; }, 0), R0 = 56, cx0 = 75, gap = 0.045, minA = 0.14;
    var raw = p.parts.map(function (x) { return Math.max(minA, x.v / total * Math.PI * 2); }), sc = Math.PI * 2 / raw.reduce(function (a, x) { return a + x; }, 0), a0 = -Math.PI / 2;
    function arc(a, b) { var x1 = cx0 + R0 * Math.cos(a), y1 = cx0 + R0 * Math.sin(a), x2 = cx0 + R0 * Math.cos(b), y2 = cx0 + R0 * Math.sin(b); return 'M' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A' + R0 + ' ' + R0 + ' 0 ' + (b - a > Math.PI ? 1 : 0) + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2); }
    var segs = raw.map(function (r, i) { var a = a0, b = a0 + r * sc; a0 = b; return arc(a + gap / 2, b - gap / 2); });
    var cur = hi == null ? null : p.parts[hi];
    return h('div', { className: 'donut-wrap' },
      h('svg', { className: 'donut', viewBox: '0 0 150 150', role: 'img', 'aria-label': p.label, onPointerLeave: function () { setHi(null); } },
        h('circle', { className: 'donut-bg', cx: cx0, cy: cx0, r: R0 }),
        segs.map(function (d, i) { return h('path', { key: i, d: d, className: 'donut-s ' + p.parts[i].cls + (hi === i ? ' on' : hi != null ? ' dim' : ''), onPointerEnter: function () { setHi(i); } }); }),
        h('text', { className: 'donut-n', x: cx0, y: cx0 + 2, textAnchor: 'middle' }, (cur ? cur.v : total).toLocaleString('en-US')),
        h('text', { className: 'donut-t', x: cx0, y: cx0 + 21, textAnchor: 'middle' }, cur ? cur.label + ' · ' + Math.round(cur.v / total * 100) + '%' : T('وثيقة', 'documents'))),
      h('ul', { className: 'legend' }, p.parts.map(function (x, i) {
        return h('li', { key: i, className: hi === i ? 'on' : '', tabIndex: 0, onPointerEnter: function () { setHi(i); }, onPointerLeave: function () { setHi(null); }, onFocus: function () { setHi(i); }, onBlur: function () { setHi(null); } },
          h('span', { className: 'sw ' + x.cls }), h('span', null, x.label), h('b', { className: 'ai-mono' }, x.v.toLocaleString('en-US')),
          h('span', { className: 'pct ai-mono' }, Math.round(x.v / total * 100) + '%'), h('span', { className: 'lg-bar' }, h('i', { className: 'sw ' + x.cls, style: { width: Math.max(2, x.v / total * 100) + '%' } })));
      })));
  }
  function Home() {
    var st = useStore();
    var role = st.role;
    var lv = useState({}), leaving = lv[0], setLeaving = lv[1];
    if (role === 'trainer') return h(Card, { title: T('دور المدرب', 'Trainer role'), enter: true }, h('p', { className: 'muted', style: { margin: 0 } }, T('شغل المدرب (الحضور والاختبارات والنتائج) جزء من نظام التعلم الإلكتروني LMS، وده اتشال من نطاق النموذج ده.', 'The trainer\'s work (attendance, tests and results) belongs to the LMS, which is removed from this prototype\'s scope.')));
    if (role === 'it' || role === 'editor' || role === 'editor_chief') return h(RoleHome, { role: role });
    if (role === 'trainee' || role === 'facility') {
      return h(Card, { title: role === 'trainee' ? T('بوابة المتدرب', 'Trainee portal') : T('بوابة المنشأة', 'Facility portal'), enter: true },
        h('p', { className: 'muted', style: { margin: '0 0 12px' } }, T('البوابات الإلكترونية للأفراد والمنشآت ضمن المرحلة (د)، وخارج نطاق النموذج ده. المتاح للدور ده هنا هو صفحة التحقق العامة.', 'The individual and facility portals are phase D, outside this prototype. This role can use the public verification page.')),
        linkBtn(T('افتح صفحة التحقق', 'Open verification'), 'verify', 'primary', 'qr-code', 'md'));
    }
    var pending = st.docs.filter(function (d) { return d.status === 'pending'; });
    var cnt = { valid: 0, pending: 0, superseded: 0, revoked: 0 }; st.docs.forEach(function (d) { if (cnt[d.status] != null) cnt[d.status]++; });
    var allowed = st.perms[role];
    function approveRow(d) { var o = {}; o[d.id] = 1; setLeaving(Object.assign({}, leaving, o)); setTimeout(function () { approve(d); }, 280); }
    var hour = new Date().getHours();
    var name = P(me());
    var actions = [];
    if (CAN_ISSUE[role]) { actions.push(['award', T('إصدار وثيقة', 'Issue a document'), 'issue', 'primary']); actions.push(['upload', T('إصدار جماعي', 'Bulk issue'), 'bulk', 'glass']); }
    actions.push(['qr-code', T('تحقق من وثيقة', 'Verify a document'), 'verify', 'glass']);
    var upcoming = [
      { d: '18', m: T('ديسمبر', 'Dec'), t: T('مراجعة داخلية · منتجع الشاطئ', 'Internal audit · Beach Resort'), s: 'FAC-HTL-019', k: 'review', go: 's-facilities' },
      { d: '31', m: T('ديسمبر', 'Dec'), t: T('انتهاء تعاقد · مستشفى الرعاية', 'Contract ends · Care Hospital'), s: 'CTR-2026-021', k: 'contract', go: 's-contracts' },
      { d: '05', m: T('يناير', 'Jan'), t: T('تحليل فجوات F15 · مستشفى الرعاية', 'Gap analysis F15 · Care Hospital'), s: 'FAC-HSP-004', k: 'review', go: 's-quality' },
      { d: '22', m: T('مارس', 'Mar'), t: T('تجديد التأهيل · فندق النيل', 'Qualification renewal · Nile Hotel'), s: 'FAC-HTL-027', k: 'program', go: 's-facilities' }];
    var progs = [['PRG-CRS-027', 214, 3], ['PRG-DIP-004', 168, 1], ['PRG-DIP-001', 131, 0], ['PRG-CRS-019', 97, 2]];
    return h(React.Fragment, null,
      h('section', { className: 'hero-card enter' },
        h('div', { className: 'hero-main' },
          h('span', { className: 'hero-eyebrow' }, h('bdi', null, T('الثلاثاء 24 نوفمبر 2026', 'Tuesday 24 November 2026')), ' · ', roleName(role)),
          h('h1', { className: 'hero-h' }, (hour < 12 ? T('صباح الخير، ', 'Good morning, ') : T('مساء الخير، ', 'Good evening, ')) + name),
          h('p', { className: 'hero-p' }, pending.length ? (CAN_APPROVE[role] ? T('عندك ' + pending.length + ' وثيقة مستنية اعتمادك النهائي.', 'You have ' + pending.length + ' document(s) awaiting your final approval.') : T(pending.length + ' وثيقة بانتظار اعتماد د. فرحات.', pending.length + ' document(s) await Dr. Farhat\'s approval.')) : T('مفيش وثائق مستنية اعتماد. كل السجلات محدّثة.', 'Nothing awaits approval. All records are up to date.')),
          h('div', { className: 'hero-actions' }, actions.map(function (a) { return h('button', { key: a[2], type: 'button', className: 'hero-btn ' + a[3], onClick: function () { go(a[2]); } }, h(A.Icon, { name: a[0] }), a[1]); }))),
        h('div', { className: 'hero-stats' },
          [[String(CAN_APPROVE[role] ? approvalsCount(st) : pending.length), T('مستني الاعتماد', 'Awaiting approval'), CAN_APPROVE[role] ? 's-approvals' : 's-certificates'], ['14', T('صدرت اليوم', 'Issued today'), 's-certificates'], ['36', T('عملية تحقق اليوم', 'Checks today'), 'verify']].map(function (s, i) {
            return h('button', { key: i, type: 'button', className: 'hero-stat', onClick: function () { go(s[2]); } }, h('b', { className: 'ai-mono' }, s[0]), h('span', null, s[1]));
          }))),
      h('div', { className: 'kpi-grid' },
        h(Kpi, { icon: 'award', tone: 'gold', label: T('وثائق سارية', 'Valid documents'), value: (1284 + cnt.valid).toLocaleString('en-US'), delta: 12, spark: [52, 61, 58, 74, 69, 88, 92, 101, 96, 132, 118, 154], foot: T('مقارنة بالشهر الماضي', 'vs. last month'), onClick: function () { go('s-certificates'); } }),
        h(Kpi, { icon: 'users', label: T('متدربون نشطون', 'Active trainees'), value: '642', delta: 8, spark: [480, 502, 515, 540, 551, 570, 588, 596, 610, 622, 635, 642], foot: T('في 8 برامج جارية', 'across 8 running programmes'), onClick: allowed.indexOf('individuals') !== -1 ? function () { go('s-individuals'); } : undefined }),
        h(Kpi, { icon: 'qr-code', tone: 'green', label: T('عمليات التحقق', 'Verification checks'), value: '2,418', delta: 21, spark: [120, 140, 152, 149, 171, 188, 192, 210, 226, 231, 248, 262], foot: T('هذا الشهر من صفحة التحقق العامة', 'this month on the public page'), onClick: function () { go('verify'); } }),
        h(Kpi, { icon: 'shield-check', tone: 'red', label: T('عدم مطابقة مفتوحة', 'Open nonconformities'), value: '6', delta: -25, invert: true, spark: [12, 11, 11, 10, 9, 10, 9, 8, 8, 7, 8, 6], foot: T('في 2 منشأة', 'at 2 facilities'), onClick: allowed.indexOf('quality') !== -1 ? function () { go('s-quality'); } : undefined })),
      h('div', { className: 'home-grid' },
        h('section', { className: 'ai-card pro-card wide enter' },
          h('div', { className: 'pro-h' }, h('div', null, h('h2', null, T('حركة الإصدار الشهرية', 'Monthly issuing')), h('p', null, T('الوثائق الصادرة شهريًا مقارنة بالعام الماضي · أرقام توضيحية', 'Documents issued per month against last year · illustrative')))),
          h(TrendChart, { label: T('الوثائق الصادرة شهريًا في 2026 مقارنة بـ 2025', 'Documents issued per month, 2026 against 2025'), series: [
            { key: 'y26', label: T('2026', '2026'), short: '2026', cls: 'c1', data: [62, 71, 68, 84, 79, 98, 104, 112, 107, 138, 126, null] },
            { key: 'y25', label: T('2025', '2025'), short: '2025', cls: 'c2', dash: true, data: [48, 55, 61, 58, 66, 72, 70, 81, 86, 94, 90, 102] }] })),
        h('section', { className: 'ai-card pro-card enter' },
          h('div', { className: 'pro-h' }, h('div', null, h('h2', null, T('قائمة الاعتماد', 'Approval queue')), h('p', null, CAN_APPROVE[role] ? T('اعتماد نهائي بخطوة واحدة', 'One-step final approval') : T('الاعتماد النهائي لـ د. فرحات', 'Final approval by Dr. Farhat'))), h('span', { className: 'count-pill' }, String(pending.length))),
          pending.length ? h('div', { className: 'queue' }, pending.slice(0, 5).map(function (d) {
            return h('div', { key: d.id, className: 'q-row' + (leaving[d.id] ? ' leaving' : '') },
              h('span', { className: 'q-type ai-mono' }, d.type),
              h('div', { className: 'q-main' }, h('b', null, holder(d)), h('span', null, P(typeOf(d.type)), ' · ', h('span', { className: 'ai-mono' }, d.no))),
              h('div', { className: 'q-act' }, h('button', { type: 'button', className: 'icon-btn', 'aria-label': T('عرض ', 'View ') + d.no, onClick: function () { go('doc-' + d.id); } }, h(A.Icon, { name: 'eye' })),
                CAN_APPROVE[role] ? h(A.Button, { size: 'sm', icon: 'stamp', onClick: function () { go('s-approvals'); } }, T('مراجعة', 'Review')) : null));
          })) : h('div', { className: 'empty' }, h(A.Icon, { name: 'circle-check' }), h('span', null, T('مفيش وثائق مستنية اعتماد.', 'Nothing awaits approval.'))),
          h('a', { className: 'card-link', href: CAN_APPROVE[role] ? '#s-approvals' : '#s-certificates' }, CAN_APPROVE[role] ? T('افتح قائمة الاعتماد', 'Open the approval queue') : T('كل الوثائق', 'All documents'), h(A.Icon, { name: en() ? 'chevron-right' : 'chevron-left' }))),
        h('section', { className: 'ai-card pro-card enter' },
          h('div', { className: 'pro-h' }, h('div', null, h('h2', null, T('حالة الوثائق', 'Document status')), h('p', null, T('سجل الإصدار 2026 · أرقام توضيحية', '2026 issue register · illustrative')))),
          h(Donut, { label: T('توزيع حالات الوثائق', 'Document status breakdown'), parts: [
            { v: 1284 + cnt.valid, label: T('سارية', 'Valid'), cls: 'valid' }, { v: 17 + cnt.pending, label: T('بانتظار الاعتماد', 'Pending'), cls: 'pending' },
            { v: 46 + cnt.superseded, label: T('مستبدلة', 'Superseded'), cls: 'superseded' }, { v: 11 + cnt.revoked, label: T('ملغاة', 'Revoked'), cls: 'revoked' }] })),
        h('section', { className: 'ai-card pro-card enter' },
          h('div', { className: 'pro-h' }, h('div', null, h('h2', null, T('مواعيد قادمة', 'Upcoming')), h('p', null, T('مراجعات وتعاقدات وتجديدات', 'Reviews, contracts and renewals')))),
          h('div', { className: 'upc' }, upcoming.map(function (u, i) {
            return h('a', { key: i, className: 'upc-row', href: '#' + u.go }, h('span', { className: 'date-tile ' + u.k }, h('b', { className: 'ai-mono' }, u.d), h('span', null, u.m)),
              h('div', { className: 'q-main' }, h('b', null, u.t), h('span', { className: 'ai-mono' }, u.s)));
          }))),
        h('section', { className: 'ai-card pro-card enter' },
          h('div', { className: 'pro-h' }, h('div', null, h('h2', null, T('الإصدار حسب البرنامج', 'Issued by programme')), h('p', null, T('الوثائق الصادرة 2026 · أرقام توضيحية', 'Documents issued in 2026 · illustrative')))),
          h('div', { className: 'progs' }, progs.map(function (x) {
            var pg = program(x[0]);
            return h('div', { key: x[0], className: 'prog-row' },
              h('div', { className: 'prog-top' }, h('b', null, P(pg)), h('span', { className: 'ai-mono' }, String(x[1]))),
              h(Meter, { value: x[1] / 220 * 100, tone: 'gold', label: P(pg) }),
              h('div', { className: 'prog-meta' }, h('span', { className: 'ai-mono' }, pg.code), h('span', null, x[2] + T(' بانتظار الاعتماد', ' pending'))));
          }))),
        h('section', { className: 'ai-card pro-card wide enter' },
          h('div', { className: 'pro-h' }, h('div', null, h('h2', null, T('آخر العمليات', 'Recent activity')), h('p', null, T('من سجل التدقيق الإلكتروني', 'From the electronic audit log'))),
            allowed.indexOf('users') !== -1 ? h('a', { className: 'card-link', href: '#s-users', style: { margin: 0 } }, T('سجل التدقيق', 'Audit log'), h(A.Icon, { name: en() ? 'chevron-right' : 'chevron-left' })) : null),
          h(A.RecordTimeline, { events: localize(st.audit.slice(0, 5)) }))));
  }

  // ───────────────────────── generic sections ─────────────────────────
  function rowsFor(id) {
    if (id === 'individuals') return PEOPLE.map(function (x) { return { id: x.id, k: 'AIAETAR-' + x.id, name: x.name.ar, nameEn: x.name.en, nid: x.nid, gender: x.gender, birth: x.birth, nat: x.nat, gov: x.gov, address: x.address, phone: x.phone, phone2: x.phone2, email: x.email, degree: x.degree, start: x.start, prog: P(program(x.prog)), job: P(x.job), place: P(x.place), status: x.done ? T('أتمّ البرنامج', 'Completed') : T('مسجّل', 'Enrolled'), _flag: !x.done }; });
    if (id === 'users') return STAFF.map(function (u) { return Object.assign({}, u, { name: u.name.ar, nameEn: u.name.en, status: u.active ? 'active' : 'suspended' }); });
    if (id === 'facilities') return FACILITIES.map(function (x) { return { id: x.code, k: x.code, name: P(x.name), sector: P(x.sector), scope: P(x.scope), review: x.review }; });
    if (id === 'programs') return PROGRAMS.map(function (x) { var d = progData(x.code), s = progStats(d); return { id: x.code, k: x.code, name: P(d.name), kind: P(x.kind), hours: d.hours, enrolled: x.enrolled, content: s.units + T(' وحدات · ', ' units · ') + s.lessons + T(' درس', ' lessons'), pstatus: P(PSTATUS[d.status]) }; });
    if (id === 'trainers') return store.trainers.map(function (t) { var pr = trainerProgs(t.id); return Object.assign({}, t, { progs: pr.join(','), pcount: pr.length, status: t.status === 'active' ? T('نشط', 'Active') : T('إجازة', 'On leave') }); });
    if (id === 'contracts') return [
      { id: 'c1', k: 'CTR-2026-014', client: P(ex('فندق النخيل', 'Palm Hotel')), scope: T('تأهيل مؤسسي + تدريب 40 موظف', 'Organizational qualification + training 40 staff'), from: '2026-03-01', to: '2027-02-28', status: T('ساري', 'Active') },
      { id: 'c2', k: 'CTR-2026-021', client: P(ex('مستشفى الرعاية', 'Care Hospital')), scope: T('تحليل فجوات ومراجعة داخلية', 'Gap analysis and internal audit'), from: '2026-06-15', to: '2026-12-31', status: T('ينتهي قريبًا', 'Ending soon') },
      { id: 'c3', k: 'CTR-2025-033', client: P(ex('منتجع الشاطئ', 'Beach Resort')), scope: T('استشارة جودة', 'Quality consultancy'), from: '2025-09-01', to: '2026-08-31', status: T('منتهي', 'Ended') }];
    if (id === 'quality') return [
      { id: 'q1', k: 'AIAETAR-IMS-QA-RPT-012-R00', fac: P(ex('فندق النخيل', 'Palm Hotel')), kind: T('تقرير مراجعة داخلية F12', 'Internal audit report F12'), nc: 2, status: T('مغلق', 'Closed') },
      { id: 'q2', k: 'AIAETAR-IMS-QA-GAP-004-R00', fac: P(ex('مستشفى الرعاية', 'Care Hospital')), kind: T('تقرير تحليل فجوات F15', 'Gap analysis report F15'), nc: 5, status: T('قيد المتابعة', 'In follow-up') },
      { id: 'q3', k: 'AIAETAR-IMS-QA-NCR-021-R00', fac: P(ex('منتجع الشاطئ', 'Beach Resort')), kind: T('تقرير عدم مطابقة F13', 'Nonconformity report F13'), nc: 1, status: T('قيد المتابعة', 'In follow-up') }];
    return [];
  }
  function colsFor(id) {
    var c = {
      individuals: [['k', T('الرقم الأكاديمي', 'Academic no.'), 1], ['name', T('الاسم', 'Name')], ['nid', T('الرقم القومي', 'National ID'), 1], ['phone', T('الموبايل', 'Mobile'), 1], ['prog', T('البرنامج الحالي', 'Current programme')], ['status', T('الحالة', 'Status')]],
      facilities: [['k', T('كود المنشأة', 'Facility code'), 1], ['name', T('المنشأة', 'Facility')], ['sector', T('القطاع', 'Sector')], ['scope', T('نطاق التأهيل', 'Scope')], ['review', T('المراجعة القادمة', 'Next review'), 1]],
      programs: [['k', T('الكود', 'Code'), 1], ['name', T('البرنامج', 'Programme')], ['kind', T('النوع', 'Type')], ['content', T('المحتوى', 'Content')], ['hours', T('الساعات', 'Hours'), 1], ['enrolled', T('المسجلون', 'Enrolled'), 1], ['pstatus', T('الحالة', 'Status')]],
      trainers: [['name', T('المدرب', 'Trainer')], ['spec', T('التخصص', 'Specialty')], ['progs', T('البرامج المسندة', 'Assigned programmes')], ['phone', T('الموبايل', 'Mobile'), 1], ['rating', T('التقييم', 'Rating'), 1], ['status', T('الحالة', 'Status')]],
      contracts: [['k', T('رقم التعاقد', 'Contract no.'), 1], ['client', T('العميل', 'Client')], ['scope', T('نطاق العمل', 'Scope of work')], ['from', T('من', 'From'), 1], ['to', T('إلى', 'To'), 1], ['status', T('الحالة', 'Status')]],
      quality: [['k', T('رقم التقرير', 'Report no.'), 1], ['fac', T('المنشأة', 'Facility')], ['kind', T('النوع', 'Type')], ['nc', T('عدم مطابقة', 'Nonconformities'), 1], ['status', T('الحالة', 'Status')]]
    }[id];
    return c.map(function (x) { return { key: x[0], label: x[1], mono: !!x[2] }; });
  }
  var SECTION_META = {
    individuals: { add: ['إضافة متدرب', 'Add trainee'], sub: ['سجل المتدربين المسجلين فعليًا (F05) وبياناتهم وبرامجهم.', 'The register of actually enrolled trainees (F05), their data and programmes.'], filter: 'status' },
    facilities: { add: ['إضافة منشأة', 'Add facility'], sub: ['الفنادق والمنتجعات والمنشآت الصحية والشركات ونطاق تأهيلها.', 'Hotels, resorts, healthcare facilities and companies, with their qualification scope.'], filter: 'sector' },
    programs: { add: ['إضافة برنامج', 'Add programme'], sub: ['سجل البرامج التدريبية (F10): الدبلومات والدورات والبرامج الأونلاين.', 'The training programmes register (F10): diplomas, courses and online programmes.'], filter: 'kind' },
    trainers: { add: ['إضافة مدرب', 'Add trainer'], sub: ['المدربون وتخصصاتهم والبرامج المسندة لهم.', 'Trainers, their specialties and assigned programmes.'], filter: 'status' },
    contracts: { add: ['تعاقد جديد', 'New contract'], sub: ['العقود ونطاق العمل وتواريخ السريان.', 'Contracts, scope of work and validity dates.'], filter: 'status' },
    quality: { add: ['تقرير مراجعة جديد', 'New audit report'], sub: ['تقارير المراجعة الداخلية وتحليل الفجوات وحالات عدم المطابقة.', 'Internal audit, gap analysis and nonconformity reports.'], filter: 'status' }
  };
  function Section(p) {
    var st = useStore();
    var id = p.id, meta = SECTION_META[id];
    var fl = useState('all'), filter = fl[0], setFilter = fl[1];
    var cols = colsFor(id);
    var all = secRows(id);
    var opts2 = []; all.forEach(function (r) { var v = r[meta.filter]; if (v && opts2.indexOf(v) === -1) opts2.push(v); });
    var rows = all.filter(function (r) { return filter === 'all' || r[meta.filter] === filter; });
    var tableCols = cols.map(function (c) {
      if (c.key === 'status') return Object.assign({}, c, { render: function (r) { var bad = r._flag || /مسجّل|Enrolled|منتهي|Ended|إجازة|leave|متابعة|follow/.test(r.status); var mid = /قريب|soon/.test(r.status); return h('span', { className: 'ai-badge ' + (mid ? 'ai-badge-superseded' : bad ? 'ai-badge-draft' : 'ai-badge-valid') }, r.status); } });
      if ((id === 'individuals' || id === 'trainers') && c.key === 'name') return Object.assign({}, c, { render: function (r) { return h('span', { className: 'pf-cell' }, h(Avatar, { name: r.name, photo: r.photo }), h('span', null, en() && r.nameEn ? r.nameEn : r.name)); } });
      if (c.key === 'nid') return Object.assign({}, c, { render: function (r) { return h('span', { className: 'ai-mono', dir: 'ltr' }, maskNid(r.nid)); } });
      if (c.key === 'phone') return Object.assign({}, c, { render: function (r) { return h('span', { className: 'ai-mono', dir: 'ltr' }, fmtPhone(r.phone)); } });
      if (id === 'trainers' && c.key === 'progs') return Object.assign({}, c, { filterValue: function (r) { return String(r.pcount); }, render: function (r) { var cs = String(r.progs || '').split(',').filter(Boolean);
        return cs.length ? h('span', { className: 'tp-chips' }, cs.slice(0, 2).map(function (c2) { var d = progData(c2); return h('span', { key: c2, className: 'tp-chip', title: d ? P(d.name) : c2 }, d ? h('img', { src: coverOf(d), alt: '' }) : null, h('span', null, d ? P(d.name) : c2)); }), cs.length > 2 ? h('span', { className: 'tp-more ai-mono' }, '+' + (cs.length - 2)) : null) : h('span', { className: 'muted small' }, T('بدون برامج', 'None')); } });
      if (id === 'programs' && c.key === 'name') return Object.assign({}, c, { render: function (r) { var d = progData(r.id); return h('span', { className: 'prog-cell' }, d ? h('img', { src: coverOf(d), alt: '', loading: 'lazy' }) : null, h('span', null, r.name)); } });
      if (id === 'programs' && c.key === 'content') return Object.assign({}, c, { render: function (r) { var d = progData(r.id); if (!d) return r.content || '—'; var s = progStats(d); return h('span', { className: 'prog-cnt' }, h(A.Icon, { name: 'layers' }), h('span', { className: 'ai-mono' }, String(s.units)), ' · ', h(A.Icon, { name: 'circle-play' }), h('span', { className: 'ai-mono' }, String(s.lessons))); } });
      if (id === 'programs' && c.key === 'pstatus') return Object.assign({}, c, { render: function (r) { var d = progData(r.id); var pub = d ? d.status === 'published' : true; return h('span', { className: 'ai-badge ' + (pub ? 'ai-badge-valid' : 'ai-badge-draft') }, d ? P(PSTATUS[d.status]) : r.pstatus || ''); } });
      if (c.key === 'nc') return Object.assign({}, c, { render: function (r) { return h('span', { className: 'ai-badge ' + (Number(r.nc) > 2 ? 'ai-badge-revoked' : 'ai-badge-pending') }, h('span', { className: 'ai-mono' }, String(r.nc))); } });
      return c;
    });
    return h(React.Fragment, null,
      h(PageHead, { title: sectionName(id), sub: T(meta.sub[0], meta.sub[1]), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName(id)]] },
        h(A.Button, { icon: 'plus', onClick: function () { go('new-' + id); } }, T(meta.add[0], meta.add[1]))),
      h('div', { className: 'tabs enter', role: 'group', 'aria-label': T('تصفية', 'Filter') },
        h('button', { type: 'button', className: 'tab', 'aria-pressed': filter === 'all', onClick: function () { setFilter('all'); } }, T('الكل', 'All'), h('span', { className: 'n' }, String(all.length))),
        opts2.map(function (o) { return h('button', { key: o, type: 'button', className: 'tab', 'aria-pressed': filter === o, onClick: function () { setFilter(o); } }, o, h('span', { className: 'n' }, String(all.filter(function (r) { return r[meta.filter] === o; }).length))); })),
      h(A.DataTable, { key: id + filter + st.lang, title: T('سجل ', '') + sectionName(id), columns: tableCols.map(function (c) { return (c.key === 'status' || c.key === meta.filter) && c.key !== 'k' ? Object.assign({}, c, { filter: true }) : c; }), rows: rows, pageSize: 6,
        selectable: true,
        onRowClick: function (r) { go('rec-' + id + '-' + r.id); },
        onExport: function (list) { exportRows(sectionName(id), list); },
        bulkActions: function (sel, clear) { return [
          h(A.Button, { key: 'x', size: 'sm', variant: 'outline', icon: 'download', onClick: function () { exportRows(sectionName(id), sel); clear(); } }, T('تصدير', 'Export')),
          h(A.Button, { key: 'a', size: 'sm', variant: 'outline', icon: 'archive', onClick: function () { archiveRows(id, sel); clear(); } }, T('أرشفة', 'Archive'))]; },
        rowActions: function (r) { return [
          { label: T('فتح الصفحة', 'Open page'), icon: 'eye', onClick: function () { go('rec-' + id + '-' + r.id); } },
          { label: T('تعديل', 'Edit'), icon: 'pencil', onClick: function () { go('edit-' + id + '-' + r.id); } },
          id === 'individuals' ? { label: T('السجل الأكاديمي', 'Academic record'), icon: 'file-text', onClick: function () { go('tr-' + r.id); } } : null,
          { label: T('نسخ الكود', 'Copy code'), icon: 'copy', onClick: function () { try { navigator.clipboard.writeText(r.k || r.name).then(function () { toast(T('اتنسخ', 'Copied')); }, function () {}); } catch (e) {} } },
          '-', { label: T('أرشفة', 'Archive'), icon: 'archive', danger: true, onClick: function () { archiveRows(id, [r]); } }]; },
        renderDetail: function (r) {
          var spec = FORM(id), labels = {}, fmap = {}; colsFor(id).forEach(function (c) { labels[c.key] = c.label; }); spec.groups.forEach(function (g) { g[1].forEach(function (f) { labels[f.k] = f.l; fmap[f.k] = f; }); });
          var last = secHist(id, r.id)[0];
          // Show what a person reads, never the stored code: option labels, masked national ID, programme names; photos are shown as the avatar, not as a path
          function shown(k) { var f = fmap[k], v = r[k]; if (v == null || v === '') return null; if (f && f.photo) return null;
            if (f && f.multi) { var names = String(v).split(',').filter(Boolean).map(function (c) { var o = f.multi.filter(function (x) { return x.value === c; })[0]; return o ? o.label : c; }); return names.join(' · '); }
            if (f && f.opts) { var o2 = f.opts.filter(function (x) { return String(x.value) === String(v); })[0]; return o2 ? o2.label : String(v); }
            if (f && f.nid) return maskNid(v); if (k === 'phone') return fmtPhone(v); return String(v); }
          return h('div', { className: 'detail-grid' }, h(Detail, { items: Object.keys(labels).filter(function (k) { return cols.every(function (c) { return c.key !== k; }) && !(fmap[k] && fmap[k].photo); }).map(function (k) { var mono = fmap[k] && (fmap[k].mono || fmap[k].type === 'date'); return [labels[k], shown(k), mono ? 1 : 0]; }).concat([[T('آخر تغيير', 'Last change'), P(last.action) + ' · ' + last.at]]) }),
            h('div', { className: 'ai-row' }, linkBtn(T('فتح الصفحة', 'Open page'), 'rec-' + id + '-' + r.id, 'outline', 'eye'), linkBtn(T('تعديل', 'Edit'), 'edit-' + id + '-' + r.id, 'navy', 'pencil'))); } }),
      h('p', { className: 'small muted', style: { margin: 0 } }, T('اضغط على أي صف لفتح صفحته، أو على السهم لعرض التفاصيل، أو ⋮ للإجراءات. حدّد أكتر من صف للتصدير أو الأرشفة. السجلات بتتأرشف ومش بتتمسح نهائيًا.', 'Click a row to open its page, the arrow for details, or ⋮ for actions. Select rows to export or archive them. Records are archived, never deleted.')));
  }

  function exportRows(what, list) { log('export', txt('تصدير ' + list.length + ' سجل من ' + what, 'Exported ' + list.length + ' records from ' + what)); emit(); toast(T('اتصدّر ' + list.length + ' سجل. في النسخة الفعلية الملف بيتحمل Excel هنا', list.length + ' records exported. In the real system the Excel file downloads here')); }
  function archiveRows(id, list) { var S = store.sec; S.archived[id] = S.archived[id] || {}; list.forEach(function (r) { S.archived[id][r.id] = 1; }); log('edit', txt('أرشفة ' + list.length + ' سجل من ' + sectionName(id), 'Archived ' + list.length + ' records from ' + sectionName(id))); emit(); toast(T('اتأرشف ' + list.length + ' سجل، ومش اتمسحوا', list.length + ' archived, not deleted')); }
  function Detail(p) { return h('dl', { className: 'kv detail-kv' }, p.items.filter(function (x) { return x[1] != null && x[1] !== ''; }).map(function (x, i) { return [h('dt', { key: 't' + i }, x[0]), h('dd', { key: 'd' + i, className: x[2] ? 'ai-mono' : undefined }, x[1])]; })); }

  // ───────────────────────── section data store ─────────────────────────
  store.sec = { added: {}, edits: {}, archived: {}, hist: {} };
  function secRows(id) {
    var S = store.sec, ed = S.edits[id] || {}, ar = S.archived[id] || {};
    return (S.added[id] || []).concat(rowsFor(id)).map(function (r) { return ed[r.id] ? Object.assign({}, r, ed[r.id]) : r; }).filter(function (r) { return !ar[r.id]; });
  }
  function secRow(id, rowId) { return secRows(id).filter(function (r) { return String(r.id) === String(rowId); })[0]; }
  function secHist(id, rowId) { var H = store.sec.hist[id] = store.sec.hist[id] || {}; return H[rowId] = H[rowId] || [
    { kind: 'edit', action: txt('آخر تعديل', 'Last edited'), at: '2026-10-21 16:40', actor: EDU }, { kind: 'issue', action: txt('إنشاء السجل', 'Record created'), at: '2026-03-02 10:00', actor: EDU }]; }

  // Form specification per section: groups of fields. `col` maps a field to a table column.
  function opts(list) { return list.map(function (x) { return typeof x === 'string' ? { value: x, label: x } : x; }); }
  function FORM(id) {
    var progOpts = PROGRAMS.map(function (x) { return { value: P(x), label: P(x) }; });
    var facOpts = FACILITIES.map(function (x) { return { value: P(x.name), label: P(x.name) }; });
    var F = {
      individuals: { auto: ['k', 'AIAETAR-STD-'], groups: [personalGroup(), contactGroup(),
        [T('العمل والبرنامج', 'Work and programme'), [{ k: 'degree', l: T('المؤهل الدراسي', 'Education'), opts: Object.keys(DEGREES).map(function (k) { return { value: k, label: P(DEGREES[k]) }; }), def: 'bsc' }, { k: 'job', l: T('الوظيفة', 'Job title') }, { k: 'place', l: T('جهة العمل', 'Employer') }, { k: 'prog', l: T('البرنامج', 'Programme'), opts: progOpts, req: 1 }, { k: 'start', l: T('تاريخ بدء البرنامج', 'Programme start'), type: 'date' }]]],
        defaults: { status: T('مسجّل', 'Enrolled') }, help: T('المتدرب بيتسجل مرة واحدة وبياخد رقم أكاديمي ثابت. الاسم والرقم القومي بيطلعوا على الشهادة وكشف الدرجات.', 'A trainee is registered once and gets a permanent academic number. The name and national ID appear on the certificate and transcript.') },
      facilities: { auto: ['k', 'FAC-HTL-'], groups: [
        [T('بيانات المنشأة', 'Facility details'), [{ k: 'name', l: T('اسم المنشأة', 'Facility name'), req: 1 }, { k: 'nameEn', l: T('الاسم بالإنجليزية', 'Name in English') }, { k: 'sector', l: T('القطاع', 'Sector'), opts: opts([T('فنادق ومنتجعات', 'Hotels & resorts'), T('منشآت صحية', 'Healthcare'), T('شركات', 'Companies')]), req: 1 }]],
        [T('التأهيل والتواصل', 'Qualification and contact'), [{ k: 'scope', l: T('نطاق التأهيل', 'Qualification scope'), opts: opts([T('تأهيل مؤسسي · IMS', 'Organizational qualification · IMS'), T('مراجعة داخلية', 'Internal audit'), T('تحليل فجوات F15', 'Gap analysis F15'), T('استشارة جودة', 'Quality consultancy')]), req: 1 }, { k: 'contact', l: T('مسؤول المنشأة', 'Facility officer') }, { k: 'phone', l: T('رقم التواصل', 'Phone'), mono: 1 }, { k: 'review', l: T('المراجعة القادمة', 'Next review'), type: 'date', req: 1 }]]],
        help: T('مسؤول المنشأة بياخد حساب في بوابة المنشآت (المرحلة د) بعد الحفظ.', 'The facility officer gets a facility-portal account (phase D) after saving.') },
      programs: { auto: ['k', 'PRG-CRS-'], groups: [
        [T('بيانات البرنامج', 'Programme details'), [{ k: 'name', l: T('اسم البرنامج', 'Programme name'), req: 1 }, { k: 'nameEn', l: T('الاسم بالإنجليزية', 'Name in English'), req: 1 }, { k: 'kind', l: T('النوع', 'Type'), opts: opts([T('دبلوم', 'Diploma'), T('دورة', 'Course'), T('أونلاين', 'Online')]), req: 1 }, { k: 'hours', l: T('عدد الساعات', 'Hours'), mono: 1, req: 1, pat: /^\d{1,4}$/, patMsg: T('اكتب رقم', 'Enter a number') }]],
        [T('الوثيقة الصادرة', 'Issued document'), [{ k: 'doctype', l: T('نوع الوثيقة عند الإتمام', 'Document on completion'), opts: DOC_TYPES.filter(function (x) { return x.who !== 'fac'; }).map(function (x) { return { value: P(x), label: P(x) }; }), req: 1 }, { k: 'enrolled', l: T('المسجلون', 'Enrolled'), mono: 1, def: '0' }]]],
        help: T('نوع الوثيقة بيتملى تلقائيًا في رحلة الإصدار لما تختار البرنامج ده.', 'The document type is filled in automatically in the issuing journey for this programme.') },
      trainers: { groups: [[T('الصورة الشخصية', 'Profile photo'), [{ k: 'photo', l: T('صورة المدرب', 'Trainer photo'), photo: 1, hint: T('صورة واضحة للوجه بخلفية هادية. بتظهر في ملف المدرب وفي صفحات البرامج اللي بيدرّسها، وده بيزود ثقة المتدربين.', 'A clear face photo on a calm background. It shows on the trainer profile and on the pages of the programmes they teach, which builds trainees\' trust.') }]], personalGroup(), contactGroup(),
        [T('البيانات المهنية', 'Professional details'), [{ k: 'spec', l: T('التخصص', 'Specialty'), req: 1 }, { k: 'degree', l: T('المؤهل العلمي', 'Academic degree'), opts: Object.keys(DEGREES).map(function (k) { return { value: k, label: P(DEGREES[k]) }; }), def: 'bsc' },
          { k: 'years', l: T('سنوات الخبرة', 'Years of experience'), mono: 1, pat: /^\d{1,2}$/, patMsg: T('اكتب عدد السنين', 'Enter the number of years') }, { k: 'status', l: T('الحالة', 'Status'), opts: opts([T('نشط', 'Active'), T('إجازة', 'On leave')]) },
          { k: 'joined', l: T('تاريخ الانضمام', 'Joined'), type: 'date' }, { k: 'bio', l: T('نبذة مختصرة', 'Short bio'), type: 'textarea' }]],
        [T('البرامج المسندة', 'Assigned programmes'), [{ k: 'progs', l: T('اختار البرامج اللي المدرب بيدرّسها', 'Choose the programmes this trainer teaches'), multi: allProgCodes().map(function (c) { var d = progData(c); return { value: c, label: P(d.name), img: coverOf(d), sub: c + ' · ' + P(KINDS[d.kind]) }; }) }]]],
        help: T('الربط هنا بيتحدث في صفحة كل برنامج كمان. حساب المدرب على اللوحة بيتعمل من «المستخدمون والصلاحيات».', 'Links made here also update each programme page. The trainer\'s panel account is created in Users and permissions.') },
      contracts: { auto: ['k', 'CTR-2026-'], groups: [
        [T('الأطراف والنطاق', 'Parties and scope'), [{ k: 'client', l: T('العميل', 'Client'), opts: facOpts, req: 1 }, { k: 'scope', l: T('نطاق العمل', 'Scope of work'), req: 1, type: 'textarea' }]],
        [T('المدة والحالة', 'Term and status'), [{ k: 'from', l: T('تاريخ البداية', 'Start date'), type: 'date', req: 1 }, { k: 'to', l: T('تاريخ النهاية', 'End date'), type: 'date', req: 1 }, { k: 'status', l: T('الحالة', 'Status'), opts: opts([T('ساري', 'Active'), T('ينتهي قريبًا', 'Ending soon'), T('منتهي', 'Ended')]) }]]],
        help: T('عرض السعر والعقد بيتطبعوا PDF من نظام التعاقدات (المرحلة و).', 'Quotes and contracts print as PDF from the CRM (phase F).') },
      quality: { auto: ['k', 'AIAETAR-IMS-QA-RPT-0'], groups: [
        [T('التقرير', 'Report'), [{ k: 'fac', l: T('المنشأة', 'Facility'), opts: facOpts, req: 1 }, { k: 'kind', l: T('النوع', 'Type'), opts: opts([T('تقرير مراجعة داخلية F12', 'Internal audit report F12'), T('تقرير عدم مطابقة F13', 'Nonconformity report F13'), T('تقرير تحليل فجوات F15', 'Gap analysis report F15')]), req: 1 }]],
        [T('النتائج', 'Findings'), [{ k: 'nc', l: T('عدد حالات عدم المطابقة', 'Nonconformities'), mono: 1, def: '0' }, { k: 'status', l: T('الحالة', 'Status'), opts: opts([T('قيد المتابعة', 'In follow-up'), T('مغلق', 'Closed')]) }, { k: 'summary', l: T('ملخص النتائج', 'Summary of findings'), type: 'textarea' }]]],
        help: T('الكود بيتولد حسب دليل رموز التأهيل IMS: AIAETAR-IMS-DEPT-DOC-XXX-R00.', 'The code follows the IMS coding guide: AIAETAR-IMS-DEPT-DOC-XXX-R00.') },
      users: { groups: [personalGroup(), contactGroup(),
        [T('الحساب', 'Account'), [{ k: 'role', l: T('الدور', 'Role'), opts: ['education', 'quality', 'certificates', 'trainer'].map(function (r) { return { value: r, label: roleName(r) }; }), req: 1 }, { k: 'job', l: T('المسمى الوظيفي', 'Job title') }, { k: 'dept', l: T('القسم', 'Department') },
          { k: 'status', l: T('حالة الحساب', 'Account status'), opts: [{ value: 'active', label: T('نشط', 'Active') }, { value: 'suspended', label: T('موقوف', 'Suspended') }] }]]],
        help: T('الصلاحيات بتيجي من الدور. تقدر تعدّلها بعدين من مصفوفة الصلاحيات.', 'Permissions come from the role. You can adjust them later in the permission matrix.') }
    };
    return F[id];
  }

  function PhotoField(p) {
    var f = p.f, id = p.id, dz = useState(false), drag = dz[0], setDrag = dz[1], inp = useRef(null), er = useState(''), err = er[0], setErr = er[1];
    function read(file) {
      if (!file) return; setErr('');
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setErr(T('اختار صورة JPG أو PNG أو WebP', 'Choose a JPG, PNG or WebP image')); return; }
      if (file.size > 2 * 1024 * 1024) { setErr(T('الصورة أكبر من 2 ميجا', 'The image is over 2 MB')); return; }
      var r = new FileReader(); r.onload = function () { p.onChange(r.result); toast(T('اترفعت الصورة', 'Photo uploaded')); }; r.readAsDataURL(file);
    }
    return h('div', { className: 'ai-field span-2' + (err ? ' ai-field-error' : '') },
      h('span', { className: 'ai-field-label', id: id + '-l' }, f.l),
      h('div', { className: 'ph-ed' + (drag ? ' on' : ''), onDragOver: function (e) { e.preventDefault(); setDrag(true); }, onDragLeave: function () { setDrag(false); }, onDrop: function (e) { e.preventDefault(); setDrag(false); read(e.dataTransfer.files[0]); } },
        h('div', { className: 'ph-prev' + (p.value ? '' : ' empty') }, p.value ? h('img', { src: p.value, alt: T('صورة المدرب', 'Trainer photo') }) : h(A.Icon, { name: 'user' })),
        h('div', { className: 'ph-b' },
          h('b', null, p.value ? T('الصورة الحالية', 'Current photo') : T('اسحب الصورة هنا أو اختارها', 'Drop a photo here or choose one')),
          h('span', { className: 'small muted' }, T('JPG أو PNG أو WebP · صورة مربعة يُفضل · أقصى حجم 2 ميجا', 'JPG, PNG or WebP · square preferred · up to 2 MB')),
          h('input', { ref: inp, id: id, type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, 'aria-labelledby': id + '-l', onChange: function (e) { read(e.target.files[0]); e.target.value = ''; } }),
          h('div', { className: 'ai-row' }, h(A.Button, { variant: 'outline', size: 'sm', icon: 'upload', onClick: function () { inp.current && inp.current.click(); } }, p.value ? T('تغيير الصورة', 'Change photo') : T('اختيار صورة', 'Choose photo')),
            p.value ? h(A.Button, { variant: 'ghost', size: 'sm', icon: 'trash-2', onClick: function () { p.onChange(''); } }, T('إزالة', 'Remove')) : null))),
      (err || f.hint) ? h('div', { className: 'ai-field-hint' }, err || f.hint) : null);
  }
  function FormField(p) {
    var f = p.f, id = 'ff-' + p.sid + '-' + f.k;
    if (f.photo) return h(PhotoField, { f: f, id: id, value: p.value, onChange: p.onChange });
    if (f.multi) { var cur = String(p.value || '').split(',').filter(Boolean);
      return h('div', { className: 'ai-field', style: { gridColumn: '1 / -1' } }, h('span', { className: 'ai-field-label', id: id + '-l' }, f.l, h('span', { className: 'mp-n ai-mono' }, String(cur.length))),
        h('div', { className: 'mp', role: 'group', 'aria-labelledby': id + '-l' }, f.multi.map(function (o) { var on = cur.indexOf(o.value) !== -1;
          return h('button', { key: o.value, type: 'button', className: 'mp-o' + (on ? ' on' : ''), 'aria-pressed': on, onClick: function () { var n = on ? cur.filter(function (x) { return x !== o.value; }) : cur.concat([o.value]); p.onChange(n.join(',')); } },
            o.img ? h('img', { src: o.img, alt: '' }) : null, h('span', { className: 'mp-t' }, h('b', null, o.label), o.sub ? h('small', null, o.sub) : null), h('span', { className: 'mp-ck' }, on ? h(A.Icon, { name: 'check' }) : null)); })),
        f.hint ? h('div', { className: 'ai-field-hint' }, f.hint) : null); }
    if (f.type === 'textarea') return h('div', { className: 'ai-field' + (p.err ? ' ai-field-error' : ''), style: { gridColumn: '1 / -1' } },
      h('label', { className: 'ai-field-label', htmlFor: id }, f.l, f.req ? h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*') : null),
      h('textarea', { className: 'ai-textarea', id: id, value: p.value, onChange: function (e) { p.onChange(e.target.value); }, 'aria-invalid': p.err ? 'true' : undefined }),
      p.err ? h('div', { className: 'ai-field-hint' }, p.err) : null);
    if (f.opts) return h('div', { className: 'ai-field' + (p.auto ? ' auto' : '') + (p.span ? ' span-2' : '') }, h('label', { className: 'ai-field-label', htmlFor: id }, f.l, f.req ? h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*') : null, p.auto ? h('span', { className: 'auto-tag' }, T('من الرقم القومي', 'from national ID')) : null),
      h(A.Select, { id: id, value: p.value, options: f.opts, searchable: f.opts.length > 8, onChange: function (e) { p.onChange(e.target.value); } }),
      f.hint ? h('div', { className: 'ai-field-hint' }, f.hint) : null);
    if (f.type === 'date') return h('div', { className: 'ai-field' + (p.err ? ' ai-field-error' : '') + (p.auto ? ' auto' : '') + (p.span ? ' span-2' : '') },
      h('label', { className: 'ai-field-label', htmlFor: id }, f.l, f.req ? h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*') : null, p.auto ? h('span', { className: 'auto-tag' }, T('من الرقم القومي', 'from national ID')) : null),
      h(A.DatePicker, { id: id, value: p.value || '', today: today(), onChange: function (e) { p.onChange(e.target.value); }, 'aria-invalid': p.err ? 'true' : undefined, 'aria-describedby': (p.err || f.hint) ? id + '-h' : undefined }),
      (p.err || f.hint) ? h('div', { className: 'ai-field-hint', id: id + '-h' }, p.err || f.hint) : null);
    return h('div', { className: 'ai-field' + (p.err ? ' ai-field-error' : '') + (p.span ? ' span-2' : '') },
      h('label', { className: 'ai-field-label', htmlFor: id }, f.l, f.req ? h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*') : null),
      h('input', { className: 'ai-input' + (f.mono ? ' ai-mono' : ''), id: id, type: f.type || 'text', inputMode: f.nid || f.k === 'phone' || f.k === 'phone2' ? 'numeric' : undefined, maxLength: f.nid ? 14 : f.k === 'phone' ? 11 : undefined, dir: f.mono || f.type === 'date' ? 'ltr' : undefined, value: p.value, onChange: function (e) { p.onChange(e.target.value); }, 'aria-invalid': p.err ? 'true' : undefined, 'aria-describedby': (p.err || f.hint) ? id + '-h' : undefined }),
      (p.err || f.hint) ? h('div', { className: 'ai-field-hint', id: id + '-h' }, p.err || f.hint) : null);
  }

  function FormPage(p) {
    var st = useStore();
    var id = p.id, spec = FORM(id), editing = !!p.rowId;
    var row = editing ? secRow(id, p.rowId) : null;
    var au = useState({}), autoF = au[0], setAutoF = au[1];
    var fields = []; spec.groups.forEach(function (g) { g[1].forEach(function (f) { fields.push(f); }); });
    var init = {}; fields.forEach(function (f) { init[f.k] = row && row[f.k] != null ? String(row[f.k]) : (f.def || (f.opts ? f.opts[0].value : '')); });
    if (row && id === 'trainers') { var tr0 = trainer(row.id); if (tr0) init.status = tr0.status === 'active' ? T('نشط', 'Active') : T('إجازة', 'On leave'); }
    if (row && id === 'users') init.status = row.active ? 'active' : 'suspended';
    var vs = useState(init), vals = vs[0], setVals = vs[1];
    var es = useState({}), errs = es[0], setErrs = es[1];
    var sv = useState(false), saving = sv[0], setSaving = sv[1];
    var listRoute = 's-' + id;
    var title = editing ? T('تعديل: ', 'Edit: ') + (row ? ((en() && row.nameEn) || row.name || row.k) : '') : T(id === 'users' ? 'إضافة مستخدم' : SECTION_META[id].add[0], id === 'users' ? 'Add user' : SECTION_META[id].add[1]);
    var changed = fields.some(function (f) { return vals[f.k] !== init[f.k]; });
    function set(k, v) {
      var o = Object.assign({}, vals); o[k] = v; var e = Object.assign({}, errs); delete e[k];
      if (k === 'nid') { var info = nidInfo(v); if (info) { o.birth = info.birth; o.gender = info.gender; o.gov = info.gov; o.nat = 'eg'; delete e.birth; delete e.gender; setAutoF({ birth: 1, gender: 1, gov: 1 }); } else setAutoF({}); }
      else if (autoF[k]) { var a = Object.assign({}, autoF); delete a[k]; setAutoF(a); }
      setVals(o); setErrs(e);
    }
    function submit(ev) {
      ev.preventDefault();
      var e = {};
      fields.forEach(function (f) { var v = (vals[f.k] || '').trim(); if (f.req && !v) e[f.k] = T('الحقل ده مطلوب', 'This field is required'); else if (v && f.pat && !f.pat.test(v)) e[f.k] = f.patMsg;
        else if (v && f.nid && !nidInfo(v)) e[f.k] = T('الرقم القومي لازم يكون 14 رقم بتاريخ ميلاد وكود محافظة صحيحين', 'The national ID must be 14 digits with a valid birth date and governorate code'); });
      if (!e.email && vals.email && (id === 'users' || id === 'trainers')) { var dupe = (id === 'users' ? STAFF : store.trainers).filter(function (x) { return x.email === vals.email.trim() && (!row || x.id !== row.id); })[0]; if (dupe) e.email = T('البريد ده مستخدم لحساب تاني', 'This email belongs to another account'); }
      if (Object.keys(e).length) { setErrs(e); var first = document.getElementById('ff-' + id + '-' + Object.keys(e)[0]); if (first) first.focus(); toast(T('راجع الحقول المعلّمة', 'Check the highlighted fields')); return; }
      setSaving(true);
      setTimeout(function () {
        var S = store.sec;
        var pv = {}; PERSON_KEYS.forEach(function (k) { if (vals[k] != null) pv[k] = (vals[k] || '').trim(); });
        if (id === 'trainers') {
          var tv = Object.assign({}, pv, { photo: vals.photo || '', spec: vals.spec, degree: vals.degree, years: vals.years, bio: vals.bio, joined: vals.joined, status: /إجازة|leave/i.test(vals.status) ? 'leave' : 'active' });
          if (editing && trainer(row.id) && trainer(row.id).photo !== tv.photo) tv.photoCredit = null;
          var tr;
          if (editing) { tr = trainer(row.id); Object.assign(tr, tv); secHist(id, tr.id).unshift({ kind: 'edit', action: txt('تعديل البيانات والبرامج', 'Details and programmes edited'), at: now(), actor: actor() }); }
          else { tr = Object.assign({ id: 't' + (++seq), rating: '', userId: '' }, tv); store.trainers.push(tr); secHist(id, tr.id).splice(0, 2, { kind: 'issue', action: txt('إنشاء ملف المدرب', 'Trainer profile created'), at: now(), actor: actor() }); }
          setTrainerProgs(tr.id, String(vals.progs || '').split(',').filter(Boolean));
          log('edit', txt((editing ? 'تعديل مدرب: ' : 'إضافة مدرب: ') + tr.name, (editing ? 'Edited trainer: ' : 'Added trainer: ') + (tr.nameEn || tr.name))); emit();
          toast(T('اتحفظ ملف المدرب، والبرامج اتحدثت', 'Trainer saved; programmes updated')); go('rec-trainers-' + tr.id); return;
        }
        if (id === 'users') {
          var uv = Object.assign({}, pv, { name: { ar: pv.name, en: pv.nameEn }, role: vals.role, job: vals.job, dept: vals.dept, active: vals.status !== 'suspended' }); delete uv.nameEn;
          var u;
          if (editing) { u = STAFF.filter(function (x) { return x.id === row.id; })[0]; var roleChanged = u.role !== uv.role && u.role !== 'ceo'; if (u.role === 'ceo') { uv.role = 'ceo'; uv.active = true; }
            Object.assign(u, uv); if (roleChanged) store.userPerms[u.id] = ROLE_PERMS[u.role].slice(); secHist(id, u.id).unshift({ kind: 'edit', action: txt('تعديل بيانات الحساب', 'Account details edited'), at: now(), actor: actor(), note: roleChanged ? txt('اتغير الدور، والصلاحيات رجعت لصلاحيات الدور الجديد', 'Role changed; permissions reset to the new role') : undefined }); }
          else { u = Object.assign({ id: 'u' + (++seq), created: today(), last: '—' }, uv); STAFF.push(u); store.userPerms[u.id] = ROLE_PERMS[u.role].slice(); secHist(id, u.id).splice(0, 2, { kind: 'issue', action: txt('إنشاء الحساب', 'Account created'), at: now(), actor: actor() }); }
          log('edit', txt((editing ? 'تعديل مستخدم: ' : 'إضافة مستخدم: ') + u.email, (editing ? 'Edited user: ' : 'Added user: ') + u.email)); emit();
          toast(editing ? T('اتحفظت بيانات الحساب', 'Account saved') : T('اتضاف المستخدم، واتبعتله رابط تعيين كلمة المرور', 'User added; a password link was sent')); go('rec-users-' + u.id); return;
        }
        if (editing) {
          S.edits[id] = S.edits[id] || {}; S.edits[id][row.id] = Object.assign({}, S.edits[id][row.id] || {}, vals);
          secHist(id, row.id).unshift({ kind: 'edit', action: txt('تعديل البيانات', 'Details edited'), at: now(), actor: actor() });
          log('edit', txt('تعديل ' + (row.k || row.name), 'Edited ' + (row.k || row.name))); emit(); toast(T('اتحفظت التعديلات', 'Changes saved')); go('rec-' + id + '-' + row.id);
        } else {
          var nid = 'n' + (++seq), nr = Object.assign({ id: nid }, spec.defaults || {}, vals);
          if (spec.auto) nr[spec.auto[0]] = spec.auto[1] + pad(seq, 3);
          if (nr.n) nr.name = nr.n;
          S.added[id] = [nr].concat(S.added[id] || []);
          secHist(id, nid).splice(0, 2, { kind: 'issue', action: txt('إنشاء السجل', 'Record created'), at: now(), actor: actor() });
          log('edit', txt(SECTION_META[id].add[0] + ': ' + (nr.name || nr.client || nr.fac), SECTION_META[id].add[1] + ': ' + (nr.name || nr.client || nr.fac))); emit();
          toast(T('اتحفظ السجل واتسجل في سجل التدقيق', 'Saved and recorded in the audit log')); go('rec-' + id + '-' + nid);
        }
      }, 500);
    }
    var role = vals.role;
    return h(React.Fragment, null,
      h(PageHead, { title: title, crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName(id), listRoute]].concat(editing && row ? [[row.name || row.k, 'rec-' + id + '-' + row.id], [T('تعديل', 'Edit')]] : [[T('جديد', 'New')]]) }),
      h('form', { className: 'form-layout', onSubmit: submit, noValidate: true },
        h('div', { className: 'stack' },
          spec.groups.map(function (g, gi) {
            return h('section', { key: gi, className: 'ai-card form-sec enter' },
              h('div', { className: 'form-sec-h' }, h('span', { className: 'step-n ai-mono' }, String(gi + 1)), h('h2', null, g[0])),
              h('div', { className: 'form-grid' }, (function () { var normal = g[1].filter(function (f) { return f.type !== 'textarea' && !f.multi && !f.photo; }), last = normal.length % 2 ? normal[normal.length - 1] : null;
                return g[1].map(function (f) { return h(FormField, { key: f.k + (autoF[f.k] ? '-a' + vals.nid : ''), sid: id, f: f, value: vals[f.k], err: errs[f.k], auto: !!autoF[f.k], span: f === last, onChange: function (v) { set(f.k, v); } }); }); })()));
          }),
          id === 'users' ? h('section', { className: 'ai-card form-sec enter' }, h('div', { className: 'form-sec-h' }, h('span', { className: 'step-n ai-mono' }, '3'), h('h2', null, T('الأقسام المتاحة للدور ده', 'Sections this role can open'))),
            h('div', { className: 'ai-row' }, A.SECTIONS.map(function (s) { var on = st.perms[role] && st.perms[role].indexOf(s.id) !== -1; return h('span', { key: s.id, className: 'ai-badge ' + (on ? 'ai-badge-valid' : 'ai-badge-draft') }, sectionName(s.id)); }))) : null),
        h('aside', { className: 'form-side' },
          h('section', { className: 'ai-card help-card' }, h('div', { className: 'help-ic' }, h(A.Icon, { name: 'file-text' })), h('h3', null, T('قبل ما تحفظ', 'Before you save')), h('p', null, spec.help),
            h('ul', null, h('li', null, T('الحقول المعلّمة بـ * مطلوبة.', 'Fields marked * are required.')), h('li', null, T('كل حفظ بيتسجل في سجل التدقيق باسمك.', 'Every save is written to the audit log under your name.')), h('li', null, T('السجلات بتتأرشف ومش بتتمسح.', 'Records are archived, never deleted.')))),
          spec.auto && !editing ? h('section', { className: 'ai-card help-card' }, h('h3', null, T('الكود', 'Code')), h('p', { className: 'ai-mono', style: { direction: 'ltr', textAlign: 'start' } }, spec.auto[1] + '###'), h('p', { className: 'small muted' }, T('بيتولد تلقائيًا عند الحفظ.', 'Generated automatically on save.'))) : null),
        h('div', { className: 'form-bar' },
          h('span', { className: 'small' }, changed ? T('فيه تعديلات مش محفوظة', 'Unsaved changes') : T('مفيش تعديلات لسه', 'No changes yet')),
          h('div', { className: 'ai-row' }, h(A.Button, { variant: 'ghost', onClick: function () { go(editing && row ? 'rec-' + id + '-' + row.id : listRoute); } }, T('إلغاء', 'Cancel')),
            h(A.Button, { variant: 'primary', type: 'submit', disabled: saving }, saving ? h('span', { className: 'spinner', 'aria-hidden': 'true' }) : null, saving ? T('جارٍ الحفظ', 'Saving') : editing ? T('حفظ التعديلات', 'Save changes') : T('حفظ', 'Save'))))));
  }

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
  // Free-licence photos (CC0 / public domain) found through Openverse; the credit is shown under each cover.
  var PROGRAM_PHOTOS = {"PRG-DIP-001": {"src": "img/programs/PRG-DIP-001.jpg", "by": "rawpixel", "lic": "CC0", "site": "rawpixel", "url": "https://www.rawpixel.com/image/5969742/hotel-reception"}, "PRG-DIP-004": {"src": "img/programs/PRG-DIP-004.jpg", "by": "Matt Moloney", "lic": "CC0", "site": "StockSnap", "url": "https://stocksnap.io/photo/office-graph-3PLFDQQZ5M"}, "PRG-DIP-014": {"src": "img/programs/PRG-DIP-014.jpg", "by": "pixellaphoto", "lic": "CC0", "site": "Flickr", "url": "https://www.flickr.com/photos/137643065@N06/23958235129"}, "PRG-DIP-009": {"src": "img/programs/PRG-DIP-009.jpg", "by": "Bartlomiej Mostek", "lic": "CC0", "site": "Flickr", "url": "https://www.flickr.com/photos/118509905@N07/33073842915"}, "PRG-CRS-019": {"src": "img/programs/PRG-CRS-019.jpg", "by": "Alina Kakshapati", "lic": "CC0", "site": "WordPress Photos", "url": "https://wordpress.org/photos/photo/48068d22bb/"}, "PRG-CRS-027": {"src": "img/programs/PRG-CRS-027.jpg", "by": "Christina Morillo", "lic": "CC0", "site": "StockSnap", "url": "https://stocksnap.io/photo/conferenceroom-meeting-GVUWVKUHZE"}, "PRG-CRS-025": {"src": "img/programs/PRG-CRS-025.jpg", "by": "Frank Schulenburg (Wiki Education)", "lic": "CC0", "site": "Wikimedia Commons", "url": "https://commons.wikimedia.org/w/index.php?curid=66676970"}, "PRG-ONL-002": {"src": "img/programs/PRG-ONL-002.jpg", "by": "Startup Stock Photos", "lic": "CC0", "site": "StockSnap", "url": "https://stocksnap.io/photo/typing-working-T1NUHZ0SU7"}};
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
  store.progx = {};
  function progData(code) {
    if (store.progx[code]) return store.progx[code];
    var base = PROGRAMS.filter(function (x) { return x.code === code; })[0], det = PROGRAM_DETAILS[code];
    if (!base) return null;
    var kindKey = /DIP/.test(code) ? 'dip' : /ONL/.test(code) ? 'onl' : 'crs';
    var ph = PROGRAM_PHOTOS[code];
    store.progx[code] = Object.assign({ code: code, name: { ar: base.ar, en: base.en }, kind: kindKey, hours: base.hours, enrolled: base.enrolled, cover: ph ? ph.src : null, credit: ph ? { by: ph.by, lic: ph.lic, site: ph.site, url: ph.url } : null, objectives: [], outcomes: [], units: [], trainers: [], status: 'draft', delivery: 'onsite', level: 'basic', lang: 'ar', weeks: 4, doc: 'TRN',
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
          !d.cover ? h('span', { className: 'prog-cover-tag' }, h(A.Icon, { name: 'sparkles' }), T('غلاف تلقائي', 'Auto cover')) : null,
          d.cover && d.credit ? h('a', { className: 'prog-credit', href: d.credit.url, target: '_blank', rel: 'noopener noreferrer' }, T('صورة: ', 'Photo: '), d.credit.by, ' · ', d.credit.site, ' · ', d.credit.lic) : null),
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
                    h('span', { className: 'cur-lm' + (Number(l.min) ? '' : ' warn') }, mins(l.min)));
                })) : null);
            })) : h('div', { className: 'empty soft' }, h(A.Icon, { name: 'layers' }), h('span', null, T('لسه مفيش محتوى. أضف وحدات ودروس من تعديل البرنامج.', 'No content yet. Add units and lessons from Edit programme.')))) : null,
          tab === 'trainers' ? h(Card, { title: T('المدربون', 'Trainers'), enter: true },
            d.trainers.length ? h('div', { className: 'tr-list' }, d.trainers.map(function (id) { var t = trainer(id); return t ? h('a', { key: id, className: 'tr-row', href: '#rec-trainers-' + id }, h(Avatar, { name: t.name, photo: t.photo }), h('div', null, h('b', null, trainerName(t)), h('span', { className: 'small muted' }, t.spec, ' · ', h('span', { className: 'ai-mono', dir: 'ltr' }, fmtPhone(t.phone))))) : null; }))
              : h('div', { className: 'empty soft' }, h(A.Icon, { name: 'user-check' }), h('span', null, T('مفيش مدرب مسند للبرنامج.', 'No trainer assigned.')))) : null,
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
      var r = new FileReader(); r.onload = function () { upd(function (n) { n.cover = r.result; n.credit = null; }); toast(T('اترفعت الصورة', 'Image uploaded')); }; r.readAsDataURL(f);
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
    function sel(id, label, val, options, on, wide) { return fld(id, label, h(A.Select, { id: 'pf-' + id, value: val, options: options, onChange: function (e) { on(e.target.value); } }), null, null, wide); }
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
                d.cover ? h(A.Button, { variant: 'ghost', size: 'sm', icon: 'x', onClick: function () { upd(function (n) { n.cover = null; n.credit = null; }); } }, T('استخدم الغلاف التلقائي', 'Use the auto cover')) : null)))),
          sec(3, T('الوصف والأهداف', 'Description and objectives'), h('div', { className: 'form-grid' },
            fld('desc', T('وصف البرنامج', 'Description'), h('textarea', { id: 'pf-desc', className: 'ai-textarea', rows: 4, value: P(d.desc), onChange: function (e) { setLoc('desc', e.target.value); } }), null, T('يظهر في صفحة البرنامج وفي نظام التعلم. ', 'Shown on the programme page and in the LMS. ') + P(d.desc).length + T(' حرف', ' characters'), true),
            fld('audience', T('الفئة المستهدفة', 'Audience'), h('input', { id: 'pf-audience', className: 'ai-input', value: P(d.audience), onChange: function (e) { setLoc('audience', e.target.value); } })),
            fld('prereq', T('المتطلبات المسبقة', 'Prerequisites'), h('input', { id: 'pf-prereq', className: 'ai-input', value: P(d.prereq), onChange: function (e) { setLoc('prereq', e.target.value); } })),
            h('div', { className: 'ai-field', style: { gridColumn: '1 / -1' } }, h('span', { className: 'ai-field-label' }, T('الأهداف التعليمية', 'Learning objectives')),
              h('div', { className: 'obj-ed' }, d.objectives.map(function (o, i) {
                return h('div', { key: i, className: 'obj-row' }, h('span', { className: 'cur-n ai-mono' }, String(i + 1)),
                  h('input', { className: 'ai-input', 'aria-label': T('الهدف ', 'Objective ') + (i + 1), value: P(o), placeholder: T('يطبّق المشارك...', 'The participant applies…'), onChange: function (e) { var v = e.target.value; upd(function (n) { n.objectives[i][L_] = v; if (!n.objectives[i].ar) n.objectives[i].ar = v; }); } }),
                  h('button', { type: 'button', className: 'icon-btn', 'aria-label': T('حذف الهدف ', 'Remove objective ') + (i + 1), onClick: function () { upd(function (n) { n.objectives.splice(i, 1); }); } }, h(A.Icon, { name: 'trash-2' })));
              }), h('button', { type: 'button', className: 'add-row', onClick: function () { upd(function (n) { n.objectives.push({ ar: '', en: '' }); }); } }, h(A.Icon, { name: 'plus' }), T('إضافة هدف', 'Add objective')))))),
          sec(4, T('محتوى البرنامج', 'Programme content'), h('div', { className: 'builder' },
            h('p', { className: 'small muted', style: { margin: 0 } }, T('رتّب البرنامج في وحدات، وكل وحدة فيها دروس بنوعها ومدتها. ده نفس الهيكل اللي نظام التعلم LMS هيعرضه للمتدرب.', 'Arrange the programme in units, each with typed, timed lessons. This is the structure the LMS will show trainees.')),
            d.units.map(function (u, i) {
              var um = u.lessons.reduce(function (a, l) { return a + (Number(l.min) || 0); }, 0);
              return h('div', { key: i, className: 'b-unit' },
                h('div', { className: 'b-uh' }, h('span', { className: 'cur-n ai-mono' }, String(i + 1)),
                  h('input', { id: 'pf-u' + i, className: 'ai-input b-ut' + (errs['u' + i] ? ' err' : ''), 'aria-label': T('عنوان الوحدة ', 'Unit title ') + (i + 1), placeholder: T('عنوان الوحدة', 'Unit title'), value: P(u.t), 'aria-invalid': errs['u' + i] ? 'true' : undefined, onChange: function (e) { var v = e.target.value; upd(function (n) { n.units[i].t[L_] = v; if (!n.units[i].t.ar) n.units[i].t.ar = v; }); clearErr('u' + i); } }),
                  h('span', { className: 'small muted b-um' }, mins(um)),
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
            sel('doc', T('الوثيقة عند الإتمام', 'Document on completion'), d.doc, DOC_TYPES.filter(function (x) { return x.who !== 'fac'; }).map(function (x) { return { value: x.k, label: P(x), hint: x.k }; }), function (v) { upd(function (n) { n.doc = v; }); }, true),
            h('div', { className: 'ai-field', style: { gridColumn: '1 / -1' } }, h('span', { className: 'ai-field-label' }, T('المدربون', 'Trainers')),
              h('div', { className: 'ai-row' }, store.trainers.filter(function (t) { return !(store.sec.archived.trainers || {})[t.id]; }).map(function (t) { var on = d.trainers.indexOf(t.id) !== -1;
                return h('button', { key: t.id, type: 'button', className: 'chip', 'aria-pressed': on, onClick: function () { upd(function (n) { var k = n.trainers.indexOf(t.id); if (k === -1) n.trainers.push(t.id); else n.trainers.splice(k, 1); }); } }, on ? h(A.Icon, { name: 'check' }) : null, t.photo ? h('img', { className: 'chip-ph', src: t.photo, alt: '' }) : null, trainerName(t), h('small', { className: 'muted', style: { marginInlineStart: 6 } }, t.spec)); })))))),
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
  var TRAINER_PHOTOS = {"t1": {"src": "img/trainers/t1.jpg", "by": "Direct Media", "site": "StockSnap", "lic": "CC0", "url": "https://stocksnap.io/photo/business-woman-FPQIEQBMPA"}, "t2": {"src": "img/trainers/t2.jpg", "by": "Direct Media", "site": "StockSnap", "lic": "CC0", "url": "https://stocksnap.io/photo/business-man-IVZBYWKEFM"}, "t3": {"src": "img/trainers/t3.jpg", "by": "Kristin Hardwick", "site": "StockSnap", "lic": "CC0", "url": "https://stocksnap.io/photo/smiling-woman-KS92MVGSXY"}, "t4": {"src": "img/trainers/t4.jpg", "by": "Direct Media", "site": "StockSnap", "lic": "CC0", "url": "https://stocksnap.io/photo/business-man-0EK6PQKCNT"}, "t5": {"src": "img/trainers/t5.jpg", "by": "Direct Media", "site": "StockSnap", "lic": "CC0", "url": "https://stocksnap.io/photo/business-man-DAAZROYMQN"}};
  store.trainers.forEach(function (t) { var ph = TRAINER_PHOTOS[t.id]; if (ph) { t.photo = ph.src; t.photoCredit = { by: ph.by, site: ph.site, lic: ph.lic, url: ph.url }; } });
  function trainer(id) { return store.trainers.filter(function (t) { return t.id === id; })[0]; }
  function photoOfUser(uid) { var t = store.trainers.filter(function (x) { return x.userId === uid; })[0]; return t ? t.photo : null; }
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

  function Avatar(p) { var s = (p.name || '').replace(/^(د\.|م\.|أ\.|Dr\.|Eng\.|Ms\.|Mr\.)\s*/, ''); return h('span', { className: 'pf-av' + (p.big ? ' big' : '') + (p.photo ? ' has-photo' : ''), 'aria-hidden': 'true' }, p.photo ? h('img', { src: p.photo, alt: '' }) : s.charAt(0)); }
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
      : id === 'trainers' ? (function () { var on = (trainer(row.id) || {}).status === 'active'; return h('span', { className: 'ai-badge ' + (on ? 'ai-badge-valid' : 'ai-badge-superseded') }, on ? T('نشط', 'Active') : T('إجازة', 'On leave')); })()
      : h('span', { className: 'ai-badge ' + (row._flag ? 'ai-badge-draft' : 'ai-badge-valid') }, row.status);
    return h(React.Fragment, null,
      h(PageHead, { title: name, crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName(id), 's-' + id], [name]] },
        id === 'individuals' ? linkBtn(T('السجل الأكاديمي', 'Academic record'), 'tr-' + row.id, 'outline', 'file-text', 'md') : null,
        id !== 'users' ? h(A.Button, { variant: 'danger', icon: 'history', onClick: function () { setConfirm(true); } }, T('أرشفة', 'Archive')) : null,
        h(A.Button, { variant: 'navy', icon: 'pencil', onClick: function () { go('edit-' + id + '-' + row.id); } }, T('تعديل البيانات', 'Edit details'))),
      h('section', { className: 'pf-head enter' },
        h('div', { className: 'pf-avw' }, h(Avatar, { name: row.name, big: true, photo: row.photo || (id === 'users' ? photoOfUser(row.id) : null) }),
          row.photo && row.photoCredit ? h('a', { className: 'pf-credit', href: row.photoCredit.url, target: '_blank', rel: 'noopener noreferrer' }, row.photoCredit.by + ' · ' + row.photoCredit.lic) : null),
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

  function RecordPage(p) {
    var st = useStore();
    var id = p.id, row = secRow(id, p.rowId);
    var cf = useState(false), confirm = cf[0], setConfirm = cf[1];
    if (!row) return h(Card, { title: T('السجل مش موجود أو اتأرشف', 'Record not found or archived') }, linkBtn(sectionName(id), 's-' + id, 'navy'));
    var spec = FORM(id), labels = {};
    colsFor(id).forEach(function (c) { labels[c.key] = c.label; });
    spec.groups.forEach(function (g) { g[1].forEach(function (f) { labels[f.k] = f.l; }); });
    var keys = Object.keys(labels).filter(function (k) { return row[k] != null && row[k] !== ''; });
    function archive() { var S = store.sec; S.archived[id] = S.archived[id] || {}; S.archived[id][row.id] = 1; log('edit', txt('أرشفة ' + (row.k || row.name), 'Archived ' + (row.k || row.name)), txt('السجل محفوظ في الأرشيف', 'The record is kept in the archive')); emit(); toast(T('اتأرشف السجل، ومش اتمسح', 'Archived, not deleted')); go('s-' + id); }
    var title = row.name || row.client || row.k;
    return h(React.Fragment, null,
      h(PageHead, { title: title, sub: row.k ? h('span', { className: 'ai-mono' }, row.k) : null, crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName(id), 's-' + id], [title]] },
        id === 'individuals' ? linkBtn(T('السجل الأكاديمي', 'Academic record'), 'tr-' + row.id, 'outline', 'file-text', 'md') : null,
        h(A.Button, { variant: 'danger', icon: 'history', onClick: function () { setConfirm(true); } }, T('أرشفة', 'Archive')),
        h(A.Button, { variant: 'navy', onClick: function () { go('edit-' + id + '-' + row.id); } }, T('تعديل', 'Edit'))),
      h('div', { className: 'grid-2' },
        h(Card, { title: T('البيانات', 'Details'), enter: true, extra: row.status ? h('span', { className: 'ai-badge ai-badge-valid' }, row.status) : null },
          h('dl', { className: 'kv' }, keys.map(function (k) { return [h('dt', { key: 't' + k }, labels[k]), h('dd', { key: 'd' + k, className: /^(k|nid|hours|enrolled|from|to|review|nc|phone|email|birth|start)$/.test(k) ? 'ai-mono' : undefined }, String(row[k]))]; }))),
        h(Card, { title: T('سجل التغييرات', 'Change history'), enter: true }, h(A.RecordTimeline, { events: localize(secHist(id, row.id)) }))),
      confirm ? h('div', { className: 'overlay', onClick: function (e) { if (e.target === e.currentTarget) setConfirm(false); } },
        h(A.ConfirmDialog, { title: T('أرشفة ', 'Archive ') + title, body: T('السجل هيختفي من القوائم ويتنقل للأرشيف، ومش هيتمسح. تقدر تسترجعه من الأرشيف.', 'The record leaves the lists and moves to the archive. It is not deleted and can be restored.'), confirmLabel: T('أرشفة', 'Archive'), onCancel: function () { setConfirm(false); }, onConfirm: archive })) : null);
  }

  // ───────────────────────── certificates ─────────────────────────
  function Certificates() {
    var st = useStore();
    var f = useState('all'), filter = f[0], setFilter = f[1];
    var ty = useState('all'), tfilter = ty[0], setTfilter = ty[1];
    var docs = st.docs.filter(function (d) { return (filter === 'all' || liveStatus(d) === filter) && (tfilter === 'all' || d.type === tfilter); });
    var rows = docs.map(function (d) { return { id: d.id, no: d.no, name: holder(d), type: typeOf(d.type).k + '-' + typeOf(d.type).n + ' · ' + P(typeOf(d.type)), date: d.date, s: liveStatus(d) }; });
    var cols = [{ key: 'no', label: T('رقم الوثيقة', 'Document no.'), mono: true }, { key: 'name', label: T('الحاصل', 'Holder') }, { key: 'type', label: T('النوع', 'Type') }, { key: 'date', label: T('تاريخ الإصدار', 'Issue date'), mono: true },
      { key: 's', label: T('الحالة', 'Status'), filterValue: function (r) { return { valid: T('سارية', 'Valid'), pending: T('بانتظار الاعتماد', 'Pending'), suspended: T('معلّقة', 'Suspended'), expired: T('منتهية', 'Expired'), revoked: T('ملغاة', 'Revoked'), draft: T('مرتجعة', 'Returned') }[r.s]; }, render: function (r) { return h(A.StatusBadge, { status: r.s }); } }];
    var counts = { all: st.docs.length }; st.docs.forEach(function (d) { var k = liveStatus(d); counts[k] = (counts[k] || 0) + 1; });
    var labels = { all: T('الكل', 'All'), valid: T('سارية', 'Valid'), pending: T('بانتظار الاعتماد', 'Pending'), suspended: T('معلّقة', 'Suspended'), expired: T('منتهية', 'Expired'), revoked: T('ملغاة', 'Revoked') };
    return h(React.Fragment, null,
      h(PageHead, { title: sectionName('certificates'), sub: T('سجل إصدار وثائق إتمام التأهيل (F09). اضغط على أي وثيقة لفتحها.', 'The qualification documents issue register (F09). Click any document to open it.'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('certificates')]] },
        CAN_ISSUE[st.role] ? h(A.Button, { variant: 'outline', icon: 'upload', onClick: function () { go('bulk'); } }, T('إصدار جماعي من Excel', 'Bulk issue from Excel')) : null,
        CAN_ISSUE[st.role] ? h(A.Button, { icon: 'award', onClick: function () { go('issue'); } }, T('إصدار وثيقة', 'Issue a document')) : null),
      h('div', { className: 'ai-row enter', style: { justifyContent: 'space-between' } },
        h('div', { className: 'tabs', role: 'group', 'aria-label': T('تصفية حسب الحالة', 'Filter by status') }, Object.keys(labels).map(function (k) {
          return h('button', { key: k, type: 'button', className: 'tab', 'aria-pressed': filter === k, onClick: function () { setFilter(k); } }, labels[k], h('span', { className: 'n' }, String(counts[k] || 0)));
        })),
        h(A.Select, { style: { width: 'auto', minWidth: 260, maxWidth: '100%' }, id: 'type-filter', 'aria-label': T('نوع الوثيقة', 'Document type'), value: tfilter, active: tfilter !== 'all', onChange: function (e) { setTfilter(e.target.value); },
          options: [{ value: 'all', label: T('كل الأنواع', 'All types') }].concat(DOC_TYPES.map(function (t) { return { value: t.k, label: t.k + '-' + t.n + ' · ' + P(t), hint: t.who === 'fac' ? T('منشآت', 'Facilities') : t.who === 'both' ? T('أفراد أو منشآت', 'Individuals or facilities') : T('أفراد', 'Individuals') }; })) })),
      h(A.DataTable, { key: filter + tfilter + st.lang, title: T('سجل الوثائق', 'Document register'), columns: cols.map(function (c) { return c.key === 'type' ? Object.assign({}, c, { filter: true }) : c; }), rows: rows, pageSize: 6, onRowClick: function (r) { go('doc-' + r.id); },
        selectable: true,
        onExport: function (list) { exportRows(T('سجل الوثائق', 'the document register'), list); },
        bulkActions: function (sel, clear) {
          var pend = sel.filter(function (r) { return r.s === 'pending'; });
          return [
            CAN_APPROVE[st.role] && pend.length ? h(A.Button, { key: 'ap', size: 'sm', icon: 'stamp', onClick: function () { clear(); go('s-approvals'); } }, T('اعتماد ', 'Approve ') + pend.length) : null,
            h(A.Button, { key: 'cp', size: 'sm', variant: 'outline', icon: 'link', onClick: function () { var links = sel.map(function (r) { var d = st.docs.filter(function (x) { return x.id === r.id; })[0]; return vlink(d.verify); }).join('\n'); copy(links); clear(); } }, T('نسخ روابط التحقق', 'Copy verify links')),
            h(A.Button, { key: 'x', size: 'sm', variant: 'outline', icon: 'download', onClick: function () { exportRows(T('سجل الوثائق', 'the document register'), sel); clear(); } }, T('تصدير', 'Export'))]; },
        rowActions: function (r) {
          var d = st.docs.filter(function (x) { return x.id === r.id; })[0];
          return [
            { label: T('فتح الوثيقة', 'Open document'), icon: 'eye', onClick: function () { go('doc-' + d.id); } },
            { label: T('نسخ رابط التحقق', 'Copy verification link'), icon: 'link', onClick: function () { copy(vlink(d.verify)); } },
            { label: T('فتح في صفحة التحقق', 'Open in verification'), icon: 'qr-code', onClick: function () { window.__verifyQ = d.no; go('verify'); } },
            d.status === 'pending' && CAN_APPROVE[st.role] ? { label: T('اعتماد', 'Approve'), icon: 'stamp', onClick: function () { go('s-approvals'); } } : null,
            d.status === 'valid' && CAN_REVOKE[st.role] ? '-' : null,
            d.status === 'valid' && CAN_REVOKE[st.role] ? { label: T('تصحيح (إصدار جديد بنفس الرقم)', 'Correct (new version, same number)'), icon: 'refresh-cw', onClick: function () { go('replace-' + d.id); } } : null,
            d.status === 'valid' && CAN_REVOKE[st.role] ? { label: T('تعليق مؤقت', 'Suspend'), icon: 'circle-pause', onClick: function () { go('suspend-' + d.id); } } : null,
            d.status === 'valid' && CAN_REVOKE[st.role] ? { label: T('إلغاء الوثيقة', 'Revoke document'), icon: 'ban', danger: true, onClick: function () { go('revoke-' + d.id); } } : null]; },
        renderDetail: function (r) {
          var d = st.docs.filter(function (x) { return x.id === r.id; })[0], last = d.history[0];
          return h('div', { className: 'detail-doc' }, h(QR, { code: d.verify, plain: true }),
            h(Detail, { items: [[T('رمز التحقق', 'Verification code'), d.verify, 1], [T('البرنامج', 'Programme'), P(program(d.program))], [T('رابط التحقق', 'Verification link'), vlink(d.verify), 1], d.replacedBy ? [T('الوثيقة الأحدث', 'Newer document'), d.replacedBy, 1] : null, d.revokedAt ? [T('تاريخ الإلغاء', 'Revoked on'), d.revokedAt, 1] : null, [T('آخر عملية', 'Last action'), P(last.action) + ' · ' + last.at]].filter(Boolean) })); } }),
      h(Card, { title: T('النماذج المعتمدة', 'Approved certificate models'), extra: h('span', { className: 'small muted' }, T('20 قالب معتمد · 2026', '20 approved templates · 2026')) },
        h('div', { className: 'ai-row' }, DOC_TYPES.map(function (t) {
          return h('button', { key: t.k, type: 'button', className: 'chip', 'aria-pressed': tfilter === t.k, onClick: function () { setTfilter(tfilter === t.k ? 'all' : t.k); } }, h('span', { className: 'ai-mono', style: { marginInlineEnd: 8 } }, t.k + '-' + t.n), ' ', P(t));
        })),
        h('p', { className: 'small muted', style: { margin: '12px 0 0' } }, T('رقم كل وثيقة: كود القالب + السنة + مسلسل، زي TRN-001-2026-00045. شهادات المطابقة ISO بتصدر من جهة منح مستقلة، ومش من القوالب دي.', 'Each number: template code + year + serial, e.g. TRN-001-2026-00045. ISO conformity certificates come from an independent certification body, not these templates.'))));
  }

  // ───────────────────────── issue journey ─────────────────────────
  function Issue() {
    var st = useStore();
    var s = useState(0), step = s[0], setStep = s[1];
    var fm = useState({ type: 'TRN', pid: 'STD-0412', fac: 'FAC-HTL-012', holder: 'ind', fields: {} }), form = fm[0], setForm = fm[1];
    var dd = useState(null), doc = dd[0], setDoc = dd[1];
    var ck = useState(0), shown = ck[0], setShown = ck[1];
    var gn = useState(false), gen = gn[0], setGen = gn[1];
    useEffect(function () { if (step !== 1) return; setShown(0); var i = 0; var t = setInterval(function () { i++; setShown(i); if (i >= 3) clearInterval(t); }, 380); return function () { clearInterval(t); }; }, [step, form.pid, form.fac, form.type]);
    if (!CAN_ISSUE[st.role]) return h(NoAccess);
    var t = typeOf(form.type), isFac = t.who === 'fac' || (t.who === 'both' && form.holder === 'fac');
    var per = person(form.pid), fac = facility(form.fac);
    var progCode = isFac ? 'PRG-DIP-014' : per.prog, prog = program(progCode);
    var checks = isFac ? [
      { ok: true, ar: 'التعاقد ساري ونطاقه يشمل نوع الوثيقة', en: 'Contract active and its scope covers this document', v: 'CTR-2026-014' },
      { ok: fac.ready, ar: 'تقرير المراجعة مغلق وحالات عدم المطابقة مقفولة', en: 'Audit report closed and nonconformities resolved', v: fac.ready ? 'F12 ✓' : 'F15 · 5 NC' },
      { ok: true, ar: 'لا توجد وثيقة سارية من نفس النوع للمنشأة', en: 'No valid document of this type for the facility', v: 'OK' }] : [
      { ok: true, ar: 'التسجيل في البرنامج مثبت في سجل المتدربين F05', en: 'Enrolment confirmed in the trainee register F05', v: 'AIAETAR-' + per.id },
      { ok: !!per.done, ar: 'الإتمام معتمد من قطاع التعليم والتأهيل', en: 'Completion confirmed by the Education & Qualification sector', v: per.done ? 'F08 ✓' : T('غير معتمد', 'Not confirmed') },
      { ok: st.payments.some(function (x) { return x.pid === per.id && x.status === 'confirmed'; }), ar: 'الرسوم مدفوعة ومؤكدة من د. فرحات (InstaPay)', en: 'Fees paid and confirmed by Dr. Farhat (InstaPay)', v: st.payments.some(function (x) { return x.pid === per.id && x.status === 'confirmed'; }) ? 'PAY ✓' : T('مش مؤكد', 'Not confirmed') }];
    var eligible = checks.every(function (c) { return c.ok; });
    var draft = doc || { no: t.k + '-' + t.n + '-2026-·····', verify: '····-····', type: form.type, pid: isFac ? null : per.id, fac: isFac ? fac.code : null, program: progCode, fields: form.fields, date: '—', status: 'draft' };
    function upd(k, v) { var o = Object.assign({}, form); o[k] = v; setForm(o); setDoc(null); }
    function genNumbers() {
      setGen(true);
      setTimeout(function () {
        var d = { id: 'i' + (++seq), no: newNumber(form.type), verify: code4(), type: form.type, pid: isFac ? null : per.id, fac: isFac ? fac.code : null, program: progCode, fields: form.fields, date: '—', status: 'draft',
          history: [{ kind: 'issue', action: txt('توليد الرقم الفريد ورمز التحقق', 'Unique number and verification code generated'), at: now(), actor: actor() }] };
        setDoc(d); setGen(false);
      }, 900);
    }
    function finish(approveNow) {
      doc.history.unshift({ kind: 'issue', action: txt('توليد ملف PDF الرسمي A4', 'Official A4 PDF generated'), at: now(), actor: actor() });
      st.docs.unshift(doc);
      if (approveNow) { doc.status = 'valid'; doc.date = today(); doc.history.unshift({ kind: 'approve', action: txt('اعتماد وإتاحة للتحقق', 'Approved and published for verification'), at: now(), actor: actor() }); log('approve', txt('إصدار واعتماد ' + doc.no, 'Issued and approved ' + doc.no)); toast(T('اتعتمدت الوثيقة وبقت متاحة للتحقق', 'Approved. The document is now verifiable')); }
      else { doc.status = 'pending'; doc.history.unshift({ kind: 'edit', action: txt('أُرسلت للاعتماد', 'Sent for approval'), at: now(), actor: actor() }); log('edit', txt('إرسال ' + doc.no + ' للاعتماد', 'Sent ' + doc.no + ' for approval')); notify(txt('وثيقة بانتظار اعتمادك', 'A document awaits your approval'), txt(doc.no + ' · ' + t.ar, doc.no + ' · ' + t.en), 'doc-' + doc.id); toast(T('اتبعتت للمدير التنفيذي للاعتماد', 'Sent to the Chief Executive for approval')); }
      emit(); setStep(5);
    }
    var back = function (n) { return h(A.Button, { variant: 'ghost', onClick: function () { setStep(n); } }, T('رجوع', 'Back')); };
    var body;
    if (step === 0) body = h(Card, { title: T('إدخال البيانات', 'Enter data'), enter: true },
      h('div', { className: 'form-grid', style: { gridTemplateColumns: '1fr' } },
        h(A.Field, { key: 'ty' + st.lang, id: 'iss-type', label: T('نوع الوثيقة', 'Document type'), defaultValue: form.type, options: DOC_TYPES.map(function (x) { return { value: x.k, label: x.k + '-' + x.n + ' · ' + P(x), hint: x.who === 'fac' ? T('منشآت', 'Facilities') : x.who === 'both' ? T('أفراد أو منشآت', 'Both') : T('أفراد', 'Individuals') }; }), searchable: true, onChange: function (e) { var o = Object.assign({}, form, { type: e.target.value, fields: {} }); setForm(o); setDoc(null); } }),
        t.who === 'both' ? h('div', { className: 'ai-field' }, h('span', { className: 'ai-field-label', id: 'iss-holder-l' }, T('صاحب الوثيقة', 'Holder')), h('div', { className: 'ai-row', role: 'radiogroup', 'aria-labelledby': 'iss-holder-l' }, [['ind', T('فرد', 'Individual')], ['fac', T('منشأة', 'Facility')]].map(function (o) { var on = (form.holder || 'ind') === o[0]; return h('button', { key: o[0], type: 'button', role: 'radio', className: 'chip', 'aria-checked': on, 'aria-pressed': on, onClick: function () { upd('holder', o[0]); } }, o[1]); }))) : null,
        isFac ? h(A.Field, { key: 'fa' + st.lang, id: 'iss-fac', label: T('المنشأة', 'Facility'), defaultValue: form.fac, options: FACILITIES.map(function (x) { return { value: x.code, label: P(x.name) }; }), onChange: function (e) { upd('fac', e.target.value); } }) :
          h(A.Field, { key: 'pe' + st.lang, id: 'iss-person', label: T('المتدرب', 'Trainee'), defaultValue: form.pid, options: PEOPLE.map(function (x) { return { value: x.id, label: P(x.name) }; }), onChange: function (e) { upd('pid', e.target.value); } }),
        h(A.Field, { key: 'pr' + progCode + st.lang, id: 'iss-prog', label: isFac ? T('نطاق التأهيل', 'Qualification scope') : T('البرنامج', 'Programme'), defaultValue: isFac ? P(fac.scope) : P(prog), disabled: true, hint: isFac ? T('من التعاقد', 'From the contract') : T('من سجل التسجيل', 'From the enrolment record') }),
        isFac ? null : h(A.Field, { key: 'hr' + progCode, id: 'iss-hours', label: T('الساعات التدريبية', 'Training hours'), mono: true, defaultValue: String(prog.hours), disabled: true }),
        t.fields.filter(function (k) { return ['prog', 'hours', 'from', 'to'].indexOf(k) === -1; }).map(function (k) { return h(A.Field, { key: 'tf' + k + form.type + st.lang, id: 'iss-' + k, label: T(FIELD_L[k][0], FIELD_L[k][1]), defaultValue: (form.fields || {})[k] || '', hint: T('بيظهر في نص الشهادة', 'Appears in the certificate text'), onChange: function (e) { var fs = Object.assign({}, form.fields); fs[k] = e.target.value; setForm(Object.assign({}, form, { fields: fs })); setDoc(null); } }); })),
      h('div', { className: 'panel-actions' }, h(A.Button, { variant: 'ghost', onClick: function () { go('s-certificates'); } }, T('إلغاء', 'Cancel')), h(A.Button, { onClick: function () { setStep(1); } }, T('التالي: مراجعة السجل', 'Next: review record'))));
    else if (step === 1) body = h(Card, { title: T('مراجعة السجل', 'Review record'), enter: true },
      h('ul', { className: 'checks' }, checks.map(function (c, i) {
        if (i >= shown) return h('li', { key: i, style: { opacity: .55 } }, h('span', { className: 'wait' }, h('span', { className: 'spinner', 'aria-hidden': 'true' })), T(c.ar, c.en), h('span', { className: 'v' }, '…'));
        return h('li', { key: i }, h('span', { className: c.ok ? 'ok' : 'no' }, h(A.Icon, { name: c.ok ? 'circle-check' : 'triangle-alert' })), T(c.ar, c.en), h('span', { className: 'v' }, c.v));
      })),
      shown >= 3 && !eligible ? h('div', { style: { marginTop: 12 } }, h(Notice, { tone: 'bad', icon: 'triangle-alert' }, T('مش مستحق لسه. ارجع واختار متدرب أو منشأة تانية، أو اطلب من قطاع التعليم والتأهيل اعتماد تقرير الإتمام (F08) أو من الجودة قفل الملاحظات.', 'Not eligible yet. Go back and pick another trainee or facility, or ask the Education sector to confirm the completion report (F08), or Quality to close the findings.'))) : null,
      shown >= 3 && eligible ? h('div', { style: { marginTop: 12 } }, h(Notice, { tone: 'good', icon: 'circle-check' }, T('السجل مكتمل ومستحق للإصدار.', 'The record is complete and eligible.'))) : null,
      h('div', { className: 'panel-actions' }, back(0), h(A.Button, { disabled: shown < 3 || !eligible, onClick: function () { setStep(2); } }, T('التالي: توليد الأرقام', 'Next: generate numbers'))));
    else if (step === 2) body = h(Card, { title: T('توليد الأرقام', 'Generate numbers'), enter: true },
      h('p', { className: 'muted', style: { marginTop: 0 } }, T('رقم وثيقة فريد ورمز تحقق مربوطين بسجل حقيقي في قاعدة البيانات. الأرقام دي مش بتتكرر ولا بتتعدل بعد كده.', 'A unique document number and verification code linked to a real database record. They are never reused or edited.')),
      h('div', { className: 'numgen' },
        h('div', null, h('span', null, T('رقم الوثيقة', 'Document no.')), h('b', null, doc ? doc.no : gen ? '……' : t.k + '-' + t.n + '-2026-#####')),
        h('div', null, h('span', null, T('رمز التحقق', 'Verification code')), h('b', null, doc ? doc.verify : gen ? '……' : '####-####')),
        h('div', null, h('span', null, isFac ? T('كود المنشأة', 'Facility code') : T('الرقم الأكاديمي', 'Academic no.')), h('b', null, isFac ? fac.code : 'AIAETAR-' + per.id))),
      h('div', { className: 'panel-actions' }, back(1),
        doc ? h(A.Button, { onClick: function () { setStep(3); } }, T('التالي: توليد PDF', 'Next: generate PDF')) :
          h(A.Button, { icon: gen ? undefined : 'qr-code', disabled: gen, onClick: genNumbers }, gen ? h('span', { className: 'spinner', 'aria-hidden': 'true' }) : null, gen ? T('جارٍ التوليد', 'Generating') : T('توليد الرقم ورمز التحقق', 'Generate number and code'))));
    else if (step === 3) body = h(Card, { title: T('توليد PDF', 'Generate PDF'), enter: true },
      h('ul', { className: 'checks' },
        h('li', null, h('span', { className: 'ok' }, h(A.Icon, { name: 'circle-check' })), T('قالب A4 الموحد · ', 'Unified A4 template · ') + P(t)),
        h('li', null, h('span', { className: 'ok' }, h(A.Icon, { name: 'circle-check' })), T('QR بيفتح صفحة التحقق برمز الوثيقة', 'QR opens the verification page with the document code')),
        h('li', null, h('span', { className: 'wait' }, h(A.Icon, { name: 'triangle-alert' })), T('التوقيع والختم: بدائل مؤقتة لحد ما المعهد يسلمهم', 'Signature and stamp: placeholders until the institute supplies them'))),
      h('div', { className: 'panel-actions' }, back(2), h(A.Button, { icon: 'file-text', onClick: function () { setStep(4); } }, T('اعتماد الملف والانتقال للاعتماد', 'Accept the file and continue'))));
    else if (step === 4) body = h(Card, { title: T('الاعتماد والإتاحة', 'Approve and publish'), enter: true },
      h('p', { className: 'muted', style: { marginTop: 0 } }, T('الاعتماد خطوة واحدة من المسؤول المخوّل. بعدها الوثيقة بتبقى «سارية» في صفحة التحقق.', 'Approval is one step by the authorized officer. After it, the document shows as Valid on the verification page.')),
      CAN_APPROVE[st.role] ? h(Notice, { tone: 'good', icon: 'shield-check' }, T('دورك (المدير التنفيذي) يقدر يعتمد مباشرة.', 'Your role (Chief Executive) can approve directly.')) :
        h(Notice, { icon: 'history' }, T('دورك بيجهّز الوثيقة، والاعتماد النهائي للمدير التنفيذي. هتوصله في الإشعارات.', 'Your role prepares the document; final approval belongs to the Chief Executive, who is notified.')),
      h('div', { className: 'panel-actions' }, back(3),
        CAN_APPROVE[st.role] ? h(A.Button, { icon: 'check', onClick: function () { finish(true); } }, T('اعتماد وإتاحة', 'Approve and publish')) : h(A.Button, { variant: 'navy', icon: 'check', onClick: function () { finish(false); } }, T('إرسال للاعتماد', 'Send for approval'))));
    else body = h(Card, { enter: true },
      h('div', { className: 'success' },
        h('div', { className: 'big' }, h(A.Icon, { name: doc.status === 'valid' ? 'shield-check' : 'history' })),
        h('h2', { className: 'card-h', style: { margin: 0 } }, doc.status === 'valid' ? T('الوثيقة سارية ومتاحة للتحقق', 'The document is valid and verifiable') : T('الوثيقة بانتظار الاعتماد', 'The document awaits approval')),
        h('p', { className: 'muted', style: { margin: 0 } }, doc.status === 'valid' ? T('أي حد يمسح الـ QR هيشوف الحالة الفعلية للوثيقة.', 'Anyone who scans the QR sees the live state of the document.') : T('غيّر الدور لـ«المدير التنفيذي» واعتمدها من الرئيسية أو من صفحة الوثيقة.', 'Switch the role to Chief Executive and approve it from Home or the document page.')),
        h(QR, { code: doc.verify, big: true })),
      h('div', { className: 'copy-row' }, h('code', null, 'https://aiaetar.com/' + st.lang + '/verify/' + doc.verify), h(A.Button, { size: 'sm', variant: 'outline', onClick: function () { copy('https://aiaetar.com/' + st.lang + '/verify/' + doc.verify); } }, T('نسخ', 'Copy'))),
      h('div', { className: 'panel-actions' }, h(A.Button, { variant: 'ghost', onClick: function () { setStep(0); setDoc(null); } }, T('إصدار وثيقة أخرى', 'Issue another')), linkBtn(T('فتح الوثيقة', 'Open document'), 'doc-' + doc.id, 'outline', 'eye', 'md'),
        h(A.Button, { icon: 'qr-code', onClick: function () { window.__verifyQ = doc.verify; go('verify'); } }, T('جرّب التحقق', 'Try verification'))));
    return h(React.Fragment, null,
      h(PageHead, { title: T('إصدار وثيقة', 'Issue a document'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('certificates'), 's-certificates'], [T('إصدار', 'Issue')]] }),
      h(Card, null, h(A.IssueStepper, { current: step, onStepClick: step < 5 ? function (i) { setStep(i); } : undefined })),
      h('div', { className: 'split' }, body,
        h('div', { className: 'preview-pane' }, h('div', { className: 'lbl' }, h('span', null, T('معاينة حيّة', 'Live preview')), h(A.StatusBadge, { status: doc ? doc.status : 'draft' })), h(CertFor, { doc: draft }))));
  }

  // ───────────────────────── bulk ─────────────────────────
  var BULK = [
    { r: 2, name: ex('سارة محمود', 'Sara Mahmoud'), nid: '29901010101234', done: 1 }, { r: 3, name: ex('أحمد علي', 'Ahmed Ali'), nid: '29507150105678', done: 1 },
    { r: 4, name: ex('منى حسن', 'Mona Hassan'), nid: '30003220109012', done: 0, err: ['الإتمام غير معتمد', 'Completion not confirmed'] },
    { r: 5, name: ex('ليلى مصطفى', 'Laila Mostafa'), nid: '30104110103456', done: 1 }, { r: 6, name: ex('عمر خالد', 'Omar Khaled'), nid: '', done: 1, err: ['الرقم القومي ناقص', 'National ID missing'] },
    { r: 7, name: ex('هالة سمير', 'Hala Samir'), nid: '29812030107890', done: 1 }, { r: 8, name: ex('يوسف نبيل', 'Youssef Nabil'), nid: '29606180102345', done: 1 },
    { r: 9, name: ex('نور الدين', 'Nour Eldin'), nid: '30207250106789', done: 1 }];
  function Bulk() {
    var st = useStore();
    var s = useState('idle'), phase = s[0], setPhase = s[1];
    var o = useState(false), over = o[0], setOver = o[1];
    var fnm = useState(null), fname = fnm[0] || T('دفعة-الجودة-نوفمبر.xlsx', 'quality-batch-november.xlsx'), setFname = fnm[1];
    var pr = useState(0), prog = pr[0], setProg = pr[1];
    var inp = useRef(null);
    var good = BULK.filter(function (x) { return !x.err; });
    function run(nextPhase, done) { setPhase(nextPhase); setProg(0); var i = 0; var t = setInterval(function () { i += 1; setProg(Math.round(i / BULK.length * 100)); if (i >= BULK.length) { clearInterval(t); setTimeout(done, 250); } }, 160); }
    function start(name) { if (name) setFname(name); run('checking', function () { setPhase('preview'); }); }
    function issueAll() {
      run('issuing', function () {
        good.forEach(function (x) { st.docs.unshift({ id: 'b' + (++seq), no: newNumber('TRN'), verify: code4(), type: 'TRN', pid: null, fac: null, holderObj: x.name, program: 'PRG-CRS-027', date: '—', status: 'pending', history: [{ kind: 'issue', action: txt('إصدار جماعي من Excel', 'Bulk issued from Excel'), at: now(), actor: actor() }] }); });
        log('issue', txt('إصدار جماعي ' + good.length + ' وثيقة من ' + fname, 'Bulk issued ' + good.length + ' documents from ' + fname), txt('تم تخطي ' + (BULK.length - good.length) + ' صفوف بها أخطاء.', (BULK.length - good.length) + ' rows with errors were skipped.'));
        notify(txt(good.length + ' وثائق بانتظار اعتمادك', good.length + ' documents await your approval'), txt('دفعة أساسيات الجودة والاعتمادية', 'Quality & Accreditation Fundamentals batch'), 's-certificates'); emit(); setPhase('done');
      });
    }
    if (!CAN_ISSUE[st.role]) return h(NoAccess);
    var stages = [['upload', T('رفع الملف', 'Upload')], ['check', T('فحص الصفوف', 'Check rows')], ['issue', T('الإصدار', 'Issue')], ['zip', T('الملف المضغوط', 'ZIP file')]];
    var at = { idle: 0, checking: 1, preview: 1, issuing: 2, done: 4 }[phase];
    return h(React.Fragment, null,
      h(PageHead, { title: T('إصدار جماعي من Excel', 'Bulk issue from Excel'), sub: T('ارفع ملف بالمتدربين، والنظام بيفحص كل صف ويصدر الصالح منها ويجمع ملفات PDF في ملف مضغوط.', 'Upload a file of trainees. The system checks each row, issues the valid ones and bundles the PDFs into a ZIP.'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('certificates'), 's-certificates'], [T('إصدار جماعي', 'Bulk issue')]] }),
      h('div', { className: 'steps-mini enter' }, stages.map(function (x, i) { return h('span', { key: x[0], className: i < at ? 'done' : i === at ? 'on' : '' }, (i < at ? '✓ ' : '') + x[1]); })),
      phase === 'idle' ? h('div', { className: 'drop enter' + (over ? ' over' : ''), onDragOver: function (e) { e.preventDefault(); setOver(true); }, onDragLeave: function () { setOver(false); }, onDrop: function (e) { e.preventDefault(); setOver(false); var f = e.dataTransfer.files && e.dataTransfer.files[0]; start(f ? f.name : null); } },
        h('div', { className: 'ic' }, h(A.Icon, { name: 'upload' })), h('b', null, T('اسحب ملف Excel هنا', 'Drag an Excel file here')),
        h('span', { className: 'small muted' }, T('الأعمدة: الاسم، الرقم القومي، البرنامج، تاريخ الإتمام', 'Columns: name, national ID, programme, completion date')),
        h('div', { className: 'ai-row', style: { justifyContent: 'center' } },
          h('input', { ref: inp, type: 'file', accept: '.xlsx,.xls,.csv', id: 'bulk-file', hidden: true, onChange: function (e) { var f = e.target.files[0]; start(f ? f.name : null); } }),
          h(A.Button, { variant: 'outline', onClick: function () { inp.current && inp.current.click(); } }, T('اختيار ملف', 'Choose a file')),
          h(A.Button, { variant: 'navy', onClick: function () { start(null); } }, T('استخدم الملف التجريبي', 'Use the sample file'))),
        h('span', { className: 'sample' }, T('في النموذج الأولي أي ملف بيتعرض بالبيانات التجريبية.', 'In the prototype any file shows the sample data.'))) : null,
      phase === 'checking' || phase === 'issuing' ? h(Card, { enter: true, title: phase === 'checking' ? T('جارٍ فحص ', 'Checking ') + fname : T('جارٍ الإصدار', 'Issuing') },
        h(Meter, { value: prog, tone: 'gold', label: T('التقدم', 'Progress') }), h('p', { className: 'small muted', style: { margin: '8px 0 0' } }, h('span', { className: 'ai-mono' }, prog + '%'), ' · ', T('الصف ', 'Row ') + Math.min(BULK.length + 1, Math.max(2, Math.round(prog / 100 * BULK.length) + 1)))) : null,
      phase === 'preview' || phase === 'done' ? h(Card, { title: fname, enter: true, extra: h('span', { className: 'small muted' }, P(program('PRG-CRS-027')) + ' · ' + T('شهادة إتمام برنامج تدريبي متخصص', 'Specialized Training Programme Completion')) },
        h(Notice, { tone: 'warn', icon: 'triangle-alert' }, good.length + T(' صفوف جاهزة للإصدار، و', ' rows are ready, and ') + (BULK.length - good.length) + T(' صفوف فيها أخطاء هتتخطى. صحّحها في الملف وارفعه تاني.', ' rows have errors and will be skipped. Fix them in the file and upload again.')),
        h('div', { style: { marginTop: 12 } }, h(A.DataTable, { key: st.lang, title: T('صفوف الملف', 'File rows'), onExport: null, pageSize: 8,
          renderDetail: function (x) { return x.err ? h(Notice, { tone: 'bad', icon: 'triangle-alert' }, h('b', null, T(x.err[0], x.err[1])), ' · ', T('صحّح الصف ' + x.r + ' في الملف وارفعه تاني. باقي الصفوف هتتصدر عادي.', 'Fix row ' + x.r + ' in the file and upload it again. The other rows are issued as usual.')) : h(Notice, { tone: 'good', icon: 'circle-check' }, T('الصف جاهز: الرقم القومي سليم والإتمام معتمد. هيتصدر له رقم وثيقة ورمز تحقق وQR.', 'Ready: the national ID is valid and completion is confirmed. It will get a document number, verification code and QR.')); },
          columns: [
          { key: 'r', label: T('الصف', 'Row'), mono: true }, { key: 'name', label: T('الاسم', 'Name') }, { key: 'nid', label: T('الرقم القومي', 'National ID'), mono: true },
          { key: 'done', label: T('الإتمام', 'Completion') },
          { key: 'ok', label: T('الفحص', 'Check'), filter: true, filterValue: function (x) { return x.err ? T('فيه خطأ', 'Has an error') : T('جاهز', 'Ready'); }, render: function (x) { return x.err ? h('span', { className: 'ai-badge ai-badge-revoked' }, T(x.err[0], x.err[1])) : h('span', { className: 'ai-badge ai-badge-valid' }, T('جاهز', 'Ready')); } }],
          rows: BULK.map(function (x) { return { r: x.r, name: P(x.name), nid: x.nid || '—', done: x.done ? T('معتمد', 'Confirmed') : T('غير معتمد', 'Not confirmed'), err: x.err }; }) })),
        phase === 'preview' ? h('div', { className: 'panel-actions' }, h(A.Button, { variant: 'ghost', onClick: function () { setPhase('idle'); } }, T('رفع ملف آخر', 'Upload another file')), h(A.Button, { icon: 'award', onClick: issueAll }, T('إصدار ', 'Issue ') + good.length + T(' وثائق', ' documents'))) :
          h('div', { style: { marginTop: 12, display: 'grid', gap: 12 } }, h(Notice, { tone: 'good', icon: 'circle-check' }, T('اتصدرت ', 'Issued ') + good.length + T(' وثائق وبقت بانتظار الاعتماد. الملف المضغوط بملفات PDF جاهز، وفي النسخة الفعلية بيتحمل من هنا.', ' documents, now awaiting approval. The ZIP of PDFs is ready; in the real system it downloads here.')),
            h('div', { className: 'panel-actions', style: { marginTop: 0 } }, h(A.Button, { variant: 'outline', icon: 'download', onClick: function () { toast(T('في النسخة الفعلية الملف المضغوط بيتحمل هنا', 'In the real system the ZIP downloads here')); } }, 'certificates.zip'), linkBtn(T('سجل الشهادات', 'Certificate register'), 's-certificates', 'navy', null, 'md')))) : null);
  }

  // ───────────────────────── transcript ─────────────────────────
  function Transcript(p) {
    var st = useStore();
    var per = person(p.id);
    var courses = [
      { code: 'QA-101', name: txt('مبادئ إدارة الجودة', 'Principles of quality management'), hours: 12, grade: 88 }, { code: 'QA-205', name: txt('التدقيق الداخلي وفق ISO 19011', 'Internal auditing to ISO 19011'), hours: 18, grade: 82 },
      { code: 'QA-210', name: txt('عدم المطابقة والإجراءات التصحيحية', 'Nonconformity and corrective action'), hours: 12, grade: 79 }, { code: 'QA-301', name: txt('مؤشرات الأداء والفاعلية', 'Performance and effectiveness indicators'), hours: 16, grade: 90 },
      { code: 'QA-320', name: txt('ضبط الوثائق والسجلات', 'Document and record control'), hours: 10, grade: 85 }, { code: 'PRJ-400', name: txt('مشروع تطبيقي', 'Applied project'), hours: 28, grade: 84 }];
    var total = courses.reduce(function (a, c) { return a + c.hours; }, 0);
    var avg = Math.round(courses.reduce(function (a, c) { return a + c.grade * c.hours; }, 0) / total);
    function word(g) { return g >= 85 ? T('امتياز', 'Excellent') : g >= 75 ? T('جيد جدًا', 'Very good') : g >= 65 ? T('جيد', 'Good') : g >= 60 ? T('مقبول', 'Pass') : T('لم يجتز', 'Fail'); }
    var docs = st.docs.filter(function (d) { return d.pid === per.id; });
    return h(React.Fragment, null,
      h(PageHead, { title: T('السجل الأكاديمي', 'Academic record'), sub: P(per.name) + ' · AIAETAR-' + per.id, crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('individuals'), 's-individuals'], [T('السجل الأكاديمي', 'Academic record')]] },
        h(A.Button, { variant: 'outline', icon: 'download', onClick: function () { toast(T('في النسخة الفعلية كشف الدرجات بيتحمل PDF هنا', 'In the real system the transcript PDF downloads here')); } }, T('كشف الدرجات PDF', 'Transcript PDF'))),
      h('div', { className: 'grid-2' },
        h(A.DataTable, { key: st.lang, title: P(program(per.prog)), onExport: function (list) { exportRows(T('كشف الدرجات', 'the transcript'), list); }, pageSize: 10,
          renderDetail: function (r) { return h(Detail, { items: [[T('الساعات المعتمدة', 'Credit hours'), String(r.hours), 1], [T('الدرجة', 'Grade'), r.grade + ' / 100', 1], [T('الوزن في المعدل', 'Weight in average'), Math.round(r.hours / 96 * 100) + '%', 1], [T('المصدر', 'Source'), T('مُدخلة من قطاع التعليم والتأهيل', 'Entered by the Education & Qualification sector')]] }); },
          columns: [
          { key: 'code', label: T('الكود', 'Code'), mono: true }, { key: 'name', label: T('المقرر', 'Course') }, { key: 'hours', label: T('الساعات', 'Hours'), mono: true }, { key: 'grade', label: T('الدرجة', 'Grade'), mono: true },
          { key: 'w', label: T('التقدير', 'Result'), sortable: false, filter: true, filterValue: function (r) { return word(r.grade); }, render: function (r) { return h('span', { className: 'ai-badge ' + (r.grade >= 60 ? 'ai-badge-valid' : 'ai-badge-revoked') }, word(r.grade)); } }],
          rows: courses.map(function (c) { return { code: c.code, name: P(c.name), hours: c.hours, grade: c.grade }; }) }),
        h('div', { className: 'stack' },
          h(Card, { title: T('الملخص', 'Summary') },
            h('div', { className: 'ai-row', style: { gap: 20, alignItems: 'center' } }, h(Ring, { value: avg, label: T('المعدل', 'Average') }),
              h('dl', { className: 'kv', style: { flex: 1, minWidth: 180 } },
                h('dt', null, T('التقدير العام', 'Overall')), h('dd', null, word(avg)),
                h('dt', null, T('إجمالي الساعات', 'Total hours')), h('dd', { className: 'ai-mono' }, String(total)),
                h('dt', null, T('جهة العمل', 'Employer')), h('dd', null, P(per.place))))),
          h(Card, { title: T('الوثائق الصادرة', 'Issued documents') },
            docs.length ? docs.map(function (d) { return h('div', { key: d.id, className: 'list-row' }, h('div', null, h('div', { style: { fontWeight: 600 } }, P(typeOf(d.type))), h('div', { className: 'ai-mono small muted' }, d.no)), h('div', { className: 'ai-row' }, h(A.StatusBadge, { status: d.status }), linkBtn(T('عرض', 'View'), 'doc-' + d.id, 'ghost', 'eye'))); }) :
              h('p', { className: 'muted', style: { margin: 0 } }, T('مفيش وثائق صادرة لسه.', 'No documents issued yet.'))))));
  }

  // ───────────────────────── reports ─────────────────────────
  function Reports() {
    var st = useStore();
    var pr = useState(6), period = pr[0], setPeriod = pr[1];
    var hv = useState(null), hover = hv[0], setHover = hv[1];
    var all = [['12', 61], ['01', 74], ['02', 69], ['03', 88], ['04', 92], ['05', 101], ['06', 96], ['07', 132], ['08', 118], ['09', 154], ['10', 171], ['11', 139]];
    var months = all.slice(12 - period);
    var W = 620, H = 240, L = 36, B = 30, max = 200;
    function y(v) { return H - B - (v / max) * (H - B - 18); }
    var bw = (W - L - 12) / months.length;
    var byType = [['TRN', 412], ['DIP', 136], ['AUD', 88], ['FEL', 41], ['INST', 12], ['OPS', 9]];
    var bmax = 412;
    function exp(name) { log('export', txt('تصدير ' + name, 'Exported ' + name)); emit(); toast(T('في النسخة الفعلية التقرير بيتحمل Excel هنا', 'In the real system the report downloads as Excel here')); }
    return h(React.Fragment, null,
      h(PageHead, { title: sectionName('reports'), sub: T('تقارير وإحصائيات تشغيلية جاهزة مع تصدير Excel.', 'Ready operational reports and statistics with Excel export.'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('reports')]] },
        h('div', { className: 'tabs', role: 'group', 'aria-label': T('الفترة', 'Period') }, [[6, T('آخر 6 شهور', 'Last 6 months')], [12, T('آخر 12 شهر', 'Last 12 months')]].map(function (x) {
          return h('button', { key: x[0], type: 'button', className: 'tab', 'aria-pressed': period === x[0], onClick: function () { setPeriod(x[0]); } }, x[1]);
        })),
        h(A.Button, { variant: 'outline', icon: 'download', onClick: function () { exp(T('تقرير الإصدار الشهري', 'monthly issuance report')); } }, T('تصدير Excel', 'Export Excel'))),
      h('div', { className: 'grid-4' },
        h(A.StatCard, { label: T('وثائق صدرت في الفترة', 'Documents in period'), icon: 'award', value: String(months.reduce(function (a, m) { return a + m[1]; }, 0)), foot: T('أرقام توضيحية', 'Illustrative figures') }),
        h(A.StatCard, { label: T('عمليات التحقق', 'Verification checks'), icon: 'qr-code', value: '2,418' }),
        h(A.StatCard, { label: T('ملغاة ومستبدلة', 'Revoked and superseded'), icon: 'refresh-cw', value: '57' }),
        h(A.StatCard, { label: T('عدم مطابقة مفتوحة', 'Open nonconformities'), icon: 'shield-check', value: '6' })),
      h('div', { className: 'grid-2' },
        h(Card, { title: T('الوثائق الصادرة شهريًا', 'Documents issued per month'), extra: h('span', { className: 'small muted' }, T('مرّر على الأعمدة', 'Hover the bars')) },
          h('div', { style: { overflowX: 'auto' } }, h('svg', { className: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: { maxWidth: W, minWidth: 320, display: 'block' }, role: 'img', 'aria-label': T('عدد الوثائق الصادرة شهريًا', 'Documents issued per month') },
            [0, 50, 100, 150, 200].map(function (v) { return h('g', { key: v }, h('line', { className: 'grid', x1: L, x2: W - 4, y1: y(v), y2: y(v) }), h('text', { x: L - 6, y: y(v) + 4, textAnchor: 'end' }, String(v))); }),
            months.map(function (m, i) {
              var x = L + 6 + i * bw, w = Math.max(10, bw - (period === 12 ? 8 : 16)), on = hover === i;
              return h('g', { key: m[0] + period, className: 'b', tabIndex: 0, onMouseEnter: function () { setHover(i); }, onMouseLeave: function () { setHover(null); }, onFocus: function () { setHover(i); }, onBlur: function () { setHover(null); } },
                h('rect', { className: 'bar' + (i === months.length - 1 ? ' last' : ''), x: x, y: y(m[1]), width: w, height: H - B - y(m[1]), rx: 4 }),
                h('text', { x: x + w / 2, y: H - 10, textAnchor: 'middle' }, m[0]),
                on ? h('g', null, h('rect', { className: 'tip', x: x + w / 2 - 26, y: y(m[1]) - 28, width: 52, height: 22, rx: 4 }), h('text', { className: 'tip-t', x: x + w / 2, y: y(m[1]) - 13, textAnchor: 'middle' }, String(m[1]))) : null);
            })))),
        h(Card, { title: T('حسب نوع الوثيقة', 'By document type') },
          h('div', { className: 'hbar' }, byType.map(function (b) { return h('div', { key: b[0], className: 'hbar-row' }, h('span', null, P(typeOf(b[0]))), h(Meter, { value: b[1] / bmax * 100, tone: 'gold', label: P(typeOf(b[0])) }), h('b', null, String(b[1]))); })))),
      h(A.DataTable, { key: st.lang, title: T('التقارير الجاهزة', 'Ready reports'), onExport: null, selectable: true,
        bulkActions: function (sel, clear) { return [h(A.Button, { key: 'x', size: 'sm', variant: 'outline', icon: 'download', onClick: function () { sel.forEach(function (r) { exp(r.n); }); clear(); } }, T('تصدير المحدد', 'Export selected'))]; },
        rowActions: function (r) { return [{ label: T('تصدير Excel', 'Export Excel'), icon: 'download', onClick: function () { exp(r.n); } }, { label: T('تفعيل الإرسال الدوري داخل النظام', 'Turn on in-app scheduling'), icon: 'bell', onClick: function () { toast(T('هيوصلك إشعار كل ما التقرير يجهز', 'You will be notified each time the report is ready')); } }]; },
        renderDetail: function (r) { return h(Detail, { items: [[T('المحتوى', 'Contents'), r.d], [T('آخر تحديث', 'Last refreshed'), '2026-11-24 06:00', 1], [T('الصيغة', 'Format'), 'Excel (.xlsx)']] }); },
        columns: [{ key: 'n', label: T('التقرير', 'Report') }, { key: 'f', label: T('التكرار', 'Frequency'), filter: true }, { key: 'a', label: '', sortable: false, render: function (r) { return h(A.Button, { size: 'sm', variant: 'ghost', icon: 'download', onClick: function () { exp(r.n); } }, 'Excel'); } }],
        rows: [{ n: T('الوثائق الصادرة حسب النوع والحالة', 'Documents by type and status'), f: T('شهري', 'Monthly'), d: T('عدد الوثائق لكل نموذج من النماذج المعتمدة، مقسمة حسب الحالة.', 'Document counts for each approved model, split by status.') }, { n: T('عمليات التحقق العامة حسب الوثيقة', 'Public verification checks by document'), f: T('أسبوعي', 'Weekly'), d: T('كل عملية تحقق من الصفحة العامة: الرقم والنتيجة والوقت.', 'Every check on the public page: number, result and time.') }, { n: T('الوثائق الملغاة والمستبدلة وأسبابها', 'Revoked and superseded documents with reasons'), f: T('شهري', 'Monthly'), d: T('الوثائق اللي اتلغت أو اتستبدلت مع السبب ومين نفّذ.', 'Revoked or replaced documents with the reason and who did it.') }, { n: T('عدم المطابقة والإجراءات التصحيحية F14', 'Nonconformity and corrective action F14'), f: T('شهري', 'Monthly') }, { n: T('التعاقدات السارية وتواريخ الانتهاء', 'Active contracts and end dates'), f: T('شهري', 'Monthly') }] }));
  }

  // ───────────────────────── users & permissions ─────────────────────────
  // ───────────────────────── per-user permissions ─────────────────────────
  var PERM_GROUPS = [
    { id: 'cert', ar: 'الشهادات', en: 'Certificates', perms: [
      ['cert.view', 'عرض الوثائق', 'View documents'], ['cert.issue', 'إصدار', 'Issue'], ['cert.bulk', 'إصدار جماعي', 'Bulk issue'],
      ['cert.approve', 'اعتماد نهائي', 'Final approval'], ['cert.revoke', 'إلغاء واستبدال', 'Revoke & replace']] },
    { id: 'rec', ar: 'السجلات', en: 'Records', perms: [
      ['rec.view', 'عرض', 'View'], ['rec.add', 'إضافة', 'Add'], ['rec.edit', 'تعديل', 'Edit'], ['rec.archive', 'أرشفة', 'Archive'], ['rec.export', 'تصدير Excel', 'Export Excel']] },
    { id: 'admin', ar: 'الإدارة', en: 'Administration', perms: [
      ['rep.view', 'التقارير', 'Reports'], ['audit.view', 'سجل التدقيق', 'Audit log'], ['users.manage', 'إدارة المستخدمين', 'Manage users']] }
  ];
  var ALL_PERMS = []; PERM_GROUPS.forEach(function (g) { g.perms.forEach(function (x) { ALL_PERMS.push(x[0]); }); });
  var ROLE_PERMS = {
    ceo: ALL_PERMS.slice(),
    education: ['cert.view', 'cert.issue', 'cert.bulk', 'rec.view', 'rec.add', 'rec.edit', 'rec.archive', 'rec.export', 'rep.view'],
    quality: ['cert.view', 'rec.view', 'rec.add', 'rec.edit', 'rec.export', 'rep.view', 'audit.view'],
    certificates: ['cert.view', 'cert.issue', 'cert.bulk', 'cert.revoke', 'rec.view', 'rec.export', 'rep.view'],
    trainer: ['rec.view'], trainee: [], facility: []
  };
  var STAFF = [
    { id: 'u1', name: { ar: 'د. فرحات', en: 'Dr. Farhat' }, email: 'ceo@aiaetar.com', role: 'ceo', active: true, job: 'المدير التنفيذي', dept: 'الإدارة العليا', created: '2026-01-05', last: '2026-11-24 09:12' },
    { id: 'u2', name: ex('أ. سامية عبد الرحمن', 'Ms. Samia Abdelrahman'), email: 'education@aiaetar.com', role: 'education', active: true, gender: 'f', nid: '28603140101546', birth: '1986-03-14', nat: 'eg', gov: '01', address: 'المعادي، القاهرة', phone: '01001472583', phone2: '', job: 'مدير قطاع التعليم والتأهيل', dept: 'التعليم والتأهيل', created: '2026-01-06', last: '2026-11-23 17:40' },
    { id: 'u3', name: ex('أ. هبة سالم', 'Ms. Heba Salem'), email: 'h.salem@aiaetar.com', role: 'education', active: true, gender: 'f', nid: '29108211202247', birth: '1991-08-21', nat: 'eg', gov: '12', address: 'المنصورة، الدقهلية', phone: '01114725836', phone2: '', job: 'منسقة برامج', dept: 'التعليم والتأهيل', created: '2026-02-10', last: '2026-11-20 10:02' },
    { id: 'u4', name: ex('م. طارق نبيل', 'Eng. Tarek Nabil'), email: 'quality@aiaetar.com', role: 'quality', active: true, gender: 'm', nid: '28401170201933', birth: '1984-01-17', nat: 'eg', gov: '02', address: 'سيدي جابر، الإسكندرية', phone: '01223698741', phone2: '', job: 'مدير مراقبة وتوكيد الجودة', dept: 'الجودة', created: '2026-01-06', last: '2026-11-22 11:05' },
    { id: 'u5', name: ex('أ. نادية فوزي', 'Ms. Nadia Fawzy'), email: 'n.fawzy@aiaetar.com', role: 'quality', active: false, gender: 'f', nid: '28906052101286', birth: '1989-06-05', nat: 'eg', gov: '21', address: 'الهرم، الجيزة', phone: '01556321478', phone2: '', job: 'مراجِعة جودة', dept: 'الجودة', created: '2026-03-01', last: '2026-09-30 14:10' },
    { id: 'u6', name: ex('منى حسن', 'Mona Hassan'), email: 'certificates@aiaetar.com', role: 'certificates', active: true, gender: 'f', nid: '29312300101564', birth: '1993-12-30', nat: 'eg', gov: '01', address: 'شبرا، القاهرة', phone: '01016549873', phone2: '', job: 'مسؤول الشهادات', dept: 'الشهادات', created: '2026-01-08', last: '2026-11-24 08:55' },
    { id: 'u7', name: ex('كريم عادل', 'Karim Adel'), email: 'k.adel@aiaetar.com', role: 'certificates', active: true, gender: 'm', nid: '29502141601378', birth: '1995-02-14', nat: 'eg', gov: '16', address: 'طنطا، الغربية', phone: '01147852369', phone2: '', job: 'أخصائي إصدار', dept: 'الشهادات', created: '2026-04-12', last: '2026-11-23 12:31' },
    { id: 'u8', name: ex('عمرو شريف', 'Amr Sherif'), email: 'a.sherif@aiaetar.com', role: 'certificates', active: true, gender: 'm', nid: '29710092101111', birth: '1997-10-09', nat: 'eg', gov: '21', address: '6 أكتوبر، الجيزة', phone: '01287456321', phone2: '', job: 'أخصائي إصدار', dept: 'الشهادات', created: '2026-05-03', last: '2026-11-21 15:48' },
    { id: 'u9', name: ex('د. رانيا فؤاد', 'Dr. Rania Fouad'), email: 'r.fouad@aiaetar.com', role: 'trainer', active: true, gender: 'f', nid: '28205120101826', birth: '1982-05-12', nat: 'eg', gov: '01', address: 'مدينة نصر، القاهرة', phone: '01001234567', phone2: '0224015566', job: 'مدربة', dept: 'التدريب', created: '2026-01-20', last: '2026-11-22 18:05' },
    { id: 'u10', name: ex('م. ياسر محمد', 'Eng. Yasser Mohamed'), email: 'y.mohamed@aiaetar.com', role: 'trainer', active: true, gender: 'm', nid: '27911032102335', birth: '1979-11-03', nat: 'eg', gov: '21', address: 'الدقي، الجيزة', phone: '01112345678', phone2: '', job: 'مدرب', dept: 'التدريب', created: '2026-01-20', last: '2026-11-19 09:20' }
  ];
  store.userPerms = {};
  STAFF.forEach(function (u) { store.userPerms[u.id] = ROLE_PERMS[u.role].slice(); });
  store.userPerms.u7.push('cert.approve'); store.userPerms.u7 = store.userPerms.u7.filter(function (x) { return x !== 'cert.revoke'; });
  store.userPerms.u3 = store.userPerms.u3.filter(function (x) { return x !== 'rec.archive'; });
  function same(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) !== -1; }); }
  function permName(id) { for (var i = 0; i < PERM_GROUPS.length; i++) for (var j = 0; j < PERM_GROUPS[i].perms.length; j++) if (PERM_GROUPS[i].perms[j][0] === id) return T(PERM_GROUPS[i].perms[j][1], PERM_GROUPS[i].perms[j][2]); return id; }

  function UserPerms() {
    var st = useStore();
    var dq = useState(function () { return JSON.parse(JSON.stringify(store.userPerms)); }), draft = dq[0], setDraft = dq[1];
    var qq = useState(''), q = qq[0], setQ = qq[1];
    var rf = useState('all'), roleF = rf[0], setRoleF = rf[1];
    var gf = useState('all'), grpF = gf[0], setGrpF = gf[1];
    var cf = useState(false), customOnly = cf[0], setCustomOnly = cf[1];
    var editable = st.role === 'ceo';
    var groups = PERM_GROUPS.filter(function (g) { return grpF === 'all' || g.id === grpF; });
    var ql = q.trim().toLowerCase();
    var rows = STAFF.filter(function (u) {
      if (roleF !== 'all' && u.role !== roleF) return false;
      if (customOnly && same(draft[u.id], ROLE_PERMS[u.role])) return false;
      if (!ql) return true;
      var hay = [u.name.ar, u.name.en, u.email, A.ROLES[u.role].ar, A.ROLES[u.role].en].join(' ').toLowerCase();
      var permHit = draft[u.id].some(function (p) { return permName(p).toLowerCase().indexOf(ql) !== -1; });
      return hay.indexOf(ql) !== -1 || permHit;
    });
    var changes = 0; STAFF.forEach(function (u) { ALL_PERMS.forEach(function (p) { if ((draft[u.id].indexOf(p) !== -1) !== (st.userPerms[u.id].indexOf(p) !== -1)) changes++; }); });
    function toggle(uid, p) { var o = JSON.parse(JSON.stringify(draft)); var i = o[uid].indexOf(p); if (i === -1) o[uid].push(p); else o[uid].splice(i, 1); setDraft(o); }
    function reset(u) { var o = JSON.parse(JSON.stringify(draft)); o[u.id] = ROLE_PERMS[u.role].slice(); setDraft(o); }
    function save() { store.userPerms = JSON.parse(JSON.stringify(draft)); log('edit', txt('تعديل صلاحيات المستخدمين (' + changes + ' تغيير)', 'User permissions edited (' + changes + ' changes)')); emit(); toast(T('اتحفظت صلاحيات المستخدمين', 'User permissions saved')); }
    var hl = function (text) {
      if (!ql) return text; var i = text.toLowerCase().indexOf(ql); if (i === -1) return text;
      return [text.slice(0, i), h('mark', { key: 'm' }, text.slice(i, i + ql.length)), text.slice(i + ql.length)];
    };
    var customCount = STAFF.filter(function (u) { return !same(draft[u.id], ROLE_PERMS[u.role]); }).length;
    return h(React.Fragment, null,
      h(Card, { title: T('صلاحيات المستخدمين', 'User permissions'), extra: h('span', { className: 'small muted' }, editable ? T('اضغط على أي خانة لتغييرها. الصلاحية المختلفة عن دور المستخدم بتتعلّم «مخصّصة».', 'Click any cell to change it. Permissions that differ from the user\'s role are marked Custom.') : T('العرض فقط. التعديل للمدير التنفيذي.', 'View only. Editing is for the Chief Executive.')) },
        h('div', { className: 'up-tools' },
          h('div', { className: 'ai-search up-search' }, h(A.Icon, { name: 'search' }),
            h('input', { className: 'ai-input', id: 'up-q', type: 'text', role: 'searchbox', value: q, placeholder: T('ابحث باسم المستخدم أو البريد أو الدور أو الصلاحية', 'Search by user, email, role or permission'), 'aria-label': T('بحث في صلاحيات المستخدمين', 'Search user permissions'), onChange: function (e) { setQ(e.target.value); } }),
            q ? h('button', { type: 'button', className: 'up-clear', 'aria-label': T('مسح البحث', 'Clear search'), onClick: function () { setQ(''); } }, h(A.Icon, { name: 'x' })) : null),
          h(A.Select, { className: 'up-sel', id: 'up-role', 'aria-label': T('الدور', 'Role'), value: roleF, active: roleF !== 'all', onChange: function (e) { setRoleF(e.target.value); },
            options: [{ value: 'all', label: T('كل الأدوار', 'All roles') }].concat(['ceo', 'education', 'quality', 'certificates', 'trainer'].map(function (r) { return { value: r, label: roleName(r) }; })) }),
          h(A.Select, { className: 'up-sel', id: 'up-group', 'aria-label': T('مجموعة الصلاحيات', 'Permission group'), value: grpF, active: grpF !== 'all', onChange: function (e) { setGrpF(e.target.value); },
            options: [{ value: 'all', label: T('كل الصلاحيات', 'All permissions') }].concat(PERM_GROUPS.map(function (g) { return { value: g.id, label: P(g) }; })) }),
          h('button', { type: 'button', className: 'chip', 'aria-pressed': customOnly, onClick: function () { setCustomOnly(!customOnly); } }, T('المخصّصة بس', 'Custom only'), ' ', h('span', { className: 'ai-mono' }, String(customCount)))),
        h('div', { className: 'up-count small muted', 'aria-live': 'polite' }, T('عرض ', 'Showing ') + rows.length + T(' من ', ' of ') + STAFF.length + T(' مستخدم', ' users')),
        rows.length ? h('div', { className: 'matrix up-matrix' }, h('table', null,
          h('thead', null,
            h('tr', null, h('th', { rowSpan: 2, scope: 'col', className: 'up-uh' }, T('المستخدم', 'User')), groups.map(function (g) { return h('th', { key: g.id, colSpan: g.perms.length, scope: 'colgroup', className: 'up-gh' }, P(g)); }), h('th', { rowSpan: 2, scope: 'col' }, '')),
            h('tr', null, groups.map(function (g) { return g.perms.map(function (x) { var hit = ql && T(x[1], x[2]).toLowerCase().indexOf(ql) !== -1; return h('th', { key: x[0], scope: 'col', className: 'up-ph' + (hit ? ' hit' : '') }, T(x[1], x[2])); }); }))),
          h('tbody', null, rows.map(function (u) {
            var custom = !same(draft[u.id], ROLE_PERMS[u.role]), locked = !editable || u.role === 'ceo';
            return h('tr', { key: u.id, className: u.active ? undefined : 'up-off' },
              h('th', { scope: 'row', className: 'up-user' },
                h('div', { className: 'up-who' }, h('span', { className: 'av' }, initial(u.name)),
                  h('div', null, h('b', null, hl(P(u.name))), h('small', { className: 'ai-mono' }, hl(u.email)),
                    h('div', { className: 'ai-row', style: { gap: 6 } }, h(A.RoleBadge, { role: u.role }), custom ? h('span', { className: 'ai-badge ai-badge-superseded' }, T('مخصّصة', 'Custom')) : null, u.active ? null : h('span', { className: 'ai-badge ai-badge-draft' }, T('موقوف', 'Suspended')))))),
              groups.map(function (g) { return g.perms.map(function (x) {
                var on = draft[u.id].indexOf(x[0]) !== -1, was = st.userPerms[u.id].indexOf(x[0]) !== -1, def = ROLE_PERMS[u.role].indexOf(x[0]) !== -1;
                return h('td', { key: x[0] }, h('button', { type: 'button', className: 'perm' + (on !== was ? ' changed' : '') + (on !== def ? ' off-role' : ''), 'aria-pressed': on, disabled: locked, title: P(u.name) + ' · ' + T(x[1], x[2]) + (on !== def ? T(' · مختلفة عن الدور', ' · differs from role') : ''), 'aria-label': P(u.name) + ' · ' + T(x[1], x[2]), onClick: function () { toggle(u.id, x[0]); } }, on ? h(A.Icon, { name: 'check' }) : '—'));
              }); }),
              h('td', null, custom && !locked ? h('button', { type: 'button', className: 'ai-link-btn', onClick: function () { reset(u); } }, T('رجوع لافتراضي الدور', 'Reset to role')) : null));
          })))) :
          h('div', { className: 'cmd-empty' }, T('مفيش مستخدمين مطابقين. جرّب اسم أو بريد أو صلاحية تانية.', 'No matching users. Try another name, email or permission.')),
        h('div', { className: 'up-legend small muted' },
          h('span', null, h('span', { className: 'perm', 'aria-hidden': 'true', 'aria-pressed': 'true' }, h(A.Icon, { name: 'check' })), T('مسموح', 'Allowed')),
          h('span', null, h('span', { className: 'perm off-role', 'aria-hidden': 'true' }, '—'), T('مختلفة عن افتراضي الدور', 'Differs from the role default')),
          h('span', null, h('span', { className: 'perm changed', 'aria-hidden': 'true' }, '—'), T('تغيير مش محفوظ', 'Unsaved change')))),
      changes ? h('div', { className: 'savebar' }, h('span', null, changes + T(' تغيير مش محفوظ', ' unsaved change(s)')),
        h('div', { className: 'ai-row' }, h(A.Button, { variant: 'ghost', style: { color: 'var(--on-navy)' }, onClick: function () { setDraft(JSON.parse(JSON.stringify(st.userPerms))); } }, T('تراجع', 'Discard')), h(A.Button, { onClick: save }, T('حفظ الصلاحيات', 'Save permissions')))) : null);
  }

  function Users() {
    var st = useStore();
    var t = useState('users'), tab = t[0], setTab = t[1];
    var dm = useState(JSON.parse(JSON.stringify(st.perms))), draft = dm[0], setDraft = dm[1];
    var kf = useState('all'), kind = kf[0], setKind = kf[1];
    var mq = useState(''), mquery = mq[0], setMquery = mq[1];
    var secs = A.SECTIONS;
    var changes = 0; Object.keys(draft).forEach(function (r) { secs.forEach(function (s) { if ((draft[r].indexOf(s.id) !== -1) !== (st.perms[r].indexOf(s.id) !== -1)) changes++; }); });
    function toggle(r, s) { var o = JSON.parse(JSON.stringify(draft)); var i = o[r].indexOf(s); if (i === -1) o[r].push(s); else o[r].splice(i, 1); setDraft(o); }
    function save() { store.perms = JSON.parse(JSON.stringify(draft)); log('edit', txt('تعديل مصفوفة الصلاحيات (' + changes + ' تغيير)', 'Permission matrix edited (' + changes + ' changes)')); emit(); toast(T('اتحفظت الصلاحيات', 'Permissions saved')); }
    var kinds = [['all', T('الكل', 'All')], ['approve', T('اعتماد', 'Approvals')], ['revoke', T('إلغاء', 'Revocations')], ['replace', T('استبدال', 'Replacements')], ['edit', T('تعديل', 'Edits')], ['export', T('تصدير', 'Exports')]];
    var editable = st.role === 'ceo';
    return h(React.Fragment, null,
      h(PageHead, { title: sectionName('users'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('users')]] }, h(A.Button, { icon: 'plus', onClick: function () { go('new-users'); } }, T('إضافة مستخدم', 'Add user'))),
      h('div', { className: 'tabs', role: 'tablist', 'aria-label': T('عرض', 'View') }, [['users', T('المستخدمون', 'Users')], ['matrix', T('صلاحيات الأدوار', 'Role permissions')], ['uperms', T('صلاحيات المستخدمين', 'User permissions')], ['audit', T('سجل التدقيق', 'Audit log')]].map(function (x) {
        return h('button', { key: x[0], type: 'button', role: 'tab', className: 'tab', 'aria-selected': tab === x[0], onClick: function () { setTab(x[0]); } }, x[1]);
      })),
      tab === 'users' ? h(A.DataTable, { key: st.lang, title: T('حسابات اللوحة', 'Panel accounts'), rows: STAFF.map(function (u) { return { id: u.id, n: P(u.name), e: u.email, ph: u.phone || '', r: u.role, rn: roleName(u.role), active: u.active, last: u.last }; }), onRowClick: function (r) { go('rec-users-' + r.id); },
        selectable: true, onExport: function (list) { exportRows(T('حسابات اللوحة', 'panel accounts'), list); },
        bulkActions: function (sel, clear) { return [h(A.Button, { key: 's', size: 'sm', variant: 'outline', onClick: function () { sel.forEach(function (r) { var u = STAFF.filter(function (x) { return x.id === r.id; })[0]; if (u && u.role !== 'ceo') u.active = false; }); log('edit', txt('إيقاف ' + sel.length + ' حساب', 'Suspended ' + sel.length + ' accounts')); emit(); clear(); toast(T('اتوقفت الحسابات المحددة', 'Selected accounts suspended')); } }, T('إيقاف', 'Suspend'))]; },
        rowActions: function (r) { var u = STAFF.filter(function (x) { return x.id === r.id; })[0]; return [
          { label: T('فتح الملف', 'Open profile'), icon: 'eye', onClick: function () { go('rec-users-' + r.id); } }, { label: T('تعديل البيانات', 'Edit details'), icon: 'pencil', onClick: function () { go('edit-users-' + r.id); } },
          { label: T('تعديل الصلاحيات', 'Edit permissions'), icon: 'user-cog', onClick: function () { setTab('uperms'); } },
          { label: T('إرسال رابط تعيين كلمة المرور', 'Send password reset link'), icon: 'link', onClick: function () { toast(T('اتبعت رابط التعيين لـ ', 'Reset link sent to ') + u.email); } },
          '-', u.role === 'ceo' ? { label: T('الحساب ده مينفعش يتوقف', 'This account cannot be suspended'), icon: 'ban', disabled: true } :
          { label: u.active ? T('إيقاف الحساب', 'Suspend account') : T('تفعيل الحساب', 'Reactivate account'), icon: u.active ? 'ban' : 'check', danger: u.active, onClick: function () { u.active = !u.active; log('edit', txt((u.active ? 'تفعيل ' : 'إيقاف ') + u.email, (u.active ? 'Reactivated ' : 'Suspended ') + u.email)); emit(); toast(u.active ? T('اتفعّل الحساب', 'Account reactivated') : T('اتوقف الحساب', 'Account suspended')); } }]; },
        renderDetail: function (r) { var perms = st.userPerms[r.id] || []; return h('div', { className: 'detail-grid' }, h(Detail, { items: [[T('الصلاحيات', 'Permissions'), perms.length + T(' من ', ' of ') + ALL_PERMS.length], [T('مخصّصة', 'Custom'), same(perms, ROLE_PERMS[r.r]) ? T('لا', 'No') : T('أيوه', 'Yes')]] }),
          h('div', { className: 'ai-row' }, perms.map(function (x) { return h('span', { key: x, className: 'ai-badge ai-badge-valid' }, permName(x)); }))); },
        columns: [{ key: 'n', label: T('الاسم', 'Name'), render: function (u) { return h('span', { className: 'pf-cell' }, h(Avatar, { name: u.n, photo: photoOfUser(u.id) }), h('span', null, u.n)); } }, { key: 'e', label: T('البريد', 'Email'), mono: true }, { key: 'ph', label: T('الموبايل', 'Mobile'), mono: true, render: function (u) { return h('span', { className: 'ai-mono', dir: 'ltr' }, fmtPhone(u.ph) || '—'); } }, { key: 'rn', label: T('الدور', 'Role'), filter: true, render: function (u) { return h(A.RoleBadge, { role: u.r }); } },
          { key: 'st', label: T('الحالة', 'Status'), filter: true, filterValue: function (u) { return u.active ? T('نشط', 'Active') : T('موقوف', 'Suspended'); }, render: function (u) { return h('span', { className: 'ai-badge ' + (u.active ? 'ai-badge-valid' : 'ai-badge-draft') }, u.active ? T('نشط', 'Active') : T('موقوف', 'Suspended')); } },
          { key: 'last', label: T('آخر دخول', 'Last sign-in'), mono: true, render: function (u) { var parts = String(u.last || '—').split(' '); return h('span', { className: 'dt-2' }, h('span', null, parts[0]), parts[1] ? h('small', null, parts[1]) : null); } }] }) : null,
      tab === 'matrix' ? h(React.Fragment, null, h(Card, { title: T('الأدوار والأقسام', 'Roles and sections'), extra: h('span', { className: 'small muted' }, editable ? T('اضغط على أي خانة لتغييرها', 'Click any cell to change it') : T('التعديل للمدير التنفيذي بس', 'Only the Chief Executive can edit')) },
        h('div', { className: 'up-tools' }, h('div', { className: 'ai-search up-search' }, h(A.Icon, { name: 'search' }), h('input', { className: 'ai-input', id: 'rm-q', type: 'search', value: mquery, placeholder: T('ابحث باسم الدور أو القسم', 'Search by role or section'), 'aria-label': T('بحث في صلاحيات الأدوار', 'Search role permissions'), onChange: function (e) { setMquery(e.target.value); } }))),
        h('div', { className: 'matrix' }, h('table', null,
          h('thead', null, h('tr', null, h('th', { scope: 'col' }, T('الدور', 'Role')), secs.map(function (s) { return h('th', { key: s.id, scope: 'col' }, sectionName(s.id)); }), h('th', { scope: 'col' }, T('الاعتماد', 'Approval')))),
          h('tbody', null, Object.keys(A.ROLES).filter(function (r) { var x = mquery.trim().toLowerCase(); return !x || (A.ROLES[r].ar + ' ' + A.ROLES[r].en).toLowerCase().indexOf(x) !== -1 || store.perms[r].some(function (s) { return sectionName(s).toLowerCase().indexOf(x) !== -1; }); }).map(function (r) {
            return h('tr', { key: r }, h('td', null, h(A.RoleBadge, { role: r })), secs.map(function (s) {
              var on = draft[r].indexOf(s.id) !== -1, was = st.perms[r].indexOf(s.id) !== -1, locked = !editable || r === 'ceo' || r === 'trainee' || r === 'facility';
              return h('td', { key: s.id }, h('button', { type: 'button', className: 'perm' + (on !== was ? ' changed' : ''), 'aria-pressed': on, disabled: locked, 'aria-label': roleName(r) + ' · ' + sectionName(s.id), onClick: function () { toggle(r, s.id); } }, on ? h(A.Icon, { name: 'check' }) : '—'));
            }), h('td', { className: 'small' }, CAN_APPROVE[r] ? T('نهائي', 'Final') : '—'));
          })))),
        h('p', { className: 'small muted', style: { margin: '12px 0 0' } }, T('المتدرب ومسؤول المنشأة بيدخلوا من البوابات (المرحلة د)، مش من اللوحة.', 'Trainees and facility officers sign in to the portals (phase D), not the panel.'))),
        changes ? h('div', { className: 'savebar' }, h('span', null, changes + T(' تغيير مش محفوظ', ' unsaved change(s)')), h('div', { className: 'ai-row' }, h(A.Button, { variant: 'ghost', style: { color: 'var(--on-navy)' }, onClick: function () { setDraft(JSON.parse(JSON.stringify(st.perms))); } }, T('تراجع', 'Discard')), h(A.Button, { onClick: save }, T('حفظ الصلاحيات', 'Save permissions')))) : null) : null,
      tab === 'uperms' ? h(UserPerms) : null,
      tab === 'audit' ? h(Card, { title: T('سجل التدقيق الإلكتروني', 'Electronic audit log'), extra: h('span', { className: 'small muted' }, T('كل العمليات، ومفيش حذف نهائي', 'Every operation; nothing is ever deleted')) },
        h('div', { className: 'ai-row', style: { marginBottom: 14 } }, kinds.map(function (k) { return h('button', { key: k[0], type: 'button', className: 'chip', 'aria-pressed': kind === k[0], onClick: function () { setKind(k[0]); } }, k[1]); })),
        h(A.RecordTimeline, { events: localize(st.audit.filter(function (e) { return kind === 'all' || e.kind === kind || (kind === 'approve' && e.kind === 'issue'); })) })) : null);
  }

  // ───────────────────────── scope v2: approvals, step-up, payments, badges, inbox ─────────────────────────
  function addDays(ymd, n) { var d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function addMonths(ymd, m) { var p = String(ymd).split('-'), y = +p[0], mo = +p[1] - 1 + m; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return y + '-' + pad(mo + 1, 2) + (p[2] ? '-' + p[2] : ''); }
  var MON_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function plateMonth(ym) { if (!ym || ym === '—') return '—'; var p = ym.split('-'); return MON_EN[+p[1] - 1] + ' ' + p[0]; }
  function isDelegate() { var dg = store.delegation; return !!(dg && dg.active && dg.to === store.role); }
  function canApprove() { return !!CAN_APPROVE[store.role] || isDelegate(); }
  function payer(x) { return x.pid ? P(person(x.pid).name) : P(x.name); }
  function money(n) { return Number(n || 0).toLocaleString('en-US') + T(' ج.م', ' EGP'); }
  function liveStatus(d) { return d.status === 'valid' && d.expires && d.expires < today() ? 'expired' : d.status; }
  function approvalsCount(st) {
    return st.docs.filter(function (d) { return d.status === 'pending' || d.pendingVersion; }).length + st.payments.filter(function (x) { return x.status === 'uploaded'; }).length + st.badges.filter(function (b) { return b.status === 'pending' && b.reqs.every(Boolean); }).length;
  }

  // Step-up: sensitive actions ask for a fresh 2FA code even inside an open session.
  function StepUp(p) {
    var c = useState(''), code = c[0], setCode = c[1];
    var e = useState(''), err = e[0], setErr = e[1];
    var ref = useRef(null);
    useEffect(function () { if (ref.current) ref.current.focus(); function k(ev) { if (ev.key === 'Escape') p.onCancel(); } document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); }; }, []);
    function ok(ev) { ev.preventDefault(); if (!/^\d{6}$/.test(code)) { setErr(T('اكتب الكود المكون من 6 أرقام', 'Enter the 6-digit code')); return; } p.onDone(); }
    return h('div', { className: 'su-back', onClick: function (ev) { if (ev.target === ev.currentTarget) p.onCancel(); } },
      h('form', { className: 'su-card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'su-t', onSubmit: ok },
        h('div', { className: 'su-ic' }, h(A.Icon, { name: 'shield-check' })),
        h('h3', { id: 'su-t' }, T('تأكيد بكود التحقق بخطوتين', 'Confirm with your 2FA code')),
        h('p', { className: 'muted' }, p.title, h('br'), T('العمليات الحساسة بتطلب كود جديد من تطبيق المصادقة حتى لو الجلسة مفتوحة.', 'Sensitive actions ask for a fresh authenticator code even in an open session.')),
        h('input', { ref: ref, className: 'ai-input ai-mono su-code', inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6, value: code, 'aria-label': T('كود التحقق', 'Verification code'), 'aria-invalid': err ? 'true' : undefined, onChange: function (ev) { setCode(ev.target.value.replace(/\D/g, '')); setErr(''); } }),
        err ? h('div', { className: 'ai-field-hint', style: { color: 'var(--status-revoked)' } }, err) : h('div', { className: 'ai-field-hint' }, T('في النموذج أي 6 أرقام بتنفع.', 'In the prototype any 6 digits work.')),
        h('div', { className: 'su-foot' }, h(A.Button, { variant: 'ghost', type: 'button', onClick: p.onCancel }, T('رجوع', 'Back')), h(A.Button, { type: 'submit', icon: 'check' }, T('تأكيد', 'Confirm')))));
  }
  function useStepUp() {
    var s = useState(null);
    return { el: s[0] ? h(StepUp, { title: s[0].title, onCancel: function () { s[1](null); }, onDone: function () { var cb = s[0].cb; s[1](null); cb(); } }) : null, ask: function (title, cb) { s[1]({ title: title, cb: cb }); } };
  }
  function ReasonDialog(p) {
    return h('div', { className: 'su-back', onClick: function (ev) { if (ev.target === ev.currentTarget) p.onCancel(); } },
      h('div', { className: 'su-wide' }, h(A.ConfirmDialog, { title: p.title, body: p.body, requireReason: true, tone: p.tone || 'danger', confirmLabel: p.confirmLabel, onCancel: p.onCancel, onConfirm: p.onConfirm, lang: store.lang })));
  }

  // ── approvals queue: everything waiting for the approver in one place ──
  function rejectDoc(d, reason) {
    if (d.pendingVersion) { d.history.unshift({ kind: 'revoke', action: txt('رفض تصحيح v' + d.pendingVersion.v, 'Correction v' + d.pendingVersion.v + ' rejected'), at: now(), actor: actor(), note: txt('السبب: ' + reason, 'Reason: ' + reason) }); delete d.pendingVersion; }
    else { d.status = 'draft'; d.history.unshift({ kind: 'revoke', action: txt('رجعت للمُعدّ (مرتجعة)', 'Returned to the preparer'), at: now(), actor: actor(), note: txt('السبب: ' + reason, 'Reason: ' + reason) }); }
    log('edit', txt('إرجاع ' + d.no, 'Returned ' + d.no), txt(reason, reason));
  }
  function confirmPay(x) { x.status = 'confirmed'; x.confirmedAt = now(); log('approve', txt('تأكيد تحويل ' + x.id + ' · ' + money(x.amount), 'Confirmed transfer ' + x.id + ' · ' + money(x.amount))); }
  function approveBadge(b) {
    var renew = b.status === 'pending' && b.issued !== '—';
    b.status = 'valid'; b.issued = today().slice(0, 7); b.expires = addMonths(b.issued, 12); if (renew) b.version = (b.version || 1) + 1;
    b.history = b.history || []; b.history.unshift({ kind: 'approve', action: renew ? txt('تجديد البادج v' + b.version, 'Badge renewed v' + b.version) : txt('اعتماد البادج وإتاحته للتحقق', 'Badge approved and published'), at: now(), actor: actor() });
    log('approve', txt('اعتماد ' + b.no, 'Approved ' + b.no));
  }
  function Approvals() {
    var st = useStore();
    var tb = useState('docs'), tab = tb[0], setTab = tb[1];
    var rj = useState(null), rejecting = rj[0], setRejecting = rj[1];
    var dg = useState(false), dlgOpen = dg[0], setDlgOpen = dg[1];
    var su = useStepUp();
    var can = canApprove();
    var docs = st.docs.filter(function (d) { return d.status === 'pending' || d.pendingVersion; });
    var pays = st.payments.filter(function (x) { return x.status === 'uploaded'; });
    var bdg = st.badges.filter(function (b) { return b.status === 'pending'; });
    function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
    var tabs = [['docs', T('المسودات والتصحيحات', 'Drafts & corrections'), docs.length, 'award'], ['pay', T('تحويلات InstaPay', 'InstaPay transfers'), pays.length, 'wallet'], ['badges', T('البادجات', 'Badges'), bdg.length, 'badge-check']];
    var docRows = docs.map(function (d) { var t = typeOf(d.type); return { id: d.id, no: d.no, name: holder(d), tpl: t.k + '-' + t.n + ' · ' + P(t), kind: d.pendingVersion ? T('تصحيح v' + d.pendingVersion.v, 'Correction v' + d.pendingVersion.v) : T('إصدار جديد', 'New issue'), since: (d.history[0] || {}).at || '—', warn: d.warn ? P(d.warn) : '' }; });
    function approveDocs(ids) {
      su.ask(T('اعتماد ' + ids.length + ' وثيقة', 'Approve ' + ids.length + ' document(s)'), function () { ids.forEach(function (id) { var d = byId(st.docs, id); if (d) approve(d, true); }); emit(); toast(T('اتعتمد ' + ids.length + ' وبقت متاحة للتحقق', ids.length + ' approved and verifiable')); });
    }
    var head = h(PageHead, { title: sectionName('approvals'), sub: T('كل اللي مستني قرارك في مكان واحد: الوثائق والتصحيحات وتحويلات الدفع والبادجات. الاعتماد بيطلب كود 2FA.', 'Everything waiting for your decision in one place: documents, corrections, payment transfers and badges. Approving asks for a 2FA code.'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('approvals')]] },
      CAN_APPROVE[st.role] ? h(A.Button, { variant: 'outline', icon: 'user-check', onClick: function () { setDlgOpen(!dlgOpen); } }, st.delegation.active ? T('التفويض مفعّل', 'Delegation on') : T('تفويض الاعتماد', 'Delegate approval')) : null);
    var deleg = CAN_APPROVE[st.role] && (dlgOpen || st.delegation.active) ? h(Delegation, { onDone: function () { setDlgOpen(false); } }) : null;
    var dNote = isDelegate() ? h(Notice, { tone: 'warn', icon: 'user-check' }, T('إنت بتعتمد بالتفويض من د. فرحات لحد ', 'You are approving under Dr. Farhat\'s delegation until '), h('bdi', { className: 'ai-mono' }, st.delegation.until), T('. التوقيع المطبوع بيفضل توقيعه، واسمك بيتسجل داخلياً.', '. His signature stays printed; your name is recorded internally.')) : null;
    if (!can) return h(React.Fragment, null, head, h(Card, { enter: true, title: T('الاعتماد للمدير التنفيذي', 'Approval belongs to the Chief Executive') }, h('p', { className: 'muted', style: { margin: 0 } }, T('الصفحة دي بتظهر لد. فرحات أو للمفوض منه وقت التفويض.', 'This page is for Dr. Farhat, or his delegate during a delegation.'))));
    var body;
    if (tab === 'docs') body = h(A.DataTable, { key: 'd' + st.lang + docs.length, title: T('وثائق مستنية الاعتماد', 'Documents awaiting approval'), pageSize: 8, selectable: true, onRowClick: function (r) { go('doc-' + r.id); },
      columns: [{ key: 'no', label: T('الرقم', 'Number'), mono: true }, { key: 'name', label: T('صاحب الوثيقة', 'Holder') }, { key: 'tpl', label: T('القالب', 'Template'), filter: true }, { key: 'kind', label: T('النوع', 'Kind'), filter: true },
        { key: 'warn', label: T('تنبيه', 'Warning'), render: function (r) { return r.warn ? h('span', { className: 'ai-badge ai-badge-suspended' }, r.warn) : h('span', { className: 'muted small' }, '—'); } }, { key: 'since', label: T('من', 'Since'), mono: true }],
      rows: docRows,
      renderDetail: function (r) { var d = byId(st.docs, r.id); return h('div', { className: 'ap-detail' }, h('div', { className: 'ap-cert' }, h(CertFor, { doc: d.pendingVersion ? Object.assign({}, d, { holderObj: d.pendingVersion.holderObj || d.holderObj, version: d.pendingVersion.v, status: 'draft' }) : Object.assign({}, d, { status: 'draft' }) })),
        h('div', { className: 'stack' }, d.pendingVersion ? h(Notice, { icon: 'refresh-cw' }, T('تصحيح بنفس الرقم. السبب: ', 'Same-number correction. Reason: '), P(d.pendingVersion.reason), T(' · المرفق: ', ' · Attachment: '), h('span', { className: 'ai-mono' }, d.pendingVersion.file)) : null,
          d.warn ? h(Notice, { tone: 'warn', icon: 'triangle-alert' }, P(d.warn), T('. مستبعدة من الاعتماد الجماعي، راجعها لوحدها.', '. Excluded from bulk approval; review it on its own.')) : null,
          h('div', { className: 'ai-row' }, h(A.Button, { size: 'sm', icon: 'check', onClick: function () { approveDocs([d.id]); } }, T('اعتماد', 'Approve')), h(A.Button, { size: 'sm', variant: 'outline', icon: 'ban', onClick: function () { setRejecting({ kind: 'doc', id: d.id }); } }, T('إرجاع للمُعدّ', 'Return to preparer')), linkBtn(T('فتح', 'Open'), 'doc-' + d.id, 'ghost', 'eye')))); },
      bulkActions: function (sel, clear) { var ok = sel.filter(function (r) { return !r.warn; }); return [ok.length ? h(A.Button, { key: 'a', size: 'sm', icon: 'check', onClick: function () { approveDocs(ok.map(function (r) { return r.id; })); clear(); } }, T('اعتماد ', 'Approve ') + ok.length + (ok.length < sel.length ? T(' (تم استبعاد ' + (sel.length - ok.length) + ' بتنبيه)', ' (' + (sel.length - ok.length) + ' with warnings left out)') : '')) : h('span', { key: 'n', className: 'small' }, T('المحدد كله فيه تنبيهات', 'All selected rows have warnings'))]; },
      rowActions: function (r) { return [{ label: T('اعتماد', 'Approve'), icon: 'check', onClick: function () { approveDocs([r.id]); } }, { label: T('إرجاع للمُعدّ', 'Return to preparer'), icon: 'ban', danger: true, onClick: function () { setRejecting({ kind: 'doc', id: r.id }); } }, { label: T('فتح الوثيقة', 'Open document'), icon: 'eye', onClick: function () { go('doc-' + r.id); } }]; } });
    else if (tab === 'pay') body = h(A.DataTable, { key: 'p' + st.lang + pays.length, title: T('إيصالات مرفوعة', 'Uploaded receipts'), pageSize: 8, selectable: true,
      columns: [{ key: 'id', label: T('الطلب', 'Request'), mono: true }, { key: 'name', label: T('المتدرب', 'Trainee') }, { key: 'prog', label: T('البرنامج والدفعة', 'Programme & cohort') }, { key: 'amount', label: T('المحوّل', 'Transferred'), mono: true }, { key: 'diff', label: T('مقارنة بالسعر', 'Against price'), render: function (r) { return r.diff ? h('span', { className: 'ai-badge ai-badge-suspended' }, r.diff) : h('span', { className: 'ai-badge ai-badge-valid' }, T('مطابق', 'Matches')); } }, { key: 'at', label: T('اترفع', 'Uploaded'), mono: true }],
      rows: pays.map(function (x) { return { id: x.id, name: payer(x), prog: P(program(x.program)) + ' · ' + x.cohort, amount: money(x.amount), diff: x.amount !== x.fee ? T('خصم ', 'Discount ') + money(x.fee - x.amount) : '', at: x.at }; }),
      renderDetail: function (r) { var x = byId(st.payments, r.id); return h('div', { className: 'ap-detail' }, h('div', { className: 'receipt', 'aria-label': T('صورة إيصال التحويل', 'Transfer receipt image') }, h('div', { className: 'rc-h' }, h(A.Icon, { name: 'receipt' }), 'InstaPay'), h('b', { className: 'ai-mono' }, money(x.amount)), h('span', null, T('إلى: AIAETAR', 'To: AIAETAR')), h('span', { className: 'ai-mono' }, x.ref), h('small', null, x.at)),
        h('div', { className: 'stack' }, h(Detail, { items: [[T('رقم العملية', 'Transaction ref.'), x.ref, 1], [T('سعر البرنامج', 'Programme price'), money(x.fee)], x.discount ? [T('الخصم وسببه', 'Discount and reason'), money(x.discount) + ' · ' + P(x.dreason)] : null, [T('الإيصال', 'Receipt'), x.file || 'receipt.jpg', 1]].filter(Boolean) }),
          h('div', { className: 'ai-row' }, h(A.Button, { size: 'sm', icon: 'check', onClick: function () { su.ask(T('تأكيد تحويل ', 'Confirm transfer ') + x.id, function () { confirmPay(x); emit(); toast(T('اتأكد الدفع واتبعت للمتدرب إيميل', 'Payment confirmed; the trainee was emailed')); }); } }, T('تأكيد الدفع', 'Confirm payment')), h(A.Button, { size: 'sm', variant: 'outline', icon: 'ban', onClick: function () { setRejecting({ kind: 'pay', id: x.id }); } }, T('رفض بسبب', 'Reject with reason'))))); },
      bulkActions: function (sel, clear) { return [h(A.Button, { key: 'c', size: 'sm', icon: 'check', onClick: function () { var tot = sel.reduce(function (a, r) { return a + byId(st.payments, r.id).amount; }, 0); su.ask(T('تأكيد ' + sel.length + ' تحويلات بإجمالي ', 'Confirm ' + sel.length + ' transfers totalling ') + money(tot), function () { sel.forEach(function (r) { confirmPay(byId(st.payments, r.id)); }); emit(); clear(); toast(T('اتأكدت التحويلات', 'Transfers confirmed')); }); } }, T('تأكيد ', 'Confirm ') + sel.length)]; } });
    else body = h('div', { className: 'badge-grid' }, bdg.length ? bdg.map(function (b) { var f = BADGE_FIELDS[b.field], done = b.reqs.filter(Boolean).length;
      return h('div', { key: b.id, className: 'ai-card bcard' }, h(BadgeArt, { field: b.field, size: 92 }), h('div', null, h('b', null, P(facility(b.fac).name)), h('div', { className: 'small muted' }, f.std + ' · ', h('span', { className: 'ai-mono' }, b.no)), h('div', { className: 'small' }, T('الشروط: ', 'Requirements: '), h('b', { className: 'ai-mono' }, done + '/8')),
        h('div', { className: 'ai-row', style: { marginTop: 8 } }, h(A.Button, { size: 'sm', icon: 'check', disabled: done < 8, onClick: function () { su.ask(T('اعتماد البادج ', 'Approve badge ') + b.no, function () { approveBadge(b); emit(); toast(T('اتعتمد البادج', 'Badge approved')); }); } }, T('اعتماد', 'Approve')), linkBtn(T('فتح', 'Open'), 'badge-' + b.id, 'ghost', 'eye')),
        done < 8 ? h('div', { className: 'small muted', style: { marginTop: 6 } }, T('مايتعتمدش قبل ما الشروط الثمانية تكمل.', 'Cannot be approved before all eight requirements are met.')) : null)); }) : h(Card, null, h('div', { className: 'empty' }, h(A.Icon, { name: 'circle-check' }), h('span', null, T('مفيش بادجات مستنية.', 'No badges waiting.')))));
    return h(React.Fragment, null, head, dNote, deleg,
      h('div', { className: 'tabs enter', role: 'tablist' }, tabs.map(function (x) { return h('button', { key: x[0], type: 'button', role: 'tab', className: 'tab', 'aria-selected': tab === x[0], onClick: function () { setTab(x[0]); } }, h(A.Icon, { name: x[3] }), x[1], h('span', { className: 'n' }, String(x[2]))); })),
      h('div', { className: 'enter' }, body),
      rejecting ? h(ReasonDialog, { title: rejecting.kind === 'pay' ? T('رفض التحويل', 'Reject transfer') : T('إرجاع للمُعدّ', 'Return to preparer'), body: rejecting.kind === 'pay' ? T('المتدرب هيوصله إيميل بالسبب ولينك رفع جديد.', 'The trainee gets an email with the reason and a new upload link.') : T('المسودة هترجع لمسؤول الشهادات بالسبب.', 'The draft returns to the certificates officer with the reason.'), confirmLabel: rejecting.kind === 'pay' ? T('رفض', 'Reject') : T('إرجاع', 'Return'),
        onCancel: function () { setRejecting(null); },
        onConfirm: function (reason) { if (rejecting.kind === 'pay') { var x = byId(st.payments, rejecting.id); x.status = 'rejected'; x.rejectReason = reason; log('revoke', txt('رفض تحويل ' + x.id, 'Rejected transfer ' + x.id), txt(reason, reason)); } else { rejectDoc(byId(st.docs, rejecting.id), reason); } setRejecting(null); emit(); toast(T('اتسجل القرار والسبب', 'Decision and reason recorded')); } }) : null,
      su.el);
  }
  function Delegation(p) {
    var st = useStore(), dgx = st.delegation;
    var w = useState(dgx.to), to = w[0], setTo = w[1];
    var f = useState(dgx.from), from = f[0], setFrom = f[1];
    var u = useState(dgx.until), until = u[0], setUntil = u[1];
    var su = useStepUp();
    var opts = ['education', 'quality', 'certificates'].map(function (r) { return { value: r, label: P(USER_OF[r]) + ' · ' + roleName(r) }; });
    return h(Card, { enter: true, title: T('تفويض الاعتماد المؤقت', 'Temporary approval delegation'), extra: dgx.active ? h('span', { className: 'ai-badge ai-badge-valid' }, T('مفعّل', 'Active')) : null },
      h('p', { className: 'muted', style: { marginTop: 0 } }, T('المفوّض بيقدر يعتمد الوثائق والتصحيحات بس، ولازم يكون مفعّل 2FA. التفويض بينتهي لوحده، والتوقيع المطبوع بيفضل توقيعك.', 'The delegate can approve documents and corrections only and must have 2FA on. It ends by itself, and your printed signature stays.')),
      h('div', { className: 'form-grid' },
        h('div', { className: 'ai-field' }, h('label', { className: 'ai-field-label', htmlFor: 'dg-to' }, T('المفوّض', 'Delegate')), h(A.Select, { id: 'dg-to', value: to, options: opts, onChange: function (e) { setTo(e.target.value); } })),
        h('div', { className: 'ai-field' }, h('label', { className: 'ai-field-label', htmlFor: 'dg-from' }, T('من', 'From')), h(A.DatePicker, { id: 'dg-from', value: from, today: today(), onChange: function (e) { setFrom(e.target.value); } })),
        h('div', { className: 'ai-field' }, h('label', { className: 'ai-field-label', htmlFor: 'dg-until' }, T('لحد', 'Until')), h(A.DatePicker, { id: 'dg-until', value: until, today: today(), onChange: function (e) { setUntil(e.target.value); } }))),
      h('div', { className: 'panel-actions' },
        dgx.active ? h(A.Button, { variant: 'outline', icon: 'ban', onClick: function () { dgx.active = false; log('edit', txt('إنهاء تفويض الاعتماد', 'Ended approval delegation')); emit(); p.onDone(); toast(T('انتهى التفويض', 'Delegation ended')); } }, T('إنهاء التفويض', 'End delegation')) : h(A.Button, { variant: 'ghost', onClick: p.onDone }, T('إلغاء', 'Cancel')),
        h(A.Button, { icon: 'check', onClick: function () { su.ask(T('تفويض الاعتماد لـ ', 'Delegate approval to ') + P(USER_OF[to]), function () { Object.assign(dgx, { to: to, from: from, until: until, active: true }); log('edit', txt('تفويض الاعتماد لـ ' + USER_OF[to].ar + ' من ' + from + ' لحد ' + until, 'Delegated approval to ' + USER_OF[to].en + ' from ' + from + ' until ' + until)); notify(txt('اتفوّضت لاعتماد الوثائق', 'You were delegated to approve documents'), txt('لحد ' + until, 'until ' + until), 's-approvals'); emit(); p.onDone(); toast(T('اتفعّل التفويض', 'Delegation on')); }); } }, dgx.active ? T('تحديث التفويض', 'Update delegation') : T('تفعيل التفويض', 'Start delegation'))), su.el);
  }

  // ── public: upload the InstaPay receipt (private link, no login) ──
  function PayPublic(p) {
    var st = useStore();
    var x = st.payments.filter(function (y) { return y.id === p.id; })[0] || st.payments.filter(function (y) { return y.status === 'awaiting'; })[0];
    var r = useState(''), ref = r[0], setRef = r[1];
    var f = useState(null), file = f[0], setFile = f[1];
    var e = useState({}), errs = e[0], setErrs = e[1];
    var inp = useRef(null);
    var done = x && x.status !== 'awaiting' && x.status !== 'rejected';
    function submit(ev) { ev.preventDefault(); var o = {}; if (!file) o.file = T('ارفع صورة التحويل', 'Upload the transfer screenshot'); if (!ref.trim()) o.ref = T('اكتب رقم العملية', 'Enter the transaction number'); setErrs(o); if (Object.keys(o).length) return;
      x.status = 'uploaded'; x.ref = ref.trim(); x.file = file; x.at = now(); notify(txt('إيصال تحويل جديد', 'New transfer receipt'), txt(x.id + ' · ' + payer(x), x.id + ' · ' + payer(x)), 's-approvals'); emit(); }
    return h('div', { className: 'site-scope' }, h(PubBar), h('div', { className: 'public' },
      h('div', { className: 'pub-head enter' }, h('img', { src: SEAL, alt: '' }), h('div', null, h('span', { className: 'pub-inst' }, 'AIAETAR · ' + P(INST)), h('h1', null, T('رفع إيصال التحويل', 'Upload your transfer receipt')), h('p', null, T('لينك خاص بتسجيلك، بيفضل شغال 14 يوم أو لحد ما الدفع يتأكد.', 'A private link for your enrolment. It works for 14 days or until payment is confirmed.')))),
      !x ? h(Card, null, h('p', { style: { margin: 0 } }, T('اللينك ده مش صالح.', 'This link is not valid.'))) :
      h('div', { className: 'grid-2' },
        h(Card, { title: T('بيانات التسجيل', 'Enrolment details') }, h('dl', { className: 'kv' },
          h('dt', null, T('الاسم', 'Name')), h('dd', null, payer(x)), h('dt', null, T('البرنامج', 'Programme')), h('dd', null, P(program(x.program))), h('dt', null, T('الدفعة', 'Cohort')), h('dd', { className: 'ai-mono' }, x.cohort),
          h('dt', null, T('المبلغ المطلوب', 'Amount due')), h('dd', null, h('b', { className: 'ai-mono' }, money(x.amount))),
          h('dt', null, T('حوّل على InstaPay', 'Transfer via InstaPay')), h('dd', { className: 'ai-mono' }, 'aiaetar@instapay'), h('dt', null, T('اسم الحساب', 'Account name')), h('dd', null, 'AIAETAR'))),
        done ? h(Card, { title: T('اتبعت الإيصال', 'Receipt sent') }, h('div', { className: 'success' }, h('div', { className: 'big' }, h(A.Icon, { name: x.status === 'confirmed' ? 'circle-check' : 'history' })),
          h('p', { style: { margin: 0 } }, x.status === 'confirmed' ? T('الدفع اتأكد. هيوصلك إيميل بالتفاصيل.', 'Payment confirmed. An email with the details is on its way.') : T('الإيصال وصل وهيتراجع. هيوصلك إيميل أول ما الدفع يتأكد.', 'Receipt received and under review. You will get an email once payment is confirmed.')))) :
        h('form', { className: 'ai-card', onSubmit: submit, noValidate: true, style: { display: 'grid', gap: 14 } },
          h('h2', { className: 'card-h' }, T('الإيصال', 'The receipt')),
          x.status === 'rejected' ? h(Notice, { tone: 'bad', icon: 'triangle-alert' }, T('الإيصال السابق اترفض: ', 'The previous receipt was rejected: ') + (x.rejectReason || '')) : null,
          h('div', { className: 'drop' + (errs.file ? ' err' : ''), onClick: function () { inp.current && inp.current.click(); } }, h('div', { className: 'ic' }, h(A.Icon, { name: file ? 'circle-check' : 'upload' })), h('b', null, file || T('صورة التحويل أو PDF', 'Transfer screenshot or PDF')), h('span', { className: 'small muted' }, 'JPG · PNG · PDF · 5MB'),
            h('input', { ref: inp, type: 'file', hidden: true, accept: '.jpg,.jpeg,.png,.pdf', onChange: function (ev) { var fl = ev.target.files[0]; setFile(fl ? fl.name : 'receipt.jpg'); setErrs({}); } }),
            h(A.Button, { size: 'sm', variant: 'outline', type: 'button', onClick: function (ev) { ev.stopPropagation(); setFile('instapay-receipt.jpg'); setErrs({}); } }, T('استخدم صورة تجريبية', 'Use a sample image'))),
          errs.file ? h('div', { className: 'ai-field-hint', style: { color: 'var(--status-revoked)' } }, errs.file) : null,
          h(FormField, { sid: 'pay', f: { k: 'ref', l: T('رقم العملية', 'Transaction number'), req: 1, mono: 1 }, value: ref, err: errs.ref, onChange: setRef }),
          h(A.Button, { type: 'submit', size: 'lg', icon: 'send' }, T('إرسال الإيصال', 'Send receipt'))))));
  }
  function PubBar() {
    return h('div', { className: 'pub-bar' }, h('a', { className: 'pub-brand', href: '#site' }, h('img', { src: SEAL, alt: '' }), h('b', null, 'AIAETAR')), h('div', { className: 'ai-row' }, h(LangBtn, { onDark: true }), h(ThemeBtn, { onDark: true }), linkBtn(T('دخول الموظفين', 'Staff sign-in'), 'login', 'outline', 'log-in')));
  }

  // ── qualification badges ──
  var BADGE_FIELDS = {
    IMS: { ar: 'الإدارة المتكاملة', en: 'Integrated management', std: 'IMS', ref: 'ISO 9001 · 14001 · 45001 · 22000', color: '#072448' },
    QMS: { ar: 'إدارة الجودة', en: 'Quality management', std: 'ISO 9001', ref: 'ISO 9001:2015', color: '#0A4096' },
    EMS: { ar: 'الإدارة البيئية', en: 'Environmental management', std: 'ISO 14001', ref: 'ISO 14001:2015', color: '#086038' },
    OHS: { ar: 'الصحة والسلامة المهنية', en: 'Occupational health & safety', std: 'ISO 45001', ref: 'ISO 45001:2018', color: '#BA4E0C' },
    FSMS: { ar: 'سلامة الغذاء', en: 'Food safety', std: 'ISO 22000', ref: 'ISO 22000:2018', color: '#8E1A2E' },
    DONE: { ar: 'إتمام التأهيل', en: 'Qualification completed', std: 'COMPLETED', ref: 'AIAETAR', color: '#072448' }
  };
  var BADGE_REQS = [
    ['استكمال برنامج التأهيل للمجال وتسجيله في سجل المراجعة والاعتماد', 'Qualification programme completed and recorded in the review register'],
    ['اعتماد دليل SOPs المتكامل من الإدارة العليا للمنشأة', 'Integrated SOPs Manual approved by top management'],
    ['التحقق الميداني من الإجراءات والسجلات (Appendix F)', 'Field validation of procedures and records (Appendix F)'],
    ['موافقة مكتوبة من AIAETAR والمدير العام للمنشأة', 'Written approval from AIAETAR and the facility GM'],
    ['استخدام بادج المجال اللي اكتمل تأهيله بس', 'Only the badge for the completed field is used'],
    ['النطاق مقصور على المنشأة المذكورة بالاسم', 'Scope limited to the facility named'],
    ['عدم دمجه مع شعار ISO أو جهات منح الشهادات', 'Never combined with the ISO logo or certification-body marks'],
    ['الالتزام بالمقاسات والألوان والقواعد', 'Sizes, colours and rules followed']];
  function BadgeArt(p) {
    var f = BADGE_FIELDS[p.field] || BADGE_FIELDS.IMS, sz = p.size || 120, gold = '#CDA637', lg = '#EED669';
    var leaves = []; for (var i = 0; i < 9; i++) { [130 + i * 13, 50 - i * 13].forEach(function (deg, side) { var a = deg * Math.PI / 180, x = 100 + 88 * Math.cos(a), y = 104 + 88 * Math.sin(a); leaves.push(h('ellipse', { key: side + '-' + i, cx: x.toFixed(1), cy: y.toFixed(1), rx: 9, ry: 4, fill: gold, transform: 'rotate(' + (deg + 90) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' })); }); }
    var big = f.std.length > 6 ? 21 : 30;
    return h('svg', { className: 'badge-art', viewBox: '0 0 200 232', width: sz, height: sz * 1.16, role: 'img', 'aria-label': T('بادج تأهيل ', 'Qualification badge ') + f.std },
      h('g', null, leaves),
      h('path', { d: 'M78 22 L86 6 L94 18 L100 2 L106 18 L114 6 L122 22 Z', fill: gold }), h('rect', { x: 78, y: 21, width: 44, height: 6, rx: 2, fill: lg }),
      h('circle', { cx: 100, cy: 104, r: 76, fill: gold }), h('circle', { cx: 100, cy: 104, r: 70, fill: f.color }), h('circle', { cx: 100, cy: 104, r: 62, fill: 'none', stroke: lg, strokeWidth: 1.4, strokeDasharray: '2 3' }),
      h('text', { x: 100, y: 76, textAnchor: 'middle', fill: lg, fontSize: 11, fontWeight: 700, letterSpacing: 2, fontFamily: 'Cairo, sans-serif' }, 'AIAETAR'),
      h('text', { x: 100, y: 112, textAnchor: 'middle', fill: '#fff', fontSize: big, fontWeight: 800, fontFamily: 'Cairo, sans-serif' }, f.std),
      h('text', { x: 100, y: 132, textAnchor: 'middle', fill: lg, fontSize: 9, fontWeight: 600, letterSpacing: 1.5, fontFamily: 'Cairo, sans-serif' }, p.field === 'DONE' ? 'QUALIFICATION' : 'QUALIFIED'),
      h('path', { d: 'M18 170 L182 170 L172 184 L182 198 L18 198 L28 184 Z', fill: gold }), h('path', { d: 'M30 172 L170 172 L170 196 L30 196 Z', fill: lg }),
      h('text', { x: 100, y: 188, textAnchor: 'middle', fill: '#0c1a33', fontSize: 8.4, fontWeight: 800, letterSpacing: .4, fontFamily: 'Cairo, sans-serif', textLength: 132, lengthAdjust: 'spacingAndGlyphs' }, 'QUALIFIED THROUGH AIAETAR'));
  }
  function Plate(p) { var w = p.width ? Math.max(p.width * 0.62, 84) : undefined; return h('div', { className: 'plate', style: { width: w, fontSize: w ? Math.max(8, Math.min(11, w / 10)) : undefined } }, h('span', null, 'ISSUED ' + plateMonth(p.b.issued)), h('span', null, 'VALID TO ' + plateMonth(p.b.expires))); }
  function Lockup(p) { return h('div', { className: 'lockup' }, h('img', { src: SEAL, alt: '' }), h('div', { className: 'lk-b' }, h(BadgeArt, { field: p.b.field, size: 84 }), h(Plate, { b: p.b, width: 84 }))); }
  function badgeStatus(b) { return b.status === 'valid' && b.expires !== '—' && b.expires < today().slice(0, 7) ? 'expired' : b.status; }
  function Badges() {
    var st = useStore();
    var f = useState('all'), filter = f[0], setFilter = f[1];
    var list = st.badges.filter(function (b) { return filter === 'all' || badgeStatus(b) === filter || (filter === 'renew' && b.status === 'valid' && b.expires <= addMonths(today().slice(0, 7), 2)); });
    var labels = { all: T('الكل', 'All'), valid: T('سارية', 'Valid'), renew: T('تجديد قريب', 'Renewal due'), pending: T('بانتظار الاعتماد', 'Pending'), suspended: T('معلّقة', 'Suspended') };
    return h(React.Fragment, null,
      h(PageHead, { title: sectionName('badges'), sub: T('بادجات التأهيل للمنشآت، صلاحيتها 12 شهر من شهر الإصدار، ولكل بادج صفحة تحقق.', 'Qualification badges for facilities, valid 12 months from the issue month, each with a verification page.'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('badges')]] },
        CAN_ISSUE[st.role] ? h(A.Button, { icon: 'plus', onClick: function () { go('badge-new'); } }, T('منح بادج', 'Grant a badge')) : null),
      h(Notice, { icon: 'shield-check' }, T('الصيغة المعتمدة: «Qualification programme completed – aligned with ISO 9001:2015». البادج علامة تأهيل ومواءمة، ومش شهادة ISO صادرة عن جهة منح معتمدة.', 'Approved wording: “Qualification programme completed – aligned with ISO 9001:2015”. A badge is a qualification and alignment mark, not an ISO certificate from an accredited body.')),
      h('div', { className: 'tabs enter', role: 'group' }, Object.keys(labels).map(function (k) { return h('button', { key: k, type: 'button', className: 'tab', 'aria-pressed': filter === k, onClick: function () { setFilter(k); } }, labels[k]); })),
      h('div', { className: 'badge-grid enter' }, list.map(function (b) { var fl = BADGE_FIELDS[b.field], s = badgeStatus(b), due = b.status === 'valid' && b.expires <= addMonths(today().slice(0, 7), 2);
        return h('button', { key: b.id, type: 'button', className: 'ai-card bcard as-btn', onClick: function () { go('badge-' + b.id); } }, h(BadgeArt, { field: b.field, size: 96 }),
          h('div', null, h('b', null, P(facility(b.fac).name)), h('div', { className: 'small muted' }, P(fl)), h('div', { className: 'ai-mono small', dir: 'ltr', style: { textAlign: 'end' } }, b.no),
            h('div', { className: 'ai-row', style: { marginTop: 8, gap: 6 } }, h(A.StatusBadge, { status: s }), due ? h('span', { className: 'ai-badge ai-badge-suspended' }, T('تجديد قريب', 'Renewal due')) : null),
            b.issued !== '—' ? h('div', { className: 'small muted', style: { marginTop: 6 } }, h('bdi', { className: 'ai-mono' }, plateMonth(b.issued) + ' → ' + plateMonth(b.expires))) : null)); })));
  }
  function BadgeDetail(p) {
    var st = useStore();
    var b = st.badges.filter(function (x) { return x.id === p.id; })[0];
    var dl = useState(null), dlg = dl[0], setDlg = dl[1];
    var su = useStepUp();
    if (!b) return h(Card, { title: T('البادج مش موجود', 'Badge not found') }, linkBtn(sectionName('badges'), 's-badges', 'navy'));
    var f = BADGE_FIELDS[b.field], fac = facility(b.fac), s = badgeStatus(b), done = b.reqs.filter(Boolean).length;
    var canEdit = CAN_ISSUE[st.role] && b.status === 'pending', canAct = CAN_REVOKE[st.role];
    var wording = b.field === 'DONE' ? 'Qualification programme completed – AIAETAR' : 'Qualification programme completed – aligned with ' + f.ref;
    function hist(kind, ar, enx, note) { b.history = b.history || []; b.history.unshift({ kind: kind, action: txt(ar, enx), at: now(), actor: actor(), note: note ? txt(note, note) : undefined }); }
    return h(React.Fragment, null,
      h(PageHead, { title: f.std + ' · ' + P(fac.name), sub: h('span', { className: 'ai-mono' }, b.no), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('badges'), 's-badges'], [b.no]] },
        b.status === 'pending' && canApprove() ? h(A.Button, { icon: 'check', disabled: done < 8, onClick: function () { su.ask(T('اعتماد ', 'Approve ') + b.no, function () { approveBadge(b); emit(); toast(T('اتعتمد البادج', 'Badge approved')); }); } }, T('اعتماد', 'Approve')) : null,
        b.status === 'valid' && canAct ? h(A.Button, { variant: 'outline', icon: 'refresh-cw', onClick: function () { b.status = 'pending'; hist('edit', 'طلب تجديد بعد المراجعة السنوية والمراجعة الداخلية', 'Renewal requested after the annual and internal audits'); notify(txt('تجديد بادج مستني اعتمادك', 'A badge renewal awaits approval'), txt(b.no, b.no), 's-approvals'); emit(); toast(T('اتبعت التجديد للاعتماد', 'Renewal sent for approval')); } }, T('تجديد (v' + ((b.version || 1) + 1) + ')', 'Renew (v' + ((b.version || 1) + 1) + ')')) : null,
        b.status === 'valid' && canAct ? h(A.Button, { variant: 'outline', icon: 'circle-pause', onClick: function () { setDlg('suspend'); } }, T('تعليق', 'Suspend')) : null,
        b.status === 'suspended' && canAct ? h(A.Button, { variant: 'outline', icon: 'refresh-cw', onClick: function () { su.ask(T('إعادة تفعيل ', 'Reinstate ') + b.no, function () { b.status = 'valid'; delete b.removeBy; hist('approve', 'إعادة التفعيل بقرار موثق', 'Reinstated by documented decision'); emit(); toast(T('رجع ساري', 'Reinstated')); }); } }, T('إعادة التفعيل', 'Reinstate')) : null,
        (b.status === 'valid' || b.status === 'suspended') && canAct ? h(A.Button, { variant: 'danger', icon: 'ban', onClick: function () { setDlg('withdraw'); } }, T('سحب البادج', 'Withdraw')) : null),
      b.status === 'suspended' ? h(Notice, { tone: 'warn', icon: 'circle-pause' }, T('البادج معلّق. المنشأة لازم تشيله من كل قنواتها قبل ', 'Suspended. The facility must remove it from all channels by '), h('bdi', { className: 'ai-mono' }, b.removeBy || '—'), T(' وتوثّق الإزالة.', ' and document the removal.')) : null,
      h('div', { className: 'grid-2' },
        h('div', { className: 'stack' },
          h(Card, { title: T('ملفات البادج', 'Badge files'), extra: h(A.StatusBadge, { status: s }) },
            h('div', { className: 'badge-stage' }, h('div', { className: 'bs-one' }, h(BadgeArt, { field: b.field, size: 170 }), b.issued !== '—' ? h(Plate, { b: b, width: 170 }) : h('div', { className: 'plate muted-plate' }, T('اللوحة بتطلع بعد الاعتماد', 'Plate appears after approval'))),
              b.issued !== '—' ? h('div', null, h('div', { className: 'small muted', style: { marginBottom: 8 } }, T('اللوك أب: الختم + البادج + لوحة الصلاحية', 'Lockup: seal + badge + validity plate')), h(Lockup, { b: b })) : null),
            h('div', { className: 'ai-row', style: { marginTop: 14 } }, [['badge.png', T('البادج PNG', 'Badge PNG')], ['plate.png', T('لوحة الصلاحية', 'Validity plate')], ['lockup.pdf', T('اللوك أب PDF', 'Lockup PDF')]].map(function (x) { return h(A.Button, { key: x[0], size: 'sm', variant: 'outline', icon: 'download', disabled: b.issued === '—', onClick: function () { toast(T('في النسخة الفعلية الملف بيتحمل من الملفات الأصلية', 'In the real system the file downloads from the original artwork')); } }, x[1]); })),
            h('p', { className: 'small muted', style: { margin: '10px 0 0' } }, T('من الملفات الأصلية بدون تعديل في اللون أو النسبة. المساحة الفاضية حوالين البادج ⅒ ارتفاعه.', 'From the original artwork with no change to colour or proportion. Clear space ⅒ of the badge height.'))),
          h(Card, { title: T('الصيغة المعتمدة وتوقيع الإيميل', 'Approved wording & email signature') },
            h('div', { className: 'sig-box' }, h(BadgeArt, { field: b.field, size: 54 }), h('div', null, h('b', null, P(fac.name)), h('div', { className: 'small' }, wording), h('div', { className: 'small muted ai-mono' }, 'Issued ' + plateMonth(b.issued) + ' · Valid to ' + plateMonth(b.expires)), h('div', { className: 'small muted' }, 'Qualified by AIAETAR – American Institute of Applied Education for Tourism & Administrative Research'))),
            h('p', { className: 'small muted', style: { margin: '10px 0 0' } }, T('ممنوع: «ISO Certified» · «ISO Approved» · «Certified by ISO».', 'Prohibited: “ISO Certified” · “ISO Approved” · “Certified by ISO”.')),
            h(A.Button, { size: 'sm', variant: 'outline', icon: 'copy', onClick: function () { copy(wording); } }, T('نسخ الصيغة', 'Copy wording')))),
        h('div', { className: 'stack' },
          h(Card, { title: T('بيانات البادج', 'Badge details') }, h('dl', { className: 'kv' },
            h('dt', null, T('الرقم', 'Number')), h('dd', { className: 'ai-mono' }, b.no), h('dt', null, T('المنشأة', 'Facility')), h('dd', null, P(fac.name)),
            h('dt', null, T('المجال', 'Field')), h('dd', null, P(f), ' · ', h('bdi', null, f.ref)), h('dt', null, T('النطاق', 'Scope')), h('dd', null, P(b.scope || fac.scope)),
            h('dt', null, T('الإصدار', 'Issued')), h('dd', { className: 'ai-mono' }, plateMonth(b.issued)), h('dt', null, T('الصلاحية لحد', 'Valid to')), h('dd', { className: 'ai-mono' }, plateMonth(b.expires)),
            h('dt', null, T('النسخة', 'Version')), h('dd', { className: 'ai-mono' }, 'v' + (b.version || 1)), h('dt', null, T('جهات الاتصال', 'Contacts')), h('dd', null, T('المدير العام ومدير الجودة للمنشأة', 'Facility GM and Quality Manager')))),
          h(Card, { title: T('شروط الاستخدام (دليل البادجات)', 'Conditions for use (badges guide)'), extra: h('span', { className: 'ai-mono small' }, done + '/8') },
            h('ul', { className: 'reqs' }, BADGE_REQS.map(function (r, i) { var on = !!b.reqs[i];
              return h('li', { key: i }, h('button', { type: 'button', className: 'req' + (on ? ' on' : ''), disabled: !canEdit, 'aria-pressed': on, onClick: function () { b.reqs[i] = on ? 0 : 1; emit(); } }, h('span', { className: 'rk' }, on ? h(A.Icon, { name: 'check' }) : String(i + 1)), h('span', null, T(r[0], r[1])), on && canEdit ? h('small', { className: 'muted' }, T('مرفق', 'attached')) : null)); })),
            canEdit ? h('p', { className: 'small muted', style: { margin: '8px 0 0' } }, T('كل شرط بمرفقه. البادج مايتبعتش للاعتماد قبل ما الثمانية يكملوا.', 'Each condition carries its evidence. The badge cannot go for approval before all eight are met.')) : null),
          h(Card, { title: T('صفحة التحقق', 'Verification page') }, h('div', { style: { display: 'grid', gap: 12, justifyItems: 'center' } }, h(QR, { code: b.verify || b.no, big: true }), linkBtn(T('افتح في صفحة التحقق', 'Open in verification'), 'verify', 'navy', 'qr-code', 'md'))),
          b.history && b.history.length ? h(Card, { title: T('السجل', 'History') }, h(A.RecordTimeline, { events: localize(b.history) })) : null)),
      dlg ? h(ReasonDialog, { title: dlg === 'suspend' ? T('تعليق البادج', 'Suspend badge') : T('سحب البادج', 'Withdraw badge'), body: dlg === 'suspend' ? T('المنشأة هيوصلها إشعار تشيل البادج خلال 14 يوم، وصفحة التحقق هتعرضه «معلّق».', 'The facility is told to remove it within 14 days; the verification page shows it as Suspended.') : T('السحب نهائي، والبادج هيظهر «ملغي» في صفحة التحقق.', 'Withdrawal is final; the badge shows as Revoked on the verification page.'), confirmLabel: dlg === 'suspend' ? T('تعليق', 'Suspend') : T('سحب', 'Withdraw'), onCancel: function () { setDlg(null); },
        onConfirm: function (reason) { var kind = dlg; setDlg(null); su.ask(kind === 'suspend' ? T('تعليق ', 'Suspend ') + b.no : T('سحب ', 'Withdraw ') + b.no, function () { if (kind === 'suspend') { b.status = 'suspended'; b.removeBy = addDays(today(), 14); hist('revoke', 'تعليق البادج', 'Badge suspended', reason); } else { b.status = 'revoked'; hist('revoke', 'سحب البادج', 'Badge withdrawn', reason); } log('revoke', txt((kind === 'suspend' ? 'تعليق ' : 'سحب ') + b.no, (kind === 'suspend' ? 'Suspended ' : 'Withdrew ') + b.no), txt(reason, reason)); emit(); toast(T('اتسجل القرار', 'Decision recorded')); }); } }) : null,
      su.el);
  }
  function BadgeNew() {
    var st = useStore();
    var fa = useState('FAC-HTL-027'), fac = fa[0], setFac = fa[1];
    var fl = useState('EMS'), field = fl[0], setField = fl[1];
    var sc = useState(''), scope = sc[0], setScope = sc[1];
    if (!CAN_ISSUE[st.role]) return h(NoAccess);
    function create() {
      var no = 'BDG-' + field + '-2026-' + pad(++seq, 5);
      var b = { id: 'g' + seq, no: no, verify: code4(), field: field, fac: fac, issued: '—', expires: '—', status: 'pending', version: 1, reqs: [0, 0, 0, 0, 0, 0, 0, 0], scope: scope ? txt(scope, scope) : null, history: [{ kind: 'issue', action: txt('مسودة منح بادج', 'Badge grant drafted'), at: now(), actor: actor() }] };
      st.badges.unshift(b); log('issue', txt('مسودة بادج ' + no, 'Drafted badge ' + no)); emit(); go('badge-' + b.id);
    }
    return h(React.Fragment, null,
      h(PageHead, { title: T('منح بادج', 'Grant a badge'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('badges'), 's-badges'], [T('منح', 'Grant')]] }),
      h('div', { className: 'split' },
        h(Card, { title: T('البيانات', 'Details'), enter: true },
          h('div', { className: 'form-grid', style: { gridTemplateColumns: '1fr' } },
            h('div', { className: 'ai-field' }, h('label', { className: 'ai-field-label', htmlFor: 'bn-fac' }, T('المنشأة', 'Facility')), h(A.Select, { id: 'bn-fac', value: fac, options: FACILITIES.map(function (x) { return { value: x.code, label: P(x.name), hint: x.code }; }), onChange: function (e) { setFac(e.target.value); } })),
            h('div', { className: 'ai-field' }, h('label', { className: 'ai-field-label', htmlFor: 'bn-field' }, T('المجال', 'Field')), h(A.Select, { id: 'bn-field', value: field, options: Object.keys(BADGE_FIELDS).map(function (k) { return { value: k, label: P(BADGE_FIELDS[k]), hint: BADGE_FIELDS[k].ref }; }), onChange: function (e) { setField(e.target.value); } })),
            h(FormField, { sid: 'bn', f: { k: 'scope', l: T('النطاق', 'Scope'), hint: T('الإدارات والمواقع المشمولة بالاسم', 'Departments and sites covered, by name') }, value: scope, onChange: setScope })),
          h(Notice, { icon: 'file-text' }, T('بعد الحفظ بتكمل الشروط الثمانية بمرفقاتها، وبعدها البادج بيروح لاعتماد د. فرحات.', 'After saving, complete the eight conditions with evidence; then the badge goes to Dr. Farhat for approval.')),
          h('div', { className: 'panel-actions' }, linkBtn(T('إلغاء', 'Cancel'), 's-badges', 'ghost', null, 'md'), h(A.Button, { icon: 'check', onClick: create }, T('حفظ المسودة', 'Save draft')))),
        h('div', { className: 'preview-pane' }, h('div', { className: 'lbl' }, h('span', null, T('معاينة', 'Preview')), h(A.StatusBadge, { status: 'draft' })), h('div', { className: 'badge-stage' }, h(BadgeArt, { field: field, size: 180 }), h('b', null, P(facility(fac).name))))));
  }

  // ── inbox: contact requests, verification reports, registration requests, article submissions ──
  var INBOX_KIND = { contact: ['طلب تواصل', 'Contact request', 'mail'], verify: ['بلاغ من صفحة التحقق', 'Verification report', 'flag'], register: ['طلب تسجيل', 'Registration request', 'user-check'], article: ['مقال مُرسل', 'Article submission', 'newspaper'], data: ['طلب بيانات شخصية', 'Personal data request', 'shield-check'] };
  function Inbox() {
    var st = useStore();
    var k = useState('all'), kind = k[0], setKind = k[1];
    var list = st.inbox.filter(function (x) { return kind === 'all' || x.kind === kind; });
    var STAT = { new: [T('جديد', 'New'), 'pending'], replied: [T('اتردّ عليه', 'Replied'), 'valid'], closed: [T('مغلق', 'Closed'), 'draft'] };
    return h(React.Fragment, null,
      h(PageHead, { title: sectionName('inbox'), sub: T('كل اللي بييجي من الموقع العام في مكان واحد. أساس خدمة العملاء (CRM) بعدين.', 'Everything that comes in from the public site in one place. The base for CRM later.'), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('inbox')]] }),
      h('div', { className: 'tabs enter', role: 'group' }, [['all', T('الكل', 'All')]].concat(Object.keys(INBOX_KIND).map(function (x) { return [x, T(INBOX_KIND[x][0], INBOX_KIND[x][1])]; })).map(function (x) { var n = x[0] === 'all' ? st.inbox.length : st.inbox.filter(function (y) { return y.kind === x[0]; }).length; return h('button', { key: x[0], type: 'button', className: 'tab', 'aria-pressed': kind === x[0], onClick: function () { setKind(x[0]); } }, x[1], h('span', { className: 'n' }, String(n))); })),
      h(A.DataTable, { key: kind + st.lang + st.inbox.length, title: T('الوارد', 'Incoming'), pageSize: 8,
        columns: [{ key: 'kind', label: T('النوع', 'Type'), render: function (r) { return h('span', { className: 'ai-row', style: { gap: 6 } }, h(A.Icon, { name: INBOX_KIND[r.k][2] }), T(INBOX_KIND[r.k][0], INBOX_KIND[r.k][1])); } }, { key: 'from', label: T('من', 'From') }, { key: 'subject', label: T('الموضوع', 'Subject') }, { key: 'owner', label: T('المسؤول', 'Owner') }, { key: 'at', label: T('الوقت', 'Time'), mono: true },
          { key: 's', label: T('الحالة', 'Status'), filter: true, filterValue: function (r) { return STAT[r.s][0]; }, render: function (r) { return h('span', { className: 'ai-badge ai-badge-' + STAT[r.s][1] }, STAT[r.s][0]); } }],
        rows: list.map(function (x) { return { id: x.id, k: x.kind, kind: T(INBOX_KIND[x.kind][0], INBOX_KIND[x.kind][1]), from: P(x.from) + (x.email ? ' · ' + x.email : ''), subject: P(x.subject), owner: x.owner ? P(USER_OF[x.owner]) : '—', at: x.at, s: x.status }; }),
        renderDetail: function (r) { var x = st.inbox.filter(function (y) { return y.id === r.id; })[0];
          return h('div', { className: 'stack' }, h('p', { style: { margin: 0, whiteSpace: 'pre-wrap' } }, P(x.body)),
            h('div', { className: 'ai-row' },
              !x.owner ? h(A.Button, { size: 'sm', variant: 'outline', icon: 'user-check', onClick: function () { x.owner = st.role; emit(); } }, T('خليه عليّا', 'Assign to me')) : null,
              x.kind === 'register' && x.status === 'new' ? h(A.Button, { size: 'sm', icon: 'check', onClick: function () { x.status = 'replied'; st.payments.unshift({ id: 'PAY-00' + (++seq), name: x.from, program: x.program || 'PRG-CRS-019', cohort: 'CH-2026-12-A', fee: 2400, amount: 2400, status: 'awaiting' }); log('edit', txt('قبول طلب تسجيل ' + x.from.ar, 'Accepted registration ' + x.from.en)); emit(); toast(T('اتقبل الطلب واتبعت إيميل الدفع', 'Accepted; the payment email was sent')); } }, T('قبول وتسجيل في الدفعة', 'Accept and enrol')) : null,
              x.kind === 'article' ? linkBtn(T('افتح في المجلة', 'Open in magazine'), 's-magazine', 'outline', 'newspaper') : null,
              x.status === 'new' ? h(A.Button, { size: 'sm', variant: 'outline', icon: 'send', onClick: function () { x.status = 'replied'; emit(); toast(T('اتسجل الرد', 'Reply recorded')); } }, T('اتردّ عليه', 'Mark replied')) : null,
              x.status !== 'closed' ? h(A.Button, { size: 'sm', variant: 'ghost', icon: 'archive', onClick: function () { x.status = 'closed'; emit(); } }, T('إغلاق', 'Close')) : null)); } }));
  }

  // ───────────────────────── document actions: correction (same number, v2), suspend, revoke ─────────────────────────
  var REASONS = {
    revoke: [['forgery', 'ثبوت التزوير', 'Proven forgery'], ['error', 'خطأ جوهري في الإصدار', 'Material issuing error'], ['ineligible', 'عدم استحقاق الوثيقة', 'Not eligible'], ['decision', 'قرار إداري مسبب', 'Reasoned administrative decision'], ['other', 'سبب آخر', 'Other']],
    suspend: [['change', 'تغيير جوهري من غير إعادة تقييم', 'Material change without re-assessment'], ['nc', 'عدم مطابقة جسيمة', 'Major nonconformity'], ['edition', 'إصدار جديد للمواصفة', 'New edition of the standard'], ['misuse', 'إساءة استخدام', 'Misuse'], ['other', 'سبب آخر', 'Other']],
    replace: [['name', 'تصحيح الاسم', 'Name correction'], ['program', 'تصحيح البرنامج أو الساعات', 'Programme or hours correction'], ['date', 'تصحيح التواريخ', 'Dates correction'], ['other', 'سبب آخر', 'Other']] };
  function ActionPage(p) {
    var st = useStore();
    var mode = p.mode, d = st.docs.filter(function (x) { return x.id === p.docId; })[0];
    var ho = d ? holderObj(d) : { ar: '', en: '' };
    var rc = useState(null), cat = rc[0], setCat = rc[1];
    var rs = useState(''), reason = rs[0], setReason = rs[1];
    var ok = useState(false), ack = ok[0], setAck = ok[1];
    var na = useState(ho.ar), nameAr = na[0], setNameAr = na[1];
    var ne = useState(ho.en), nameEn = ne[0], setNameEn = ne[1];
    var at = useState(null), att = at[0], setAtt = at[1];
    var er = useState({}), errs = er[0], setErrs = er[1];
    var su = useStepUp();
    var inp = useRef(null);
    if (!d) return h(Card, { title: T('الوثيقة مش موجودة', 'Document not found') }, linkBtn(sectionName('certificates'), 's-certificates', 'navy'));
    var rv = mode === 'revoke', sp = mode === 'suspend', cr = mode === 'replace';
    var allowedState = rv ? (d.status === 'valid' || d.status === 'suspended') : d.status === 'valid' && !d.pendingVersion;
    if (!CAN_REVOKE[st.role] || !allowedState) return h(Card, { title: T('الإجراء ده مش متاح', 'This action is not available'), enter: true }, h('p', { className: 'muted', style: { margin: 0 } }, T('الإجراء ده للوثائق السارية (والإلغاء للمعلّقة كمان)، ولدور المدير التنفيذي أو مسؤول الشهادات.', 'This applies to valid documents (revoking also to suspended ones), by the Chief Executive or the Certificates Officer.')), h('div', { className: 'panel-actions' }, linkBtn(T('رجوع للوثيقة', 'Back to the document'), 'doc-' + d.id, 'navy', null, 'md')));
    var list = REASONS[mode], catLabel = cat ? T(list.filter(function (x) { return x[0] === cat; })[0][1], list.filter(function (x) { return x[0] === cat; })[0][2]) : '';
    var nextV = (d.version || 1) + 1;
    function submit(e) {
      e.preventDefault();
      var x = {};
      if (!cat) x.cat = T('اختار نوع السبب', 'Choose a reason type');
      if (!reason.trim()) x.reason = T('اكتب تفاصيل السبب', 'Write the reason details');
      if (!ack) x.ack = T('لازم تأكد إنك فاهم أثر الإجراء', 'Confirm you understand the effect');
      if (cr && !nameAr.trim()) x.nameAr = T('الحقل ده مطلوب', 'This field is required');
      if (cr && !att) x.att = T('التصحيح محتاج مستند داعم (CERT-F06)', 'A correction needs a supporting document (CERT-F06)');
      setErrs(x); if (Object.keys(x).length) return;
      var full = catLabel + ': ' + reason.trim();
      su.ask(rv ? T('إلغاء ', 'Revoke ') + d.no : sp ? T('تعليق ', 'Suspend ') + d.no : T('طلب تصحيح ', 'Request correction ') + d.no, function () {
        if (rv) { d.status = 'revoked'; d.revokedAt = today(); d.history.unshift({ kind: 'revoke', action: txt('إلغاء الوثيقة (CERT-F08)', 'Document revoked (CERT-F08)'), at: now(), actor: actor(), note: txt('السبب: ' + full, 'Reason: ' + full) });
          log('revoke', txt('إلغاء ' + d.no, 'Revoked ' + d.no), txt(full, full)); notify(txt('اتلغت وثيقة', 'A document was revoked'), txt(d.no, d.no), 'doc-' + d.id); toast(T('اتلغت الوثيقة، وسجلها محفوظ', 'Revoked. The record is kept')); }
        else if (sp) { d.status = 'suspended'; d.suspendedAt = today(); d.history.unshift({ kind: 'revoke', action: txt('تعليق الوثيقة مؤقتاً (CERT-F08)', 'Document suspended (CERT-F08)'), at: now(), actor: actor(), note: txt('السبب: ' + full, 'Reason: ' + full) });
          log('revoke', txt('تعليق ' + d.no, 'Suspended ' + d.no), txt(full, full)); toast(T('اتعلّقت الوثيقة', 'Document suspended')); }
        else { d.pendingVersion = { v: nextV, holderObj: { ar: nameAr, en: nameEn }, reason: txt(full, full), file: att, at: now() };
          d.history.unshift({ kind: 'edit', action: txt('طلب تصحيح v' + nextV + ' بنفس الرقم (CERT-F06)', 'Correction v' + nextV + ' requested, same number (CERT-F06)'), at: now(), actor: actor(), note: txt('السبب: ' + full + ' · المرفق: ' + att, 'Reason: ' + full + ' · Attachment: ' + att) });
          log('replace', txt('طلب تصحيح ' + d.no + ' إلى v' + nextV, 'Correction of ' + d.no + ' to v' + nextV + ' requested'), txt(full, full)); notify(txt('تصحيح مستني اعتمادك', 'A correction awaits your approval'), txt(d.no + ' · v' + nextV, d.no + ' · v' + nextV), 's-approvals'); toast(T('اتبعت التصحيح للاعتماد', 'Correction sent for approval')); }
        emit(); go('doc-' + d.id);
      });
    }
    var previewDoc = cr ? Object.assign({}, d, { holderObj: { ar: nameAr || ho.ar, en: nameEn }, version: nextV, status: 'draft' }) : Object.assign({}, d, { status: rv ? 'revoked' : 'suspended' });
    var title = rv ? T('إلغاء الوثيقة', 'Revoke document') : sp ? T('تعليق الوثيقة مؤقتاً', 'Suspend document') : T('تصحيح الوثيقة (v' + nextV + ')', 'Correct the document (v' + nextV + ')');
    var n = 0;
    return h(React.Fragment, null,
      h(PageHead, { title: title, sub: h('span', null, holder(d), ' · ', h('span', { className: 'ai-mono' }, d.no)), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('certificates'), 's-certificates'], [d.no, 'doc-' + d.id], [rv ? T('إلغاء', 'Revoke') : sp ? T('تعليق', 'Suspend') : T('تصحيح', 'Correct')]] }),
      h('form', { className: 'form-layout', onSubmit: submit, noValidate: true },
        h('div', { className: 'stack' },
          h(Notice, { tone: rv ? 'bad' : 'warn', icon: rv ? 'ban' : sp ? 'circle-pause' : 'refresh-cw' }, rv ? T('الوثيقة هتظهر «ملغاة» في صفحة التحقق فورًا بتاريخ الإلغاء بس، من غير السبب. سجلها بيفضل محفوظ، والإجراء نهائي.', 'The document shows as Revoked on the verification page immediately, with the date only, not the reason. Its record is kept, and this is final.') : sp ? T('الوثيقة هتظهر «معلّقة» في صفحة التحقق، وممكن ترجع سارية بقرار موثق.', 'The document shows as Suspended on the verification page and can be reinstated by a documented decision.') : T('التصحيح بيطلع إصدار جديد بنفس الرقم ونفس الـ QR بعد اعتماد د. فرحات. الإصدار الحالي بيفضل محفوظ بملفه، ولو حد رفعه للتحقق هيظهر «إصدار أقدم».', 'A correction creates a new version with the same number and QR after Dr. Farhat approves it. The current version is kept with its file; if someone uploads it for verification it shows as an older version.')),
          cr ? h('section', { className: 'ai-card form-sec enter' }, h('div', { className: 'form-sec-h' }, h('span', { className: 'step-n ai-mono' }, String(++n)), h('h2', null, T('البيانات المصححة', 'Corrected details'))),
            h('div', { className: 'form-grid' },
              h(FormField, { sid: 'rep', f: { k: 'nameAr', l: T('الاسم بالعربية', 'Name in Arabic'), req: 1 }, value: nameAr, err: errs.nameAr, onChange: setNameAr }),
              h(FormField, { sid: 'rep', f: { k: 'nameEn', l: T('الاسم بالإنجليزية', 'Name in English'), hint: T('المعاينة بتتحدث وانت بتكتب', 'The preview updates as you type') }, value: nameEn, onChange: setNameEn }))) : null,
          h('section', { className: 'ai-card form-sec enter' }, h('div', { className: 'form-sec-h' }, h('span', { className: 'step-n ai-mono' }, String(++n)), h('h2', null, T('السبب', 'Reason'))),
            h('div', { className: 'ai-field' }, h('span', { className: 'ai-field-label', id: 'cat-l' }, T('نوع السبب', 'Reason type'), h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*')),
              h('div', { className: 'ai-row', role: 'radiogroup', 'aria-labelledby': 'cat-l' }, list.map(function (x) { return h('button', { key: x[0], type: 'button', role: 'radio', 'aria-checked': cat === x[0], className: 'chip', 'aria-pressed': cat === x[0], onClick: function () { setCat(x[0]); } }, T(x[1], x[2])); })),
              errs.cat ? h('div', { className: 'ai-field-hint', style: { color: 'var(--status-revoked)' } }, errs.cat) : null),
            h(FormField, { sid: 'act', f: { k: 'reason', l: T('تفاصيل السبب', 'Reason details'), req: 1, type: 'textarea' }, value: reason, err: errs.reason, onChange: setReason }),
            cr ? h('div', { className: 'ai-field' + (errs.att ? ' ai-field-error' : '') }, h('span', { className: 'ai-field-label' }, T('المستند الداعم', 'Supporting document'), h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*')),
              h('div', { className: 'att-row' }, h('input', { ref: inp, type: 'file', hidden: true, onChange: function (ev) { var f = ev.target.files[0]; setAtt(f ? f.name : 'national-id.jpg'); } }),
                h(A.Button, { size: 'sm', variant: 'outline', icon: 'upload', type: 'button', onClick: function () { inp.current && inp.current.click(); } }, att ? T('تغيير', 'Change') : T('إرفاق ملف', 'Attach a file')),
                att ? h('span', { className: 'ai-mono small' }, att) : h(A.Button, { size: 'sm', variant: 'ghost', type: 'button', onClick: function () { setAtt('national-id-copy.jpg'); } }, T('ملف تجريبي', 'Sample file'))),
              h('div', { className: 'ai-field-hint' }, errs.att || T('زي صورة البطاقة أو الجواز اللي بتثبت الاسم الصحيح.', 'Such as a copy of the ID or passport showing the correct name.'))) : null,
            h('label', { className: 'ack' + (errs.ack ? ' err' : '') }, h('input', { type: 'checkbox', checked: ack, onChange: function (e) { setAck(e.target.checked); } }),
              h('span', null, rv ? T('أفهم إن الوثيقة هتظهر ملغاة لأي حد يتحقق منها، وإن السبب هيتسجل باسمي.', 'I understand the document will show as revoked to anyone who checks it, and the reason is recorded under my name.') : sp ? T('أفهم إن الوثيقة هتظهر معلّقة لحد قرار إعادة التفعيل، وإن السبب هيتسجل باسمي.', 'I understand the document shows as suspended until reinstated, and the reason is recorded under my name.') : T('أفهم إن التصحيح هيروح لاعتماد د. فرحات، والإصدار الحالي بيفضل ساري لحد الاعتماد.', 'I understand the correction goes to Dr. Farhat for approval, and the current version stays valid until then.'))),
            errs.ack ? h('div', { className: 'ai-field-hint', style: { color: 'var(--status-revoked)' } }, errs.ack) : null)),
        h('aside', { className: 'form-side' },
          h('div', { className: 'preview-pane', style: { position: 'static' } }, h('div', { className: 'lbl' }, h('span', null, rv ? T('بعد الإلغاء', 'After revoking') : sp ? T('بعد التعليق', 'After suspending') : T('الإصدار v' + nextV, 'Version v' + nextV)), h(A.StatusBadge, { status: rv ? 'revoked' : sp ? 'suspended' : 'draft' })), h(CertFor, { doc: previewDoc }))),
        h('div', { className: 'form-bar' },
          h('span', { className: 'small' }, cat ? catLabel : T('اختار السبب واكتب تفاصيله', 'Choose a reason and write the details')),
          h('div', { className: 'ai-row' }, linkBtn(T('رجوع', 'Back'), 'doc-' + d.id, 'ghost', null, 'md'),
            h(A.Button, { variant: rv ? 'danger' : 'primary', type: 'submit', icon: rv ? 'ban' : sp ? 'circle-pause' : 'send' }, rv ? T('إلغاء الوثيقة', 'Revoke document') : sp ? T('تعليق الوثيقة', 'Suspend document') : T('إرسال التصحيح للاعتماد', 'Send correction for approval'))))),
      su.el);
  }

  // ───────────────────────── document detail ─────────────────────────
  function DocDetail(p) {
    var st = useStore();
    var d = st.docs.filter(function (x) { return x.id === p.id; })[0];
    var tb = useState('preview'), tab = tb[0], setTab = tb[1];
    var zm = useState(false), zoom = zm[0], setZoom = zm[1];
    var rj = useState(false), rejecting = rj[0], setRejecting = rj[1];
    var su = useStepUp();
    if (!d) return h(Card, { title: T('الوثيقة مش موجودة', 'Document not found') }, linkBtn(T('سجل الشهادات', 'Certificate register'), 's-certificates', 'navy'));
    var t = typeOf(d.type), per = d.pid ? person(d.pid) : null, prog = program(d.program);
    var link = vlink(d.verify);
    var canAct = CAN_REVOKE[st.role];
    var pv = d.pendingVersion;
    var tabs = [['preview', T('المعاينة', 'Preview')], ['versions', T('الإصدارات', 'Versions')], ['history', T('سجل الوثيقة', 'History')]];
    return h(React.Fragment, null,
      h(PageHead, { title: P(t) + ' · ' + holder(d), crumbs: [[T('لوحة التحكم', 'Dashboard'), 'home'], [sectionName('certificates'), 's-certificates'], [d.no]] },
        canAct && d.status === 'valid' && !pv ? h(A.Button, { variant: 'outline', icon: 'refresh-cw', onClick: function () { go('replace-' + d.id); } }, T('تصحيح (v' + ((d.version || 1) + 1) + ')', 'Correct (v' + ((d.version || 1) + 1) + ')')) : null,
        canAct && d.status === 'valid' ? h(A.Button, { variant: 'outline', icon: 'circle-pause', onClick: function () { go('suspend-' + d.id); } }, T('تعليق', 'Suspend')) : null,
        canAct && d.status === 'suspended' ? h(A.Button, { variant: 'outline', icon: 'refresh-cw', onClick: function () { su.ask(T('إعادة تفعيل ', 'Reinstate ') + d.no, function () { d.status = 'valid'; delete d.suspendedAt; d.history.unshift({ kind: 'approve', action: txt('إعادة التفعيل بقرار موثق', 'Reinstated by documented decision'), at: now(), actor: actor() }); log('approve', txt('إعادة تفعيل ' + d.no, 'Reinstated ' + d.no)); emit(); toast(T('رجعت سارية', 'Reinstated')); }); } }, T('إعادة التفعيل', 'Reinstate')) : null,
        canAct && (d.status === 'valid' || d.status === 'suspended') ? h(A.Button, { variant: 'danger', icon: 'ban', onClick: function () { go('revoke-' + d.id); } }, T('إلغاء الوثيقة', 'Revoke document')) : null,
        (d.status === 'pending' || pv) && canApprove() ? h(A.Button, { icon: 'check', onClick: function () { su.ask(T('اعتماد ', 'Approve ') + d.no, function () { approve(d); }); } }, pv ? T('اعتماد التصحيح', 'Approve correction') : T('اعتماد وإتاحة', 'Approve and publish')) : null,
        (d.status === 'pending' || pv) && canApprove() ? h(A.Button, { variant: 'outline', icon: 'ban', onClick: function () { setRejecting(true); } }, T('إرجاع', 'Return')) : null),
      pv ? h(Notice, { tone: 'warn', icon: 'refresh-cw' }, T('تصحيح v' + pv.v + ' مستني الاعتماد. الإصدار الحالي v' + (d.version || 1) + ' ساري لحد ما يتعتمد. السبب: ', 'Correction v' + pv.v + ' awaits approval. Current v' + (d.version || 1) + ' stays valid until then. Reason: '), P(pv.reason)) : null,
      d.status === 'pending' && !canApprove() ? h(Notice, { icon: 'history' }, T('الوثيقة بانتظار اعتماد المدير التنفيذي.', 'This document awaits the Chief Executive\'s approval.')) : null,
      d.status === 'draft' ? h(Notice, { tone: 'bad', icon: 'triangle-alert' }, T('الوثيقة مرتجعة للمُعدّ. السبب في السجل.', 'Returned to the preparer. The reason is in the history.')) : null,
      d.status === 'suspended' ? h(Notice, { tone: 'warn', icon: 'circle-pause' }, T('معلّقة من ', 'Suspended since '), h('bdi', { className: 'ai-mono' }, d.suspendedAt || '—'), T('. صفحة التحقق بتعرضها «معلّقة».', '. The verification page shows it as Suspended.')) : null,
      h('div', { className: 'grid-2' },
        h('div', { className: 'stack' },
          h('div', { className: 'tabs', role: 'tablist', 'aria-label': T('عرض الوثيقة', 'Document view') }, tabs.map(function (x) { return h('button', { key: x[0], type: 'button', role: 'tab', className: 'tab', 'aria-selected': tab === x[0], onClick: function () { setTab(x[0]); } }, x[1]); })),
          tab === 'preview' ? h('div', { className: 'cert-stage enter' + (zoom ? ' zoom' : '') },
            h('div', { className: 'stage-bar' }, h('span', { className: 'small muted' }, 'A4 · 297 × 210 mm · ' + t.k + '-' + t.n),
              h('div', { className: 'ai-row' }, h(A.Button, { size: 'sm', variant: 'outline', 'aria-pressed': zoom, onClick: function () { setZoom(!zoom); } }, zoom ? T('ملاءمة العرض', 'Fit width') : T('تكبير', 'Zoom in')),
                h(A.Button, { size: 'sm', variant: 'outline', icon: 'printer', onClick: function () { log('view', txt('طباعة ' + d.no, 'Printed ' + d.no)); emit(); toast(T('اتسجلت الطباعة في التدقيق', 'Printing recorded in the audit log')); } }, T('نسخة للطباعة', 'Print copy')),
                h(A.Button, { size: 'sm', variant: 'outline', icon: 'download', onClick: function () { toast(T('في النسخة الفعلية ملف PDF الموقّع بيتحمل هنا', 'In the real system the signed PDF downloads here')); } }, 'PDF'))),
            h(CertFor, { doc: d })) :
          tab === 'versions' ? h(Card, { enter: true, title: T('إصدارات الوثيقة', 'Document versions') },
            h('div', { className: 'vlist' }, [{ v: d.version || 1, date: d.date, cur: true }].concat((d.versions || []).slice().reverse()).map(function (v) {
              return h('div', { key: v.v, className: 'list-row' }, h('div', null, h('b', { className: 'ai-mono' }, 'v' + v.v), ' ', v.cur ? h('span', { className: 'ai-badge ai-badge-valid' }, T('الحالي', 'Current')) : h('span', { className: 'ai-badge ai-badge-superseded' }, T('إصدار أقدم', 'Older version')), h('div', { className: 'small muted' }, h('bdi', { className: 'ai-mono' }, v.date), v.note ? ' · ' + P(v.note) : '')), h('span', { className: 'ai-mono small muted' }, 'SHA-256 ' + (v.sha || '3b8e…c41d'))); }),
              pv ? h('div', { className: 'list-row' }, h('div', null, h('b', { className: 'ai-mono' }, 'v' + pv.v), ' ', h(A.StatusBadge, { status: 'pending' }), h('div', { className: 'small muted' }, P(pv.reason))), h('span', { className: 'small muted ai-mono' }, pv.file)) : null),
            h('p', { className: 'small muted', style: { margin: '10px 0 0' } }, T('كل الإصدارات بنفس الرقم ونفس الـ QR. ملف كل إصدار وبصمته محفوظين، والتحقق بيعرض الحالي.', 'All versions share the number and QR. Each version’s file and fingerprint are kept; verification shows the current one.'))) :
            h(Card, { enter: true }, h(A.RecordTimeline, { events: localize(d.history) }))),
        h('div', { className: 'stack' },
          h(Card, { title: T('بيانات الوثيقة', 'Document details'), extra: h(A.StatusBadge, { status: d.status }) },
            h('dl', { className: 'kv' },
              h('dt', null, T('رقم الوثيقة', 'Document no.')), h('dd', { className: 'ai-mono' }, d.no),
              h('dt', null, T('القالب', 'Template')), h('dd', null, h('span', { className: 'ai-mono' }, t.k + '-' + t.n), ' · ', P(t)),
              h('dt', null, T('الإصدار', 'Version')), h('dd', { className: 'ai-mono' }, 'v' + (d.version || 1)),
              h('dt', null, T('رمز التحقق', 'Verification code')), h('dd', { className: 'ai-mono' }, d.verify),
              per ? h('dt', null, T('صاحب الوثيقة', 'Holder')) : null, per ? h('dd', null, h('a', { href: '#rec-individuals-' + per.id, style: { color: 'var(--accent-ink)' } }, P(per.name))) : null,
              d.fac ? h('dt', null, T('المنشأة', 'Facility')) : null, d.fac ? h('dd', null, P(facility(d.fac).name), ' · ', h('span', { className: 'ai-mono' }, d.fac)) : null,
              h('dt', null, T('البرنامج', 'Programme')), h('dd', null, P(prog)),
              h('dt', null, T('تاريخ الإصدار', 'Issue date')), h('dd', { className: 'ai-mono' }, d.date),
              h('dt', null, T('الصلاحية', 'Validity')), h('dd', { className: 'ai-mono' }, d.expires || T('دائمة', 'Permanent')),
              d.revokedAt ? h('dt', null, T('تاريخ الإلغاء', 'Revoked on')) : null, d.revokedAt ? h('dd', { className: 'ai-mono' }, d.revokedAt) : null,
              h('dt', null, T('الجهة المصدرة', 'Issuer')), h('dd', null, 'AIAETAR'))),
          h(Card, { title: T('رابط التحقق', 'Verification link') },
            h('div', { style: { display: 'grid', gap: 12, justifyItems: 'center' } }, h(QR, { code: d.verify, big: true }),
              h('div', { className: 'copy-row', style: { width: '100%' } }, h('code', null, link), h(A.Button, { size: 'sm', variant: 'outline', onClick: function () { copy(link); } }, T('نسخ', 'Copy'))),
              h(A.Button, { variant: 'navy', icon: 'qr-code', onClick: function () { window.__verifyQ = d.verify; go('verify'); } }, T('افتح في صفحة التحقق', 'Open in verification')))))),
      rejecting ? h(ReasonDialog, { title: T('إرجاع للمُعدّ', 'Return to preparer'), body: T('السبب بيتسجل في سجل الوثيقة وبيوصل لمسؤول الشهادات.', 'The reason is recorded and sent to the certificates officer.'), confirmLabel: T('إرجاع', 'Return'), onCancel: function () { setRejecting(false); }, onConfirm: function (r) { rejectDoc(d, r); setRejecting(false); emit(); toast(T('اترجعت', 'Returned')); } }) : null,
      su.el);
  }

  // ───────────────────────── public verification ─────────────────────────
  function normName(s) { return String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim(); }
  function firstMatches(o, first) { var f = normName(first); if (!f) return false; return [o.ar, o.en].some(function (n) { return normName(n).split(/\s+/)[0] === f.split(/\s+/)[0]; }); }
  function verifyStatus(d) { if (!d || d.status === 'pending' || d.status === 'draft') return 'notfound'; if (d.status === 'valid' && d.expires && d.expires < today()) return 'expired'; return d.status; }
  function Verify() {
    var st = useStore();
    var direct = window.__verifyQ || null; window.__verifyQ = null;
    var r = useState(direct ? { q: direct, n: 1, direct: true } : { q: '', n: 0 }), res = r[0], setRes = r[1];
    var md = useState('search'), mode = md[0], setMode = md[1];
    var sc = useState(false), scanning = sc[0], setScanning = sc[1];
    var qv = useState(''), q = qv[0], setQ = qv[1];
    var fv = useState(''), first = fv[0], setFirst = fv[1];
    var fl = useState(0), fails = fl[0], setFails = fl[1];
    var hm = useState(false), human = hm[0], setHuman = hm[1];
    var rp = useState(null), report = rp[0], setReport = rp[1];
    var er = useState(''), err = er[0], setErr = er[1];
    function lookup(query) {
      var Q = String(query || '').trim().toUpperCase();
      var d = st.docs.filter(function (x) { return x.no === Q || x.verify === Q; })[0];
      if (d) return { doc: d };
      var b = st.badges.filter(function (x) { return x.no === Q || x.verify === Q; })[0];
      if (b) return { badge: b };
      if (/^\d{14}$/.test(Q)) { var per = PEOPLE.filter(function (x) { return x.nid === Q; })[0]; if (per) return { person: per }; }
      return {};
    }
    var found = res.n ? lookup(res.q) : {};
    var nameOk = res.direct || res.older || (found.doc ? firstMatches(holderObj(found.doc), res.first) : found.badge ? firstMatches(facility(found.badge.fac).name, res.first) : found.person ? firstMatches(found.person.name, res.first) : false);
    if (res.n && !nameOk) found = {};
    function run(query, firstName, isDirect) {
      if (fails >= 5 && !human) { setErr(T('أكّد إنك مش روبوت الأول', 'Confirm you are not a robot first')); return; }
      var f = lookup(query), ok = isDirect || (f.doc ? firstMatches(holderObj(f.doc), firstName) : f.badge ? firstMatches(facility(f.badge.fac).name, firstName) : f.person ? firstMatches(f.person.name, firstName) : false);
      if (!ok) setFails(fails + 1);
      setErr(''); setReport(null); setRes({ q: query, first: firstName, n: res.n + 1, direct: !!isDirect });
    }
    function submit(e) { e.preventDefault(); if (!q.trim() || !first.trim()) { setErr(T('اكتب الرقم والاسم الأول الاتنين', 'Enter both the number and the first name')); return; } run(q, first, false); }
    function scan() { setScanning(true); setTimeout(function () { setScanning(false); run('K7Q2-9XMA', '', true); }, 1500); }
    function oldPdf() { var d = st.docs.filter(function (x) { return (x.versions || []).length; })[0]; setRes({ q: d.no, n: res.n + 1, direct: true, older: true }); }
    var samples = [['TRN-001-2026-00123', 'سارة'], ['FSMS-014-2026-00004', 'منتجع'], ['QMS-011-2026-00012', 'فندق'], ['ATT-002-2025-00088', 'منى'], ['ORG-007-2026-00009', 'فندق'], ['BDG-QMS-2026-00012', 'فندق'], ['29507153501136', 'أحمد'], ['ABC-000-2026-00000', 'محمد']];
    var d = found.doc, b = found.badge, per = found.person;
    var status = d ? (res.older ? 'superseded' : verifyStatus(d)) : b ? badgeStatus(b) : 'notfound';
    var note = d && status === 'revoked' ? T('اتلغت بتاريخ ', 'Revoked on ') + d.revokedAt + '.' : d && status === 'suspended' ? T('معلّقة من ', 'Suspended since ') + (d.suspendedAt || '—') + T('. للاستفسار تواصل مع المعهد.', '. Contact the institute for details.') : d && status === 'expired' ? T('انتهت صلاحيتها في ', 'Expired on ') + d.expires + '.' : d && status === 'superseded' ? T('الملف ده إصدار أقدم (v1). الإصدار الحالي v' + (d.version || 2) + ' بنفس الرقم.', 'This file is an older version (v1). The current version is v' + (d.version || 2) + ' with the same number.') : d && d.expires && status === 'valid' ? T('سارية لحد ', 'Valid until ') + d.expires + '.' : null;
    var rec = d && status !== 'notfound' ? { number: d.no + (d.version > 1 && !res.older ? ' · v' + d.version : ''), name: holder(d), type: P(typeOf(d.type)), program: d.fac ? P(facility(d.fac).name) : P(program(d.program)), issued: d.date } : null;
    var li = d ? 'https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=' + encodeURIComponent(typeOf(d.type).en) + '&organizationName=AIAETAR&certId=' + d.no : '';
    var showResult = res.n > 0;
    return h('div', { className: 'site-scope' }, h(PubBar), h('div', { className: 'public' },
      h('div', { className: 'pub-head enter' }, h('img', { src: SEAL, alt: T('شارة AIAETAR', 'AIAETAR badge') }), h('div', null, h('span', { className: 'pub-inst' }, 'aiaetar.com/verify'), h('h1', null, T('التحقق من الوثائق والبادجات', 'Verify documents and badges')), h('p', null, T('امسح الـ QR اللي على الوثيقة، أو اكتب رقم الشهادة أو الرقم القومي مع الاسم الأول.', 'Scan the QR on the document, or enter the certificate number or national ID with the first name.')))),
      h('div', { className: 'tabs', role: 'tablist', 'aria-label': T('طريقة التحقق', 'Verification method') }, [['search', T('بالرقم والاسم', 'Number & name'), 'search'], ['qr', T('مسح QR', 'Scan QR'), 'qr-code'], ['file', T('رفع ملف PDF', 'Upload PDF'), 'upload']].map(function (x) {
        return h('button', { key: x[0], type: 'button', role: 'tab', className: 'tab', 'aria-selected': mode === x[0], onClick: function () { setMode(x[0]); } }, h(A.Icon, { name: x[2] }), x[1]);
      })),
      mode === 'search' ? h('form', { className: 'ai-card verify-form v2 enter', onSubmit: submit, noValidate: true },
        h('div', { className: 'ai-field' }, h('label', { className: 'ai-field-label', htmlFor: 'vq' }, T('رقم الشهادة أو الرقم القومي', 'Certificate number or national ID')), h('input', { id: 'vq', className: 'ai-input ai-mono', dir: 'ltr', value: q, onChange: function (e) { setQ(e.target.value); } })),
        h('div', { className: 'ai-field' }, h('label', { className: 'ai-field-label', htmlFor: 'vf' }, T('الاسم الأول', 'First name')), h('input', { id: 'vf', className: 'ai-input', value: first, onChange: function (e) { setFirst(e.target.value); } })),
        h(A.Button, { variant: 'primary', size: 'lg', type: 'submit', icon: 'search' }, T('تحقق', 'Verify')),
        err ? h('div', { className: 'ai-field-hint', style: { gridColumn: '1 / -1', color: 'var(--status-revoked)' } }, err) : null,
        fails >= 5 ? h('label', { className: 'turnstile', style: { gridColumn: '1 / -1' } }, h('input', { type: 'checkbox', checked: human, onChange: function (e) { setHuman(e.target.checked); setErr(''); } }), T('أنا مش روبوت', 'I am human'), h('small', null, 'Cloudflare Turnstile')) : null) :
      mode === 'qr' ? h('div', { className: 'ai-card enter', style: { display: 'grid', gap: 14, justifyItems: 'center' } },
          h('div', { className: 'scanner' }, scanning ? h('span', { className: 'line' }) : null, h(QR, { code: 'K7Q2-9XMA', plain: true })),
          h('p', { className: 'muted', style: { margin: 0, textAlign: 'center' } }, scanning ? T('جارٍ قراءة الرمز…', 'Reading the code…') : T('الـ QR بيفتح الصفحة على الوثيقة على طول من غير اسم.', 'The QR opens the document directly, no name needed.')),
          h(A.Button, { variant: 'primary', size: 'lg', icon: 'qr-code', disabled: scanning, onClick: scan }, scanning ? T('جارٍ المسح', 'Scanning') : T('ابدأ المسح', 'Start scanning'))) :
        h('div', { className: 'ai-card enter', style: { display: 'grid', gap: 12, justifyItems: 'center', textAlign: 'center' } }, h(A.Icon, { name: 'file-text' }), h('p', { style: { margin: 0 } }, T('ارفع ملف الشهادة، والنظام بيقارن بصمته (SHA-256) بالإصدارات المسجلة.', 'Upload the certificate file; the system compares its SHA-256 fingerprint with the recorded versions.')),
          h('div', { className: 'ai-row', style: { justifyContent: 'center' } }, h(A.Button, { variant: 'outline', icon: 'upload', onClick: function () { run('TRN-001-2026-00123', '', true); } }, T('ملف حالي (تجربة)', 'Current file (sample)')), h(A.Button, { variant: 'outline', icon: 'upload', onClick: oldPdf }, T('ملف إصدار أقدم (تجربة)', 'Older-version file (sample)')))),
      mode === 'search' ? h('div', { className: 'ai-row small' }, h('span', { className: 'muted' }, T('جرّب:', 'Try:')), samples.map(function (s) { return h(A.Button, { key: s[0], size: 'sm', variant: 'ghost', onClick: function () { setQ(s[0]); setFirst(s[1]); run(s[0], s[1], false); } }, h('span', { className: 'ai-mono' }, s[0])); })) : null,
      showResult ? h('div', { key: res.n, className: 'enter stack' },
        per && !d && !b ? h(Card, { title: T('شهادات سارية بالرقم ده', 'Valid certificates for this ID') }, st.docs.filter(function (x) { return x.pid === per.id && verifyStatus(x) === 'valid'; }).map(function (x) { return h('button', { key: x.id, type: 'button', className: 'list-row as-btn', onClick: function () { setRes({ q: x.no, n: res.n + 1, direct: true }); } }, h('div', null, h('b', null, P(typeOf(x.type))), h('div', { className: 'ai-mono small muted' }, x.no)), h(A.StatusBadge, { status: 'valid' })); }), h('p', { className: 'small muted', style: { margin: '8px 0 0' } }, T('الرقم القومي نفسه مش بيظهر في النتيجة.', 'The national ID itself is never shown.'))) :
        b ? h('section', { className: 'ai-card vbadge' }, h('div', { className: 'vb-art' }, h(BadgeArt, { field: b.field, size: 130 }), b.issued !== '—' ? h(Plate, { b: b, width: 130 }) : null),
          h('div', null, h(A.VerifyResult, { status: status === 'pending' ? 'notfound' : status, lang: st.lang, record: status !== 'pending' ? { number: b.no, name: P(facility(b.fac).name), type: T('بادج تأهيل ', 'Qualification badge ') + BADGE_FIELDS[b.field].std, program: P(b.scope || facility(b.fac).scope), issued: plateMonth(b.issued) + ' → ' + plateMonth(b.expires) } : null }),
            h('p', { className: 'small', style: { margin: '10px 0 0' } }, h('b', null, b.field === 'DONE' ? 'Qualification programme completed – AIAETAR' : 'Qualification programme completed – aligned with ' + BADGE_FIELDS[b.field].ref)),
            h('p', { className: 'small muted', style: { margin: '4px 0 0' } }, T('البادج علامة تأهيل ومواءمة، ومش شهادة ISO صادرة عن جهة منح معتمدة.', 'The badge is a qualification and alignment mark, not an ISO certificate from an accredited body.')))) :
        h('div', { className: 'grid-2' },
          h('div', { className: 'stack' }, h(A.VerifyResult, { status: status, note: note, lang: st.lang, record: rec }),
            d && (status === 'valid' || status === 'expired') ? h('div', { className: 'ai-row' }, h(A.Button, { variant: 'outline', icon: 'download', onClick: function () { toast(T('في النسخة الفعلية الـ PDF الموقّع بيتحمل', 'In the real system the signed PDF downloads')); } }, T('تنزيل الشهادة', 'Download certificate')), status === 'valid' ? h('a', { className: 'ai-btn ai-btn-outline ai-btn-md', href: li, target: '_blank', rel: 'noopener' }, h(A.Icon, { name: 'linkedin' }), T('إضافة على لينكدإن', 'Add to LinkedIn')) : null) : null,
            status === 'notfound' ? (report === 'sent' ? h(Notice, { tone: 'good', icon: 'circle-check' }, T('وصل البلاغ للمعهد. شكراً.', 'The report reached the institute. Thank you.')) : report ? h('form', { className: 'ai-card', style: { display: 'grid', gap: 10 }, onSubmit: function (e) { e.preventDefault(); st.inbox.unshift({ id: 'in' + (++seq), kind: 'verify', from: txt(report.name || 'زائر', report.name || 'Visitor'), email: report.email, subject: txt('محاولة تحقق: ' + res.q, 'Verification attempt: ' + res.q), body: txt((report.org ? report.org + ' · ' : '') + (report.note || ''), (report.org ? report.org + ' · ' : '') + (report.note || '')), at: now(), status: 'new' }); emit(); setReport('sent'); } },
              h('b', null, T('بلّغ المعهد', 'Report to the institute')), h('input', { className: 'ai-input', placeholder: T('اسمك', 'Your name'), onChange: function (e) { report.name = e.target.value; } }), h('input', { className: 'ai-input', placeholder: T('الجهة', 'Organisation'), onChange: function (e) { report.org = e.target.value; } }), h('input', { className: 'ai-input', type: 'email', placeholder: T('الإيميل', 'Email'), onChange: function (e) { report.email = e.target.value; } }), h('textarea', { className: 'ai-textarea', placeholder: T('ملاحظة', 'Note'), onChange: function (e) { report.note = e.target.value; } }), h(A.Button, { type: 'submit', icon: 'send' }, T('إرسال', 'Send'))) :
              h('div', { className: 'ai-row' }, h(A.Button, { variant: 'outline', icon: 'flag', onClick: function () { setReport({}); } }, T('بلّغ المعهد', 'Report to the institute')))) : null),
          d && status !== 'notfound' && status !== 'revoked' && status !== 'suspended' ? h('div', { className: 'vthumb' }, h('div', { className: 'vt-wm' }, T('نسخة عرض', 'Display copy')), h(CertFor, { doc: Object.assign({}, d, { status: status === 'superseded' ? 'superseded' : d.status }) })) : null)) : null,
      h('p', { className: 'small muted', style: { margin: 0 } }, T('مستند تأهيل / تدريب صادر عن AIAETAR وفق نطاقه المبيّن، ولا يُعد اعتمادًا حكوميًا أو شهادة مطابقة ISO صادرة عن جهة منح شهادات معتمدة.', 'A qualification / training document issued by AIAETAR within its stated scope. It is not a government accreditation or an ISO conformity certificate issued by an accredited certification body.'))));
  }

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
    var fill = [{ kind: 'news', t: 'أخبار المعهد', body: ['إطلاق منصة الشهادات الإلكترونية والتحقق بالـ QR.', 'بادجات التأهيل للمنشآت بصلاحية سنة وصفحة تحقق.', 'دفعات جديدة لبرامج الجودة وسلامة الغذاء.'] }, { kind: 'ad', t: 'برامج الشهر', img: PRG_IMG + 'PRG-DIP-004.jpg' }, { kind: 'stats', t: 'المعهد بالأرقام', rows: [['642', 'متدرب نشط'], ['1,290', 'وثيقة سارية'], ['38', 'منشأة مؤهلة'], ['2,418', 'عملية تحقق هذا الشهر']] }, { kind: 'quote', t: 'كلمة العدد', q: 'الجودة مش شهادة على الحيطة؛ هي طريقة شغل كل يوم.', by: 'د. فرحات · المدير التنفيذي' }, { kind: 'events', t: 'مواعيد الشهر', rows: [['05', 'بداية دفعة سلامة الغذاء'], ['12', 'ورشة المراجعة الداخلية'], ['20', 'يوم مفتوح للمنشآت'], ['28', 'آخر موعد لإرسال مقالات العدد القادم']] }, { kind: 'ad', t: 'دبلوم الجودة والاعتمادية', img: PRG_IMG + 'PRG-DIP-014.jpg' }];
    var fk = 0; function nextFill() { return fill[fk++ % fill.length]; }
    arts.forEach(function (a) { while (pages.length + 1 < a.page) pages.push(nextFill()); pages.push({ kind: 'opener', a: a }); pages.push({ kind: 'text', a: a }); });
    while (pages.length < Math.min(i.pages, 12) - 1) pages.push(nextFill());
    if (pages.length % 2) pages.push({ kind: 'notes' });
    pages.push({ kind: 'back' });
    return pages;
  }
  function pageText(pg) { return pg.kind === 'opener' ? P(pg.a.title) + ' ' + P(pg.a.excerpt) : pg.kind === 'text' ? pg.a.body.join(' ') : pg.kind === 'news' ? pg.t + ' ' + pg.body.join(' ') : pg.kind === 'toc' ? 'المحتويات ' + pg.arts.map(function (a) { return a.title.ar; }).join(' ') : pg.kind === 'ad' ? pg.t : pg.kind === 'quote' ? pg.q : pg.kind === 'stats' || pg.kind === 'events' ? pg.t + ' ' + pg.rows.map(function (r) { return r[1]; }).join(' ') : ''; }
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
    else if (pg.kind === 'stats') body = h('div', { className: 'pg-stats' }, h('h3', null, pg.t), h('div', { className: 'pg-sg' }, pg.rows.map(function (r, k) { return h('div', { key: k }, h('b', { className: 'ai-mono' }, r[0]), h('span', null, r[1])); })));
    else if (pg.kind === 'quote') body = h('div', { className: 'pg-quote' }, h('h3', null, pg.t), h('blockquote', null, '«' + pg.q + '»'), h('span', null, pg.by));
    else if (pg.kind === 'events') body = h('div', { className: 'pg-events' }, h('h3', null, pg.t), pg.rows.map(function (r, k) { return h('div', { key: k, className: 'pg-ev' }, h('b', { className: 'ai-mono' }, r[0]), h('span', null, r[1])); }));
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
        h('bdi', { className: 'rd-pg ai-mono', dir: 'ltr' }, narrow ? nRight : at === 0 ? '1' : (left ? nRight + '–' + nLeft : nRight), ' / ', pages.length),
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

  function RoleHome(p) {
    var st = useStore(), role = p.role, name = P(me());
    var hero = function (sub, acts) { return h('section', { className: 'hero-card enter' }, h('div', { className: 'hero-main' }, h('span', { className: 'hero-eyebrow' }, h('bdi', null, T('الثلاثاء 24 نوفمبر 2026', 'Tuesday 24 November 2026')), ' · ', roleName(role)), h('h1', { className: 'hero-h' }, T('صباح الخير، ', 'Good morning, ') + name), h('p', { className: 'hero-p' }, sub), h('div', { className: 'hero-actions' }, acts.map(function (a) { return h('button', { key: a[2], type: 'button', className: 'hero-btn ' + a[3], onClick: function () { go(a[2]); } }, h(A.Icon, { name: a[0] }), a[1]); })))); };
    if (role === 'it') return h(React.Fragment, null,
      hero(T('دورك إدارة المستخدمين والإعدادات. مفيش وصول لبيانات المتدربين أو الشهادات.', 'Your role manages users and settings, with no access to trainee or certificate data.'), [['user-cog', T('المستخدمون والصلاحيات', 'Users & permissions'), 's-users', 'primary'], ['mail', T('قوالب الإيميل', 'Email templates'), 's-content', 'glass']]),
      h('div', { className: 'kpi-grid' }, [[T('مستخدمين', 'Users'), '9', 'users'], [T('مفعّلين 2FA', 'With 2FA on'), '7 / 9', 'shield-check'], [T('جلسات نشطة', 'Active sessions'), '5', 'monitor'], [T('تنبيهات أمنية الأسبوع ده', 'Security alerts this week'), '2', 'triangle-alert']].map(function (k) { return h('div', { key: k[0], className: 'ai-card mini-kpi' }, h(A.Icon, { name: k[2] }), h('b', { className: 'ai-mono' }, k[1]), h('span', null, k[0])); })),
      h(Card, { title: T('تنبيهات أمنية', 'Security alerts') }, [[T('دخول من جهاز جديد · منى حسن', 'Sign-in from a new device · Mona Hassan'), '2026-11-24 08:12'], [T('تغيير صلاحيات · أ. سامية (بواسطة د. فرحات)', 'Permissions changed · Ms. Samia (by Dr. Farhat)'), '2026-11-21 14:30']].map(function (r, k) { return h('div', { key: k, className: 'list-row' }, h('span', null, r[0]), h('span', { className: 'ai-mono small muted' }, r[1])); }),
        h('p', { className: 'small muted', style: { margin: '10px 0 0' } }, T('2FA إجباري للمدير التنفيذي ومسؤول الشهادات ومدير النظام وأي مفوّض. الصلاحيات الحساسة بيمنحها د. فرحات بس.', '2FA is mandatory for the Chief Executive, the Certificates Officer, the System Administrator and any delegate. Only Dr. Farhat grants sensitive permissions.'))));
    var arts = st.mag.articles, next = st.mag.issues.filter(function (i) { return i.status !== 'published'; })[0], last = st.mag.issues.filter(function (i) { return i.status === 'published'; })[0];
    var waiting = arts.filter(function (a) { return a.status === 'submitted' || a.status === 'review'; }).length;
    return h(React.Fragment, null,
      hero(role === 'editor_chief' ? T('عندك ' + waiting + ' مقال مستني قرارك، والعدد الجاي مجدول ', 'You have ' + waiting + ' article(s) awaiting your decision; the next issue is scheduled for ') + (next ? next.publishAt : '—') + '.' : T('جهّز العدد الجاي وابعته لرئيس التحرير.', 'Prepare the next issue and send it to the editor-in-chief.'), [['newspaper', T('المجلة', 'Magazine'), 's-magazine', 'primary'], ['plus', T('عدد جديد', 'New issue'), 'mag-ed-new', 'glass'], ['globe', T('الصفحة العامة', 'Public page'), 'mag', 'glass']]),
      h('div', { className: 'kpi-grid' }, [[T('مقالات مستنية', 'Articles waiting'), String(waiting), 'file-pen'], [T('مشتركين', 'Subscribers'), st.mag.subs.total.toLocaleString('en-US'), 'mail'], [T('مشاهدات آخر عدد', 'Last issue views'), last.views.toLocaleString('en-US'), 'eye'], [T('تحميلات آخر عدد', 'Last issue downloads'), String(last.downloads), 'download']].map(function (k) { return h('div', { key: k[0], className: 'ai-card mini-kpi' }, h(A.Icon, { name: k[2] }), h('b', { className: 'ai-mono' }, k[1]), h('span', null, k[0])); })),
      h('div', { className: 'grid-2' }, next ? h(Card, { title: T('العدد الجاي', 'Next issue') }, h('div', { className: 'ai-row', style: { alignItems: 'flex-start', gap: 16 } }, h('div', { style: { width: 140 } }, h(MagCover, { issue: next, small: true })), h('div', { className: 'stack' }, h('b', null, issueLabel(next)), h('span', null, P(next.title)), h('span', { className: 'ai-badge ai-badge-pending' }, T('مجدول ', 'Scheduled ') + next.publishAt), linkBtn(T('فتح العدد', 'Open issue'), 'mag-ed-' + next.id, 'outline', 'pencil')))) : null,
        h(Card, { title: T('آخر الإرسالات', 'Latest submissions') }, arts.filter(function (a) { return a.track && ['submitted', 'review', 'changes', 'accepted'].indexOf(a.status) !== -1; }).slice(0, 5).map(function (a) { return h('div', { key: a.id, className: 'list-row' }, h('div', null, h('b', null, P(a.title)), h('div', { className: 'small muted ai-mono' }, a.track)), h('span', { className: 'ai-badge ai-badge-' + MAG_STAT[a.status][2] }, T(MAG_STAT[a.status][0], MAG_STAT[a.status][1]))); }))));
  }
  // ───────────────────────── app ─────────────────────────

  function App() {
    var route = useRoute();
    var st = useStore();
    var t = useState(null); setToastRef = t[1];
    var view, active = 'home';
    var allowed = st.perms[st.role];
    function guard(id, el) { return allowed.indexOf(id) !== -1 ? el : h(NoAccess); }
    if (route === 'login') view = h(Login);
    else if (route === 'logout') view = h(Logout);
    else if (route === 'verify') view = h(Verify, { key: 'v' + st.lang });
    else if (route === 'mag') view = h(MagHome, { key: st.lang });
    else if (route === 'mag-issues') view = h(MagIssues, { key: st.lang });
    else if (route === 'mag-submit') view = h(MagSubmit, { key: st.lang });
    else if (route.indexOf('mag-issue-') === 0) view = h(MagIssue, { key: route + st.lang, id: route.slice(10) });
    else if (route.indexOf('mag-art-') === 0) view = h(MagArticle, { key: route + st.lang, slug: route.slice(8) });
    else if (route.indexOf('mag-read-') === 0) view = h(MagReader, { key: route.split('?')[0] + st.lang, id: route.slice(9).split('?')[0].split('&')[0] });
    else if (route === 'pay' || route.indexOf('pay-') === 0) view = h(PayPublic, { key: route + st.lang, id: route.slice(4) });
    else {
      if (route === 'home') view = h(Home);
      else if (route === 'issue') { active = 'certificates'; view = h(Issue, { key: st.role }); }
      else if (route === 'bulk') { active = 'certificates'; view = h(Bulk); }
      else if (route.indexOf('doc-') === 0) { active = 'certificates'; view = guard('certificates', h(DocDetail, { key: route, id: route.slice(4) })); }
      else if (route.indexOf('tr-') === 0) { active = 'individuals'; view = guard('individuals', h(Transcript, { key: route, id: route.slice(3) })); }
      else if (route.indexOf('suspend-') === 0) { active = 'certificates'; view = guard('certificates', h(ActionPage, { key: route, mode: 'suspend', docId: route.slice(8) })); }
      else if (route.indexOf('mag-ed-') === 0) { active = 'magazine'; view = guard('magazine', h(IssueEditor, { key: route + st.lang, id: route.slice(7) })); }
      else if (route === 'badge-new') { active = 'badges'; view = guard('badges', h(BadgeNew, { key: st.lang })); }
      else if (route.indexOf('badge-') === 0) { active = 'badges'; view = guard('badges', h(BadgeDetail, { key: route, id: route.slice(6) })); }
      else if (route.indexOf('revoke-') === 0) { active = 'certificates'; view = guard('certificates', h(ActionPage, { key: route, mode: 'revoke', docId: route.slice(7) })); }
      else if (route.indexOf('replace-') === 0) { active = 'certificates'; view = guard('certificates', h(ActionPage, { key: route + st.lang, mode: 'replace', docId: route.slice(8) })); }
      else if (/^(new|edit|rec)-/.test(route)) {
        var kind = route.slice(0, route.indexOf('-')), rest = route.slice(kind.length + 1), cut = rest.indexOf('-'), sid = cut === -1 ? rest : rest.slice(0, cut), rid = cut === -1 ? null : rest.slice(cut + 1);
        active = sid;
        var okSec = SECTION_META[sid] || sid === 'users';
        view = !okSec ? h(NoAccess) : sid === 'programs' ? guard(sid, kind === 'rec' ? h(ProgramPage, { key: route, code: rid }) : h(ProgramForm, { key: route + st.lang, code: kind === 'edit' ? rid : null }))
          : guard(sid, kind === 'rec' ? (/^(individuals|trainers|users)$/.test(sid) ? h(ProfilePage, { key: route, id: sid, rowId: rid }) : h(RecordPage, { key: route, id: sid, rowId: rid })) : h(FormPage, { key: route + st.lang, id: sid, rowId: kind === 'edit' ? rid : null }));
      }
      else if (route.indexOf('s-') === 0) {
        var id = route.slice(2); active = id;
        var map = { certificates: Certificates, reports: Reports, users: Users, approvals: Approvals, badges: Badges, inbox: Inbox, magazine: MagazineAdmin, content: ContentAdmin };
        view = guard(id, map[id] ? h(map[id]) : SECTION_META[id] ? h(Section, { key: id, id: id }) : h(NoAccess));
      } else view = h(Home);
      view = h(Shell, { active: active, title: active === 'home' ? T('الرئيسية', 'Home') : sectionName(active) }, view);
    }
    return h(React.Fragment, null, view, h(DevPanel), t[0] ? h('div', { className: 'toast', role: 'status' }, h(A.Icon, { name: 'circle-check' }), t[0]) : null);
  }

  ReactDOM.createRoot(document.getElementById('app')).render(h(App));
})();

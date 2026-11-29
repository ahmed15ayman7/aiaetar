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


  // ───────────────────────── scope v2: approvals, step-up, payments, badges, inbox ─────────────────────────
  function addDays(ymd, n) { var d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function addMonths(ymd, m) { var p = String(ymd).split('-'), y = +p[0], mo = +p[1] - 1 + m; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return y + '-' + pad(mo + 1, 2) + (p[2] ? '-' + p[2] : ''); }
  var MON_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function plateMonth(ym) { if (!ym || ym === '—') return '—'; var p = ym.split('-'); return MON_EN[+p[1] - 1] + ' ' + p[0]; }
  function isDelegate() { var dg = store.delegation; return !!(dg && dg.active && dg.to === store.role); }
  function canApprove() { return !!CAN_APPROVE[store.role] || isDelegate(); }
  function payer(x) { return x.pid ? P(person(x.pid).name) : P(x.name); }
  function money(n) { return Number(n || 0).toLocaleString('en-US') + T(' ج.م', ' EGP'); }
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
      h('text', { x: 100, y: 76, textAnchor: 'middle', fill: lg, fontSize: 11, fontWeight: 700, letterSpacing: 2, fontFamily: 'Montserrat, sans-serif' }, 'AIAETAR'),
      h('text', { x: 100, y: 112, textAnchor: 'middle', fill: '#fff', fontSize: big, fontWeight: 800, fontFamily: 'Montserrat, sans-serif' }, f.std),
      h('text', { x: 100, y: 132, textAnchor: 'middle', fill: lg, fontSize: 9, fontWeight: 600, letterSpacing: 1.5, fontFamily: 'Montserrat, sans-serif' }, p.field === 'DONE' ? 'QUALIFICATION' : 'QUALIFIED'),
      h('path', { d: 'M18 170 L182 170 L172 184 L182 198 L18 198 L28 184 Z', fill: gold }), h('path', { d: 'M30 172 L170 172 L170 196 L30 196 Z', fill: lg }),
      h('text', { x: 100, y: 188, textAnchor: 'middle', fill: '#0c1a33', fontSize: 9.6, fontWeight: 800, letterSpacing: 1, fontFamily: 'Montserrat, sans-serif' }, 'QUALIFIED THROUGH AIAETAR'));
  }
  function Plate(p) { return h('div', { className: 'plate', style: { width: p.width ? p.width * 0.62 : undefined } }, 'ISSUED ' + plateMonth(p.b.issued) + ' · VALID TO ' + plateMonth(p.b.expires)); }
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
          h('div', null, h('b', null, P(facility(b.fac).name)), h('div', { className: 'small muted' }, P(fl), ' · ', h('bdi', null, fl.std)), h('div', { className: 'ai-mono small' }, b.no),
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


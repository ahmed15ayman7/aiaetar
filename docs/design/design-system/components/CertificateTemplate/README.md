# CertificateTemplate

The approved institute certificate, built on the certificate package «حزمة نماذج الشهادات المعتمدة» (the source of truth for wording). One A4 landscape template serves every model: diagonal metallic bands in gold and navy at the corners, a white card with a gold metallic rule and navy hairline, the three logos (NQI/EOS, the AIAETAR seal, Oxford College of Economics), the eyebrow and title in Amiri with a gold rule beneath, the holder's name in gold, the body lines, a details strip, an optional institutional note, and the footer: a real QR, the number and issue date, and two signatures with the stamp place.

**Props**
- `family`: `'institution'` (navy band leads) or `'individual'` (gold band leads).
- `eyebrow` the model line, e.g. «نموذج شهادات الأفراد (03) • …» · `title` · `statement` the opening line · `name` the holder (never prefixed «مثال:»).
- `lines`: an array; each item is a string or React node (normal line), or `{ text, strong: true }` for the emphasized programme line. Use `<b>` inside a node for navy bold words.
- `cells`: `{ label, value, mono? }[]` for the details strip; an array `value` renders as code chips (ISO references).
- `note`: institutional disclaimer (institution models only).
- `idLabel` (رقم الشهادة / رقم التسجيل / رقم الدبلومة / رقم قيد المراجع / رقم الزمالة) · `number` (`AIAETAR-{MODEL}-{NNN}`) · `issued` · `verifyUrl` or `verifyCode`.
- `signs`: two `[title, subtitle]` pairs; the second carries the stamp place.
- `logoSrc` the seal (also the watermark and the QR centre) · `partners`: `[{ src, alt, label }, { src, alt, label }]` · `patternSrc` the guilloche.
- `watermark`: `'low' | 'mid' | 'high'` (default `mid`) · `guides: false` hides the signature and stamp placeholders · `status`: `revoked` overprints «ملغاة», `superseded` «مستبدلة», `draft` «مسودة».

**The six approved models** (of the 32 in the package): `INST` تأهيل مؤسسي وإعداد فني, `OPS` الجاهزية التشغيلية وHACCP (institutions); `DIP` الدبلومة المهنية, `AUD` تأهيل مراجع نظم إدارة (ISO), `TRN` إتمام برنامج تدريبي متخصص, `FEL` اعتماد مهني وزمالة استشارية (individuals).

Site colors only: navy `#0c2c59` and the gold family. The template always prints on paper colors, whatever the theme. Do not fork a design per model; change the content props.

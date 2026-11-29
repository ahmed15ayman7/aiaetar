# Button

Triggers an action; the label says exactly what happens («إصدار الشهادة»، «تصدير Excel»).

**Use** `primary` (gold `accent` with `on-accent`) for the single main action of a view, `navy` for strong secondary actions such as «حفظ كمسودة», `outline` for toolbar actions (export, filter), `ghost` for cancel, `danger` for revoke or replace.

**Props:** `variant` primary | navy | outline | ghost | danger · `size` sm (28px) | md (32px) | lg (36px), heights from the codebase `button.tsx` · `icon` a Lucide name · `children` the Arabic label · any native button prop.

- Do keep one `primary` per view.
- Don't put white text on gold; don't use `danger` for anything that is not destructive.

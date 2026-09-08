# Accessibility Review and Remediation — Votium Web

> Level of review: WCAG 2.2 AA minimum, applied as an ongoing development requirement.
> This plan covers only what actually exists today. The voting flow is not implemented, so §7 defines requirements for when it is built.

---

## 1. Objective and Scope

### Objective

Determine whether the currently implemented frontend meets the expected accessibility requirements and define a concrete strategy for:

- Fixing accessibility issues in the current implementation.
- Preventing regressions.
- Making accessibility part of every future view/feature task instead of a final audit.
- Guaranteeing strong accessibility in the future voting process.

### What was reviewed

- `docs/DESIGN_SYSTEM.md` and `docs/ARCHITECTURE.md` (documentation coverage).
- All routed pages: auth (login, recover, MFA), voter portal, management portal, error pages, and dev showcase pages.
- The two application layouts (`VoterLayout`, `ManagementLayout`) and their navigation.
- Every reusable component in `src/shared/components/ui/` (button, inputs, selects, searchable select, checkboxes, radios, file input, modal, confirm dialog, alert, note, badge, empty state, toasts, tooltip, pagination, spinner, skeleton, field).
- Shared hooks (`useFocusTrap`, `useClickOutside`, `useReducedMotion`), `index.html`, `index.css` tokens, and lint/build configuration.

### Current state

Most business pages are functional placeholders (`PagePlaceholder`). The real implemented surfaces are: the auth flows, the layouts/navigation, and the complete reusable component foundation. Accessibility work therefore concentrates on shared infrastructure and reusable components, which is exactly where it has the most leverage.

---

## 2. Documentation Review

### What `docs/DESIGN_SYSTEM.md` already documents

It defines accessibility principles and a WCAG AA minimum goal:

- **§1.5** Accessibility from the start; WCAG AA minimum.
- **§4.5 / §20.5** Color must never be the only state indicator; combine text + icon + color.
- **§19.3** 44×44 px touch targets for important controls (buttons, checkboxes, radios, voting actions, icon buttons, navigation).
- **§20.1** Contrast requirements (no numerical verification process defined).
- **§20.2** Keyboard navigation focus areas (forms, modals, menus, dropdowns, tables, navigation).
- **§20.3** Visible focus; no `outline: none` without an accessible alternative.
- **§20.4** Semantic HTML (button/a/labels/hierarchical headings; no `div` replacing native controls).
- **§22** Component checklist includes "Is it keyboard accessible?" and state/variant completeness.
- **§23** Reduced-motion preference support.
- **§17** Voter portal: clarity, error prevention, confirmations, explicit feedback.

### What `docs/ARCHITECTURE.md` already documents

- **Forms section** shows the `Label + Input + aria-invalid + error` pattern (one example, cites DESIGN_SYSTEM §11.1).
- **Testing section** plans Jest + React Testing Library, but contains no accessibility testing guidance.

### Missing or insufficient documentation

The docs are strong on **principles and tokens** but weak on **operational interaction requirements**. Missing entirely or underspecified:

| Gap                                                                                                                                                    | Where it belongs                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Skip links ("skip to main content")                                                                                                                    | DESIGN_SYSTEM §20                                    |
| Landmarks (`header`/`nav`/`main`) and one-main-per-page rule                                                                                           | DESIGN_SYSTEM §20                                    |
| Heading hierarchy rule (one `h1` per page, no level skipping)                                                                                          | DESIGN_SYSTEM §20                                    |
| Focus management: focus on route change, initial focus in dialogs, focus restoration, focus after validation errors                                    | DESIGN_SYSTEM §20                                    |
| Focus indicator minimum (WCAG 2.2, 2.4.11: ≥2px change and ≥3:1)                                                                                       | DESIGN_SYSTEM §20                                    |
| ARIA governance ("native semantic HTML first; ARIA only when no native equivalent") and `aria-live` policy (when polite/assertive is genuinely needed) | DESIGN_SYSTEM §20                                    |
| Accessible dialogs/confirmations requirements (labelling, trap, Escape, restoration) — §13 lists these as considerations, not requirements             | DESIGN_SYSTEM §20                                    |
| Accessible validation: `aria-describedby` + `role="alert"` on errors; announce dynamic validation                                                      | DESIGN_SYSTEM §20                                    |
| Contrast **verification** process for tokens (design tokens exist but their AA compliance is not documented as verified)                               | DESIGN_SYSTEM §20                                    |
| Specific voting-process accessibility requirements                                                                                                     | DESIGN_SYSTEM §17/§20                                |
| Accessibility **verification step in the development workflow** (per-feature checklist, lint rules, testing)                                           | ARCHITECTURE.md "How to Add a New Feature" + Testing |

**Conclusion:** accessibility is documented at the principle level but is not yet an enforceable development requirement. The plan is therefore: expand §20 in `DESIGN_SYSTEM.md` (single authoritative chapter, no new file needed) and add the verification step to `ARCHITECTURE.md`.

---

## 3. Current Accessibility Findings

Findings are based on code and token analysis. Contrast figures computed from `src/index.css` tokens against WCAG AA.

### 3.1 Compliant areas (verified)

- **Form labels/errors:** `Input`, `Select`, `Textarea`, `PasswordInput`, `FileInput` use visible `<label htmlFor>`, `aria-invalid`, `aria-required`, and `aria-describedby` pointing to the helper/error; errors render with `role="alert"` next to the field.
- **Modal/ConfirmDialog:** built on native `<dialog>` + `showModal()`, with `aria-modal`, `aria-labelledby`, `aria-describedby`, a focus trap (`useFocusTrap`), Escape-to-close (`cancel` event), and focus restoration to the trigger.
- **SearchableSelect:** proper `combobox`+`listbox`+`option` pattern, `aria-expanded`/`aria-controls`/`aria-activedescendant`, and Arrow/Home/End/Enter/Escape key handling. (One defect, see 3.3.)
- **Loading states:** `AuthGuard`, `LazilyLoaded`, `SessionRestorer` use `role="status"` + `aria-live="polite"`.
- **Checkbox/Radio:** wrapped in a label providing a ≥44 px hit area; `aria-invalid` wired.
- **Pagination:** `aria-current="page"`, labelled prev/next buttons, polite live status, 44 px targets. (One contrast defect, see 3.3.)
- **Reduced motion:** global `prefers-reduced-motion` CSS override plus a `useReducedMotion` hook in `Spinner`.
- **Layout landmarks:** both layouts include `<header>`, `<nav aria-label>`, and `<main>`.
- **Zoom/reflow:** viewport meta allows zoom; no `user-scalable=no`.
- **Color–state rule:** no component communicates state by color alone (icons/text accompany semantic colors).

### 3.2 Issues that need correction

**A. Keyboard navigation and focus (infrastructure)**

1. **No skip links.** Neither layout provides a "Skip to main content" link; keyboard users tab through the full header/nav on every page.
2. **No focus management on route change.** After navigation, focus is not moved to the page heading/main; with lazy-loaded routes the previously focused element is removed and focus falls back to `<body>`.
3. **No `document.title` updates.** `index.html` hardcodes `votium-web`; every route announces the same screen-reader context.
4. **Public/auth/error pages have no `<main>` landmark** (`ManagementLoginPage`, `VoterLoginPage`, `ManagementRecoverPage`, `VoterRecoverPage`, `NotFoundPage`, `ErrorBoundaryPage` render plain `div`s).
5. **Nav links have no styled focus indicator and no `aria-current="page"`** for the active route in `ManagementSidebar` and `VoterLayout`; they rely on the default browser outline and hover color only.

**B. Reusable components (contrast)** 6. **Destructive button fails AA.** `Button variant="destructive"` = white text on `bg-error-500` (`#ef4444`) → **3.76:1**, below 4.5:1 for normal text (`button.tsx:27`). 7. **Muted text fails AA.** `text-neutral-500` (`#787e87`) = **4.09:1 on white** and **3.82:1 on `neutral-50`** — below 4.5:1. Used for: Logout buttons (both layouts), Modal description, Pagination status text, `LoadingFallback`, `EmptyState` description, `Field`/`Input` helper text. 8. **Placeholder fails AA.** `placeholder:text-neutral-400` (`#9ea2a9`) = **2.56:1**. Needs at least `neutral-600` (5.87:1) to pass. 9. **Input focus ring is too weak.** Form fields use `focus-visible:ring-primary-500/30` (~2.5:1 at 2px) relying on a 1px border color change as the main indicator — insufficient for WCAG 2.2 2.4.11 (indicator change must be ≥2px or ≥3:1). Applies to `Input`, `Select`, `Textarea`, `PasswordInput`, `Checkbox`, `RadioGroup`, `SearchableSelect`, `FileInput`.

**C. Reusable components (ARIA/semantics)** 10. **Spinner contradicting roles.** `Spinner` renders `role="status"` **and** `aria-hidden="true"` simultaneously — hidden from assistive tech while claiming a status role (`spinner.tsx:20-21`). 11. **SearchableSelect listbox unnamed when a label exists.** `aria-labelledby={label ? undefined : inputId}` gives the listbox no accessible name exactly when the caller passes a label (`searchable-select.tsx:213`). 12. **Modal redundant `role="dialog"` on native `<dialog>`** (implicit role already `dialog`). Benign but redundant (`modal.tsx:86`). 13. **UserMenu dropdown is a non-semantic popup:** no `aria-expanded`, no Escape handling, mouse-hover dependent, overlay close only by pointer. Content is informational so low risk, but it does not follow a recognisable pattern.

**D. Interaction target size** 14. **Small controls below the project's own 44 px guideline** (§19.3): `Button` size `sm`/icon-only `sm` (36px), Modal close button (36px), Password visibility toggle (~32px), Alert dismiss button (`p-1`, ~24px). All exceed the WCAG 2.5.8 minimum (24px) but violate the documented product guideline; decision required (see §4).

**E. Forms and auth flows** 15. **Recover pages use raw, non-standard forms.** `VoterRecoverPage` / `ManagementRecoverPage` use implicit-label raw `<input>` markup with no `required`, no validation, no error handling, and a no-op submit — inconsistent with the accessible pattern used by `LoginForm`. 16. **MFA form error not announced.** `MfaVerification` shows the error as a plain `<p>` with no `role="alert"`, and the input has no `aria-invalid`/`aria-describedby`. 17. **Field markup duplicated.** The label/helper/error block is copy-pasted across `Input`, `Select`, `Textarea`, `PasswordInput`, `FileInput` (`Field` exists but is unused by them) — a structural risk that a11y fixes diverge between controls.

**F. Dynamic content** 18. **Toast announcements rely solely on sonner defaults.** `notify` (sonner) is the only feedback for many actions; no SR verification has been done, and no inline fallback guarantees non-visual feedback for state changes. Design System §14.2 already says toasts must not be the only channel for critical info.

### 3.3 Areas that could not be fully verified

- **Dark mode:** documented (`.dark` class strategy) but not implemented — `body` is hardcoded `bg-white` and components have no `dark:` variants. Contrast in dark mode is not verifiable and is out of current scope.
- **Actual rendered behavior** (focus visibility in-browser, dialog focus behaviour, toast announcements) requires browser + assistive-technology testing; the findings above are from static analysis and token computation.
- **Sonner accessible announcement behaviour** depends on the library; needs a manual screen reader check.

---

## 4. Remediation Strategy

Prioritise shared infrastructure and reusable components before individual views.

### Priority 1 — core infrastructure (blocks AA)

| Fix                                   | Location                                                                                                                                                                                                  | Change                                                                                                                                                                             |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Skip links**                        | New shared `SkipLink` component; used in `VoterLayout` + `ManagementLayout`                                                                                                                               | Visually hidden link that appears on focus and targets `#main-content`; add `id="main-content" tabIndex={-1}` to both `<main>` elements.                                           |
| **Focus + title on route navigation** | New shared `Page`/`usePage` helper (sets `document.title`, moves focus to the page `<h1>`) used by both layouts                                                                                           | Focus the heading after lazy content loads and on route change; update `document.title` per route. Also add a shared `ScrollRestoration`/scroll-to-top behavior where appropriate. |
| **`<main>` on public/error pages**    | New shared `CenteredPage` (or `PublicLayout`) wrapper; adopt in the 6 auth/error pages                                                                                                                    | Wrap each page in a `<main>` landmark.                                                                                                                                             |
| **Destructive button contrast**       | `ui/button.tsx`                                                                                                                                                                                           | `destructive: 'bg-error-600 text-white ...'` (`#dc2626`, 4.83:1).                                                                                                                  |
| **Muted text contrast**               | Both layouts, `ui/modal.tsx`, `ui/pagination.tsx`, `ui/empty-state.tsx`, `ui/field.tsx`, input/select/textarea/password helper and `placeholder`, `LoadingFallback`, `SessionRestorer`, `PagePlaceholder` | Replace `text-neutral-500`/`placeholder:text-neutral-400` with `text-neutral-600`/`placeholder:text-neutral-600` (or introduce a dedicated AA-muted token).                        |
| **Input focus indicator**             | `ui/input.tsx`, `select.tsx`, `textarea.tsx`, `password-input.tsx`, `checkbox.tsx`, `radio-group.tsx`, `searchable-select.tsx`, `file-input.tsx`                                                          | Use a solid `ring-primary-500` (or 2px border change) for `focus-visible` so the indicator meets ≥3:1 and ≥2px thickness.                                                          |
| **Spinner roles**                     | `ui/spinner.tsx`                                                                                                                                                                                          | Remove `role="status"`, keep `aria-hidden="true"` (busy state is conveyed by `aria-busy` on the surrounding control); if ever used standalone, expose a labelled status instead.   |

### Priority 2 — reusable components and interaction polish

| Fix                          | Location                                                                       | Change                                                                                                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Listbox accessible name**  | `ui/searchable-select.tsx`                                                     | Give the label an `id` and always reference it (or the combobox input) in `aria-labelledby` on the `listbox`.                                                                                                                           |
| **Listbox scroll into view** | `ui/searchable-select.tsx`                                                     | Scroll the active option into view when navigating with the keyboard.                                                                                                                                                                   |
| **Modal semantics**          | `ui/modal.tsx`                                                                 | Remove redundant `role="dialog"` (native element provides it); keep labelling/trap/Escape; prefer initial focus on the dialog panel/title heading instead of the close button.                                                          |
| **Nav active state + focus** | `ManagementSidebar.tsx`, `VoterLayout.tsx`                                     | Add `aria-current="page"` on the active link and an explicit `focus-visible` style on links.                                                                                                                                            |
| **UserMenu dropdown**        | `layouts/UserMenu.tsx`                                                         | Add `aria-expanded` on the trigger, Escape-to-close, and close when focus leaves (or replace with static info).                                                                                                                         |
| **Field structure**          | `ui/field.tsx` + form controls                                                 | Refactor `Input`/`Select`/`Textarea`/`PasswordInput`/`FileInput` onto a shared internal Field wrapper so label/helper/error/announcement behaviour lives in one place.                                                                  |
| **Target sizes**             | `ui/modal.tsx` (close), `ui/alert.tsx` (dismiss), `ui/button.tsx` (sm/icon-sm) | Decision: either enlarge to 44px (recommended for modal close, which is a frequent control) or explicitly accept <44px for dense/inline contexts (they meet the 24px WCAG 2.5.8 minimum). Document the decision in DESIGN_SYSTEM §19.3. |

### Priority 3 — auth flows

| Fix               | Location                                                                                                      | Change                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Recover forms** | `pages/auth/VoterRecoverPage.tsx`, `ManagementRecoverPage.tsx` (or a shared `RecoverForm` in the auth module) | Rebuild with the shared `Input` component, a zod schema, inline validation, and success/error feedback consistent with `LoginForm`. |
| **MFA form**      | `shared/components/auth/MfaVerification.tsx`                                                                  | Use the shared input pattern: explicit label/`id`, `aria-invalid`, `aria-describedby`, error with `role="alert"`.                   |

### Low priority

- Dev showcase dead links (`DesignTokensPage` uses `<a href="#">`).
- `PagePlaceholder` fixed `id="page-title"` — generate the id (collision risk if reused).
- `Spinner` in showcase used standalone — covered by Priority 1 spinner fix.

---

## 5. Accessibility Documentation Strategy

### No new documentation file

The existing structure already provides the right homes; a separate `ACCESSIBILITY.md` would fragment the rules. Two updates:

**1. `docs/DESIGN_SYSTEM.md` — expand §20 "Accessibility" (the single authoritative chapter).**

Add concise subsections covering:

- Skip links (target `#main-content`, visible on focus).
- Landmarks (`header`, `nav`, `main` — exactly one `<main>` per page) and heading hierarchy (one `h1` per page, no skipped levels).
- Focus management: focus the page heading on route change; dialog initial focus, focus trap, Escape, and focus restoration; move focus to the first invalid field on validation failure.
- Focus indicator requirement: visible on keyboard focus, change ≥2px and ≥3:1 (WCAG 2.2 2.4.11).
- ARIA governance: native semantic HTML first; ARIA only for custom widgets; include `aria-invalid`/`aria-describedby`/`role="alert"` for form errors.
- `aria-live` policy: use `role="status"`/`aria-live="polite"` only where a dynamic change is genuinely important (loading, flag these states). Do not announce every render.
- Contrast verification: token pairs must be WCAG AA verified (≥4.5:1 text, ≥3:1 UI components); the neutral-50/500, placeholder-400, and error-500/white combos currently fail and their tokens must not be reused for text.
- Voting-process accessibility requirements (see §7) — short subsection, referenced from §17.

**2. `docs/ARCHITECTURE.md` — bind accessibility into the workflow.**

- Extend **"How to Add a New Feature"** (step 13) to include: "Verify accessibility per the DESIGN_SYSTEM §20 checklist — `npm run lint` (jsx-a11y), keyboard pass, and screen-reader spot check."
- Add a short **"Accessibility Verification"** note in the **Testing** section: reusable components carry their label/error/role assertions in component tests, and a11y lint runs in CI once CI exists.

---

## 6. Accessibility Checklist for Development

Apply to every new view or feature while implementing (not after). Keep it in DESIGN_SYSTEM §20.

**Per view/feature — before marking done:**

1. Semantic structure — exactly one `<main>`; regions use `header`/`nav`/`footer`; one `h1`; no skipped heading levels.
2. Keyboard — every interactive element is reachable via Tab and operable with Enter/Space/arrows/Alt+Down/Escape as appropriate; logic focus order; no dead ends or traps.
3. Visible focus — focus indicator visible and meeting ≥3:1; never removed.
4. Names/labels — every control has a visible, programmatically-associated label (`htmlFor`/`aria-label`); icon-only controls have `aria-label`; links have meaningful text.
5. Forms — errors appear next to the field, linked with `aria-describedby` and announced (`role="alert"`); the first invalid field receives focus.
6. Dynamic content — loading/errors/success/status use `role="status"` or `role="alert"` only where genuinely needed; no over-announcing.
7. Dialogs — if added: labelled, trapped, Escape-closes, restores focus.
8. Contrast — no `neutral-400/500` text on light backgrounds; tokens come from the defined scale; verify with the token contrast table in §20.
9. Targets — primary interactive controls ≥44px (or documented exception) and ≥24px minimum.
10. Responsive — usable at 320px and with 200% zoom without losing information or overlapping controls.

---

## 7. Voting Process Accessibility Requirements

Not implemented yet (`VoterProcessPage` and related views are placeholders). Define these requirements now so the feature task implements them from the start (**do not design new UI; only the requirements below**):

- **Steps:** each step (select candidate → review → confirm → submit) is a single clear question; every step has a descriptive `h1`.
- **Selection:** candidate selection uses native radio-group semantics (one tab stop per group, arrow keys between options, `aria-checked`/name-announced states via native inputs); selection state is announced and never conveyed by color alone.
- **Focus:** logical progression through steps; after confirmation, focus moves to the confirmation/result heading; the back button behavior is explicit; no focus traps.
- **Confirmation:** the final submission requires an explicit confirmation step that restates the selection in text; confirm/cancel are clearly labelled (>44px targets); the confirm action is announced (`role="alert"` or an assertive status) and errors before submission are `role="alert"`.
- **Progress:** progress is announced once per step change (`aria-live="polite"`), not per animation; skeleton/loading states are `role="status"`; processing state prevents double submission (already designed in §16.6).
- **Errors/feedback:** validation errors are inline, associated with the field, and focus moves to the first invalid field; timeouts or expired sessions are announced with a clear recovery action.
- **Results/feedback after voting:** the "vote recorded" state is communicated in text immediately and does not depend on transient toasts; results overview uses semantic tables for screen-reader consumption.
- **Design System §17 constraints** apply: low density, clear language, error prevention, explicit feedback — the voting UI must never require mouse-only gestures or hover-only cues.

---

## 8. Verification Strategy

The repo has no test runner installed yet (Jest/RTL are planned in ARCHITECTURE.md) and no a11y tooling. Keep verification proportional:

- **Tooling (recommended, no new runtime deps):**
  - Add `eslint-plugin-jsx-a11y` (dev dependency only) with the recommended config in `eslint.config.js` — catches missing labels, roles, and obvious ARIA mistakes on every `npm run lint`.
  - Optional: `axe-core` ad-hoc scan in browser DevTools during development; do not add a runtime loader dependency.
- **During remediation:** after each Priority-1/Priority-2 fix, do a manual keyboard pass of the affected surface (Tab/Shift+Tab/Enter/Escape, focus visibility) and re-verify contrast against the token table.
- **Reusable components:** each fixed component is verified in the `ComponentsShowcasePage` (its purpose is exactly that). Once Jest+RTL exist, add component tests asserting label association, `aria-invalid`/`aria-describedby` wiring, and `role` overrides.
- **Future features:** every functional task runs the §6 checklist, `npm run lint` (with jsx-a11y), and a keyboard pass before completion.
- **Screen readers:** spot-check the critical flows — login/MFA/recover, dialogs, toasts, and the eventual voting flow — with at least one SR (NVDA/VoiceOver). This cannot be automated.

---

## 9. File-by-File Changes

Only changes that follow from verified findings.

| Path                                                  | Action            | Issue → Correction                                                                                                 |
| ----------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| `docs/DESIGN_SYSTEM.md`                               | Modify            | Expand §20 with §5 items (skip links, landmarks, focus, aria-live, contrast verification, checklist, voting a11y). |
| `docs/ARCHITECTURE.md`                                | Modify            | Add accessibility step to "How to Add a New Feature" + Testing note (jsx-a11y, component tests).                   |
| `src/shared/components/layouts/VoterLayout.tsx`       | Modify            | Skip link + `id="main-content"`, route focus/title hook, `aria-current`, Logout contrast, focus style for nav.     |
| `src/shared/components/layouts/ManagementLayout.tsx`  | Modify            | Same as above.                                                                                                     |
| `src/shared/components/layouts/ManagementSidebar.tsx` | Modify            | `aria-current="page"`, focus-visible link style.                                                                   |
| `src/shared/components/layouts/UserMenu.tsx`          | Modify            | `aria-expanded`, Escape close (low priority).                                                                      |
| `src/shared/components/PagePlaceholder.tsx`           | Modify            | Generated `id` (collision risk).                                                                                   |
| `src/shared/components/ui/button.tsx`                 | Modify            | Destructive → `bg-error-600` (4.83:1).                                                                             |
| `src/shared/components/ui/spinner.tsx`                | Modify            | Remove contradictory `role="status"` + `aria-hidden`.                                                              |
| `src/shared/components/ui/input.tsx`                  | Modify            | Solid ring focus, `text-neutral-600` helper, `placeholder-neutral-600`.                                            |
| `src/shared/components/ui/select.tsx`                 | Modify            | Same focus/contrast fixes.                                                                                         |
| `src/shared/components/ui/textarea.tsx`               | Modify            | Same focus/contrast fixes.                                                                                         |
| `src/shared/components/ui/password-input.tsx`         | Modify            | Same focus/contrast fixes.                                                                                         |
| `src/shared/components/ui/checkbox.tsx`               | Modify            | Solid ring focus.                                                                                                  |
| `src/shared/components/ui/radio-group.tsx`            | Modify            | Solid ring focus.                                                                                                  |
| `src/shared/components/ui/file-input.tsx`             | Modify            | Solid focus-within ring.                                                                                           |
| `src/shared/components/ui/searchable-select.tsx`      | Modify            | Listbox `aria-labelledby`, active-option scroll, focus ring.                                                       |
| `src/shared/components/ui/modal.tsx`                  | Modify            | Remove redundant `role="dialog"`; evaluate initial focus; close button 44px.                                       |
| `src/shared/components/ui/alert.tsx`                  | Modify            | Dismiss button target size.                                                                                        |
| `src/shared/components/ui/pagination.tsx`             | Modify            | Status text `neutral-600` (current `neutral-500` fails on app bg).                                                 |
| `src/shared/components/ui/empty-state.tsx`            | Modify            | Description `neutral-600`.                                                                                         |
| `src/shared/components/ui/field.tsx`                  | Modify            | Adopt as the shared wrapper for form-control markup (with 3.E).                                                    |
| `src/shared/components/auth/MfaVerification.tsx`      | Modify            | `aria-invalid`/`aria-describedby`/`role="alert"` error; shared Input.                                              |
| `src/pages/auth/VoterRecoverPage.tsx`                 | Rewrite           | Shared form + schema; `<main>`.                                                                                    |
| `src/pages/auth/ManagementRecoverPage.tsx`            | Rewrite           | Same.                                                                                                              |
| `src/pages/auth/ManagementLoginPage.tsx`              | Modify            | Wrap in `<main>` (or `CenteredPage`).                                                                              |
| `src/pages/auth/VoterLoginPage.tsx`                   | Modify            | Same.                                                                                                              |
| `src/pages/error/NotFoundPage.tsx`                    | Modify            | Wrap in `<main>`.                                                                                                  |
| `src/pages/error/ErrorBoundaryPage.tsx`               | Modify            | Wrap in `<main>`.                                                                                                  |
| `src/pages/dev/DesignTokensPage.tsx`                  | Modify (dev-only) | Remove dead `href="#"` links.                                                                                      |
| `src/shared/components/SkipLink.tsx` (new)            | Create            | Reusable skip link.                                                                                                |
| `src/shared/hooks/usePage.ts` or equivalent (new)     | Create            | Focus-to-heading + `document.title` on navigation.                                                                 |
| `eslint.config.js`                                    | Modify            | Add `eslint-plugin-jsx-a11y` recommended config.                                                                   |

---

## 10. Implementation Order

1. **Documentation first:** expand `DESIGN_SYSTEM.md` §20 and update `ARCHITECTURE.md` so subsequent work has enforceable requirements.
2. **Infrastructure:** skip link component + `<main id="main-content">`, route focus/title hook, `CenteredPage` wrapper for public/error pages.
3. **Reusable components (contrast + focus):** destructive button, muted/placeholder tokens, input focus indicators, spinner roles.
4. **Reusable components (semantics):** searchable-select listbox name, modal role/initial focus, nav `aria-current`, UserMenu, Field refactor, target sizes.
5. **Auth flows:** recover pages rebuild, MFA form accessibility.
6. **Verification wiring:** `eslint-plugin-jsx-a11y`, manual keyboard/SR script, token contrast table frozen in DESIGN_SYSTEM §20.
7. **Voting process:** when implemented, apply §6 checklist + §7 requirements at design time, before any code.

---

## Limitations

- Static analysis only; in-browser keyboard/SR behaviour needs manual confirmation after fixes.
- Contrast values are computed from the current tokens — if tokens change, the §20 contrast table must be recomputed.
- Dark mode is documented but not implemented; excluded until it exists.
- The voting flow does not exist yet; §7 defines requirements, not UI.

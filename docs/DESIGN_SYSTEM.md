# Votium — Visual Identity and Design System

## Purpose of this document

This document defines the guidelines for visual identity, design,
accessibility, and the construction of the **Votium** design system.

Its purpose is to serve as a reference for any agent or developer who
implements new interfaces in `votium-web`. The decisions defined here
must be kept consistent, and new components must integrate with this
system rather than introducing isolated styles or arbitrary visual
rules.

Votium is an electronic voting platform. Its interface must support
clear, reliable, accessible, and impartial electoral processes.

---

# 1. Design principles

## 1.1 Clarity over decoration

Functional clarity takes priority over decorative elements.

Every visual element must serve a function: to orient, inform, enable an
action, or establish hierarchy. Effects, icons, colors, animations, or
decorations that distract from the main goal of a screen must not be
added.

The interface must help the user understand:

- Where they are.
- What information they are seeing.
- What actions they can perform.
- What will happen after an action.
- The current state of an operation or process.

## 1.2 Trust through consistency

Trust does not depend solely on the use of an institutional color or
security-related symbols. The interface must behave consistently and
predictably.

Visual and interaction patterns must be maintained across modules:

- Equivalent actions must look and behave equivalently.
- States must be communicated consistently.
- Errors must use recognizable patterns.
- Critical actions must provide confirmation and feedback.
- There must be no unexpected visual changes.

## 1.3 Neutrality and impartiality

Votium is an electoral platform. The interface must not visually favor
candidates, electoral options, or results.

The design must avoid unnecessary political or partisan associations.

Colors used to distinguish candidates, options, or results must be
selected functionally and must not suggest a preference or judgment.

## 1.4 Functional minimalism

The interface must be visually clean, but minimalism must not remove
necessary information.

Especially in the voter portal, the number of options and the amount of
information visible at the same time must be reduced to make
understanding easier and to avoid errors.

Minimalism means removing what is unnecessary, not hiding important
information.

## 1.5 Accessibility from the start

Accessibility is part of the design system and must not be added as a
later phase.

All component, color, interaction, and responsive design decisions must
consider:

- Contrast.
- Keyboard navigation.
- Visible focus.
- Interaction sizes.
- State communication.
- Screen readers.
- Legibility.

The minimum goal is to meet **WCAG AA**.

## 1.6 Clearly differentiated critical actions

Actions that have important consequences must be clear and provide the
appropriate level of confirmation.

Examples:

- Casting a vote.
- Confirming a vote.
- Starting an election.
- Closing an election.
- Publishing results.
- Cancelling or performing irreversible actions.

Critical actions must not rely only on color. The interface must clearly
explain the action and provide feedback about its result.

---

# 2. Votium's visual personality

Votium's visual identity must convey:

- Trust.
- Clarity.
- Neutrality.
- Security.
- Integrity.
- Impartiality.
- Participation.
- Modern institutional seriousness.
- Accessibility.

The overall visual direction is:

> **Modern institutional, minimalist, geometric, clear, and functional.**

Votium must not look like:

- A social network.
- An entertainment platform.
- A gaming app.
- A cryptocurrency company.
- A blockchain company.
- A generic fintech platform.
- A generic cybersecurity company.
- A traditional or outdated government seal.

---

# 3. Color system

## 3.1 Primary color

Votium's primary color is:

```text
Primary: #1E3A5F
```

This color represents the platform's main identity.

It must be used mainly for:

- Primary actions.
- Main buttons.
- Selected elements.
- Main links.
- Important components of the navigation.
- Brand elements.
- States of active navigation when appropriate.
- Elements that require main hierarchy.
- Visual identity.

The primary color represents the main identity of the system and the
main actions. It is the color that appears most frequently.

## 3.2 Primary color scale

The implementation must define a complete scale of tones derived from
the primary color.

The scale must allow using variations for:

- Subtle backgrounds.
- Hover.
- Active.
- Focus states.
- Borders.
- Secondary elements.

The scale must be integrated as Tailwind tokens and must not use
arbitrary values repeated directly in components.

The recommended naming must follow a consistent scale, for example:

```text
primary-50
primary-100
primary-200
primary-300
primary-400
primary-500
primary-600
primary-700
primary-800
primary-900
primary-950
```

The generation of tones must keep `#1E3A5F` as the main reference.

## 3.3 Accent color

Votium's accent color is:

```text
Accent: #C65D2E
```

The accent color serves to break monotony and highlight something
specific, without competing with the primary color.

The primary color must always visually dominate. The accent must be used
sparingly and with functional intention, for example:

- Highlighted badges or labels.
- Important indicators.
- Visual details.
- Secondary states or actions you want to highlight.
- Decorative elements with a functional purpose.

The accent must not be used as the identity of the system or for main
actions, which belong to the primary color.

## 3.4 Accent color scale

The implementation must define a complete scale of tones derived from
the accent color.

The scale must be integrated as Tailwind tokens and must not use
arbitrary values repeated directly in components.

The recommended naming must follow a consistent scale, for example:

```text
accent-50
accent-100
accent-200
accent-300
accent-400
accent-500
accent-600
accent-700
accent-800
accent-900
accent-950
```

The generation of tones must keep `#C65D2E` as the main reference.

## 3.5 Neutral colors

Votium must use a neutral scale with a slight cool tendency.

Neutrals will be used for:

- Backgrounds.
- Surfaces.
- Borders.
- Text.
- Disabled states.
- Visual separation.

A complete scale of neutrals must be defined as tokens.

Text colors must not depend on pure black unless there is a specific
reason.

---

# 4. Semantic colors

Semantic colors must be independent of brand colors.

They must be defined as reusable semantic tokens.

## 4.1 Success

Use green for:

- Successful operations.
- Confirmations.
- Correct validations.
- Positive states.

## 4.2 Error

Use red for:

- Errors.
- Failed operations.
- Invalid validations.
- Critical messages.
- Destructive actions when appropriate.

## 4.3 Warning

Use amber tones for:

- Actions that require attention.
- Pending states.
- Situations that may lead to consequences.
- Preventive messages.

## 4.4 Information

Use a blue variant consistent with the identity for:

- Contextual information.
- Help messages.
- Non-critical information.
- Explanations of behavior.

## 4.5 Mandatory rule

**Color must never be the only indicator of a state.**

Every semantic state must combine, when appropriate:

- Color.
- Icon.
- Text.

Example:

```text
✗ Only a red badge.

✓ Icon + descriptive text + error color.
```

This is mandatory to improve accessibility and to avoid states depending
only on color perception.

---

# 5. Typography

## 5.1 Type family

Votium's main typeface is:

```text
Inter
```

Inter must be used consistently for:

- Titles.
- Interface text.
- Body content.
- Buttons.
- Forms.
- Tables.
- Navigation.
- Messages.

New type families must not be introduced without explicit justification.

## 5.2 Numeric data

For numeric data where alignment and comparison are important, the
following must be used:

```css
font-variant-numeric: tabular-nums;
```

It must be applied especially in:

- Tables.
- Metrics.
- Number of votes.
- Results.
- Counters.
- Logs.
- Dates and times when alignment is relevant.
- Statistics.

It is not mandatory to apply it to every number in the application.

## 5.3 Typographic hierarchy

The system must define a clear hierarchy for at least:

- Display.
- H1.
- H2.
- H3.
- Body Large.
- Body.
- Body Small.
- Caption.

The hierarchy must be based on:

- Size.
- Weight.
- Line height.
- Spacing.

Hierarchy must not rely only on size.

---

# 6. Spacing system

Votium uses a scale based on multiples of 4px.

Base scale:

```text
4px
8px
12px
16px
20px
24px
32px
40px
48px
64px
```

This scale must be configured and reused through Tailwind.

## Rule

Arbitrary spacing values must not be used unless there is a concrete
reason.

Avoid patterns like:

```text
13px
19px
27px
```

when they can be resolved using the defined scale.

---

# 7. Radii

The system uses moderate radii.

Base values:

```text
Small: 4px
Medium: 8px
Large: 12px
Full: 9999px
```

Excessively large radii must not become the predominant style.

The interface must feel:

> Modern, clear, and accessible, without adopting an overly informal or
> childlike aesthetic.

---

# 8. Shadows and elevation

Shadows must be used sparingly.

The interface must not rely on shadows to separate every element.

The order of preference for establishing hierarchy and visual separation
is:

1.  Spacing.
2.  Surface difference.
3.  Borders.
4.  Contrast.
5.  Typographic hierarchy.
6.  Shadows, when really necessary.

Shadows must be used mainly in:

- Modals.
- Dropdowns.
- Floating menus.
- Popovers.
- Elements that really require elevation.

Must avoid:

- Large shadows.
- Dark shadows.
- Excessive decorative effects.
- Artificial elevation on every card.

---

# 9. Iconography

## 9.1 Style

All icons must use a single iconography system or library.

The visual direction is:

- Outline.
- No fill as the main style.
- Modern.
- Clean.
- Functional.
- Consistent stroke weight.

## 9.2 Library

The icon library for the whole project is **Lucide Icons**
(`lucide-react`). All icons must come from this library.

Different icon libraries or incompatible visual styles must not be
mixed.

Additional icons not present in Lucide must not be created ad hoc
unless there is a technical justification, and in that case they must
follow the same outline style and stroke weight.

## 9.3 Usage

Icons must:

- Accompany actions.
- Improve understanding.
- Represent states.
- Facilitate interface exploration.

They must not be used as arbitrary decoration.

An icon must not replace text when the action could be ambiguous.

---

# 10. Buttons

The system must define the following button types:

- Primary.
- Secondary.
- Tertiary or Ghost.
- Destructive.
- Icon Button.

Each variant must define at least:

- Default.
- Hover.
- Active.
- Focus.
- Disabled.
- Loading.

Sizes must also be defined:

- Small.
- Medium.
- Large.

## 10.1 Critical actions

Irreversible actions must require the appropriate level of confirmation.

A critical action must not rely only on:

- A color.
- An icon.
- An unclear message.

The user must understand what action they are performing and what its
consequence will be.

## 10.2 Disabled buttons

A disabled button must be visually distinguishable.

When relevant, the interface must explain why an action is not
available.

Example:

> You cannot edit this election because its current state does not allow
> modifications.

This is preferable to showing only a disabled button without context.

---

# 11. Forms

Forms must follow consistent patterns.

Each field must define, when appropriate:

- Label.
- Placeholder.
- Helper text.
- Error message.
- Disabled.
- Read-only.
- Loading.

The system must consider components such as:

- Input.
- Password input.
- Select.
- Checkbox.
- Radio.
- Textarea.
- Date picker.
- Time picker.
- File upload.

## 11.1 Validation

Errors must appear near the corresponding field.

Messages must clearly explain:

- Which field has the problem.
- What happened.
- What the user must do to fix it.

Avoid generic messages like:

> Invalid field.

When possible, use specific messages.

---

# 12. Tables

Tables are an important pattern for administrative portals.

They will be used mainly for:

- Voters.
- Candidates.
- Elections.
- Logs.
- Other administrative data sets.

The system must define patterns for:

- Header.
- Rows.
- Hover.
- Selection.
- Actions.
- Pagination.
- Filters.
- Empty states.
- Loading.
- Error.

## 12.1 Responsive design for tables

Not all tables must use the same responsive behavior.

Depending on the content, patterns such as the following can be used:

- Controlled horizontal scroll.
- Hiding secondary columns.
- Transformation into cards.
- Summary view.

A table must not be compressed until it becomes illegible on small
screens.

Each table must select the responsive pattern that best preserves:

- Legibility.
- Context.
- Actions.
- Accessibility.

---

# 13. Modals

Modals must define sizes at least:

- Small.
- Medium.
- Large.

They must also consider:

- Header.
- Body.
- Footer.
- Close button.
- Overlay.
- Escape behavior.
- Focus management.

On mobile devices, when the content requires it, a modal may use a
full-screen presentation.

Modals must not be used for overly long processes when a dedicated page
or flow provides a clearer experience.

---

# 14. Alerts, toasts, and messages

The following patterns must be differentiated.

## 14.1 Alert

Visible and persistent message within a context.

It must be used for:

- Important information.
- Warnings.
- Contextual errors.
- Rules the user needs to know.

## 14.2 Toast

Temporary feedback to report the result of an action.

Examples:

- Changes saved.
- Operation completed.
- Specific error.

A toast must not contain critical information that the user needs to
keep.

## 14.3 Inline message

Message directly associated with a component or section.

Examples:

- Validation error.
- Form information.
- Operation state.

## 14.4 Empty state

State that communicates the absence of data.

It must explain:

- What does not exist.
- What that absence means.
- What the user can do, if an action is available.

Do not limit to:

> There is no data.

## 14.5 Error state

State used when a section or resource cannot be loaded.

It must communicate:

- What happened in a comprehensible way.
- Whether the user can retry.
- The available action to recover, when appropriate.

---

# 15. Badges and states

Badges must be used mainly to represent:

- Election states.
- User states.
- Relevant system states.

Excessively decorative badges must not be used.

## 15.1 Official states of an election

The official flow is:

```text
PENDING → CREATED → ACTIVE → CLOSED → PUBLISHED
```

These states must be respected consistently in:

- Badges.
- Lists.
- Details.
- Filters.
- Available actions.
- Informative messages.

The interface must use the visible names and descriptions defined by the
product when appropriate. Additional states must not be invented from
the frontend.

The specific colors of each state must be defined as semantic or state
tokens and must be consistent across the whole application.

Color must not be the only indicator of the state.

The accent color may be used to highlight badges or important indicators
without competing with the primary color.

---

# 16. Visual states

Components and screens must consider complete states.

## 16.1 Loading

Use:

- Skeletons for structural content when they improve the perception of
  loading.
- Spinners for specific operations.

Do not use unnecessary loaders when an interface can keep previously
loaded information.

## 16.2 Empty

Must clearly explain the absence of information and, when appropriate,
provide an action.

## 16.3 Error

Must communicate:

- What happened.
- What the user can do.
- How to retry the operation when possible.

## 16.4 Success

Successful operations must provide clear feedback.

Examples:

- Create.
- Edit.
- Save.
- Load.
- Confirm an action.

## 16.5 Disabled

Disabled states must be distinguishable and accessible.

When the reason is relevant, context must be provided.

## 16.6 Prevention of duplicate actions

Actions that may generate duplicate operations must manage their
processing state.

For example:

- Show loading state.
- Avoid multiple submissions.
- Temporarily disable the action when necessary.

---

# 17. Voter portal

The voter portal must use the same general design system, but with an
experience adapted to its purpose.

Characteristics:

- Simple interface.
- Low information density.
- More visual space.
- Direct navigation.
- Guided flows.
- Clear language.
- Focus on main actions.
- Fewer simultaneous options.

The experience must respond to the idea:

> The user must quickly understand what they can do and how to complete
> their goal.

The voting process must prioritize:

- Clarity.
- Legibility.
- Error prevention.
- Appropriate confirmations.
- Explicit feedback.

---

# 18. Admin and auditor portal

The administrative portal must share:

- Brand.
- Typography.
- Colors.
- Tokens.
- Iconography.
- Base components.
- Accessibility principles.

However, it will have a higher information density.

Characteristics:

- Tables.
- Filters.
- Metrics.
- Structured information.
- Administrative tools.
- Navigation between modules.

The differentiation between portals must be achieved mainly through:

- Layout.
- Content density.
- Hierarchy.
- Navigation.
- Information patterns.

Two independent design systems must not be created.

The rule is:

> **A single design system, adapted to two different usage contexts.**

---

# 19. Responsive design

## 19.1 Approach

The system must be designed considering responsive design from the
start.

An approach compatible with the Tailwind philosophy will be used.

Components must be able to adapt to different screen sizes without
requiring later redesigns.

## 19.2 Breakpoints

Breakpoints must be defined and documented as part of the system
configuration.

Interfaces must consider at least:

- Mobile.
- Tablet.
- Desktop.
- Large desktop.

The concrete values must be configured consistently in Tailwind.

## 19.3 Touch interaction

Interactive controls must provide sufficiently large touch areas.

As a general reference, important touch targets must approximate:

```text
44 × 44 px
```

This is especially important in:

- Buttons.
- Checkboxes.
- Radios.
- Voting actions.
- Icon buttons.
- Navigation.

## 19.4 Responsive does not mean reducing content

Responsive design must not consist only of reducing sizes.

It must consider:

- Hierarchy.
- Reorganization.
- Information visibility.
- Navigation.
- Table-specific patterns.
- Full-screen modals when appropriate.

---

# 20. Accessibility

The minimum goal is to meet **WCAG 2.2 AA**.

Accessibility is an ongoing development requirement: every new view and
feature must apply this chapter while it is being implemented, never as
a final audit.

## 20.1 Contrast

Colors used for text, icons, and interactive elements must meet the
necessary contrast levels (text ≥ 4.5:1, large text and UI components
≥ 3:1, WCAG 2.2 focus indicators ≥ 3:1).

A visually attractive color must not be assumed to be accessible.

The current verified token pairs are:

| Pair                                         | Ratio         | Status                                      |
| -------------------------------------------- | ------------- | ------------------------------------------- |
| `primary-500` background + white text        | 11.5:1        | Pass                                        |
| `primary-600` background + white text        | 13.2:1        | Pass                                        |
| `error-600` background + white text          | 4.8:1         | Pass                                        |
| `error-500` background + white text          | 3.8:1         | Fail — use `error-600`                      |
| `accent-500` background + white text         | 4.2:1         | Fail — never use accent for actions         |
| `neutral-600` text on white / `neutral-50`   | 5.9:1 / 5.5:1 | Pass                                        |
| `neutral-500` text on white / `neutral-50`   | 4.1:1 / 3.8:1 | Fail — reserve for large text / icons ≥ 3:1 |
| `neutral-400` text and placeholders on white | 2.6:1         | Fail — do not use for text or placeholders  |
| Semantic `*-700` on `*-50` backgrounds       | ≥ 4.8:1       | Pass                                        |

If design tokens change, this table must be recomputed and updated.

## 20.2 Keyboard navigation

Interactive components must be usable with the keyboard (Tab,
Shift+Tab, Enter, Space, arrows, Alt+Down, Escape where applicable).

Special attention to:

- Forms.
- Modals.
- Menus.
- Dropdowns.
- Interactive tables.
- Navigation.

Every feature must be fully operable without a mouse.

## 20.3 Visible focus

Focus must be clearly visible on every interactive element.

Must not be removed:

```css
outline: none;
```

without providing an accessible focus alternative.

The focus indicator must meet WCAG 2.2 2.4.11: a change of at least
**2px** in area with **≥ 3:1** contrast against the adjacent colors.
Use a solid `ring-primary-500` on form controls; do not rely only on a
30% opacity ring or a 1px border change.

## 20.4 HTML semantics

Use semantic elements correctly:

- `button` for actions.
- `a` for navigation.
- Labels associated with inputs.
- Hierarchical headings.
- Appropriate HTML structures.

Do not use generic elements like `div` to replace native controls
without a justified technical reason.

## 20.5 States

States must not be communicated only through color.

Use combinations of:

- Text.
- Icons.
- Color.
- Shape or context when necessary.

## 20.6 Landmarks and heading hierarchy

- Every page has exactly one `<main>` containing the page content.
  Use `<header>`, `<nav>`, and `<footer>` for regions.
- Every page has exactly one `h1`, and heading levels must not be
  skipped (`h1 → h2 → h3`).
- Public and error pages must expose their content inside a `<main>`
  landmark as well.

## 20.7 Skip links

Keyboard users must be able to skip repetitive navigation.

Each application layout must render a **skip to main content** link as
its first focusable element. It targets `id="main-content"` on the
`<main>` landmark and must become visible when it receives focus.

## 20.8 Focus management

- On client-side route navigation, move focus to the `<main>` landmark
  and update `document.title` for the page. Do not steal focus on the
  initial full-page load.
- Dialogs: set initial focus inside the dialog (the title or the first
  control), trap focus while open, close with Escape, and restore focus
  to the trigger on close.
- On form validation failure, move focus to the first invalid field.
- Do not move focus or trigger `aria-live` announcements on every
  render.

## 20.9 ARIA and `aria-live` policy

**Use native semantic HTML first. Use ARIA only when no native
equivalent exists.** Do not add ARIA attributes that duplicate native
behavior (for example, `role="dialog"` on a native `<dialog>`).

Form errors and important validation feedback must be:

- Rendered next to the field.
- Programmatically associated with the control via
  `aria-describedby`.
- Announced via `role="alert"`.
- Reflected on the control with `aria-invalid`.

`aria-live` regions must be used sparingly and only where a dynamic
change is genuinely important:

- `role="status"` / `aria-live="polite"`: loading, page readiness,
  status changes the user should wait for.
- `role="alert"`: errors and validation failures.

Do not announce every state change, toast, or animation. A transient
toast must not be the only feedback channel for a critical action.

## 20.10 Forms and validation

Forms follow the pattern defined in `docs/ARCHITECTURE.md` (Forms):
visible label with `htmlFor`, `aria-invalid`, `aria-required`, and
`aria-describedby` pointing to the helper or error message. Errors
appear next to the field, explain the problem, and how to fix it (see
§11.1). The first invalid field receives focus on failed submit.

## 20.11 Dialogs and confirmations

Dialogs and confirmations (see §13) must:

- Be labelled (`aria-labelledby` on the title) and optionally described.
- Trap focus and close with Escape.
- Restore focus to the element that opened them.
- Use semantic, clearly labelled confirm/cancel actions.
- Never communicate consequences by color alone.

## 20.12 Interaction targets

Important touch targets must approximate **44 × 44 px** (see §19.3);
the absolute minimum is **24 × 24 px** (WCAG 2.2 2.5.8). Dense inline
controls (small buttons, table actions) may be smaller than 44 px when
justified, but the modal close button and primary voting actions must
meet 44 px.

## 20.13 Voting process accessibility

The voting process (§17) must additionally comply with:

- **Steps:** one clear question per step, each with a descriptive `h1`.
- **Selection:** native radio-group semantics — one tab stop per
  group, arrow-key movement, selection state announced by the native
  input; never conveyed by color alone.
- **Focus:** logical progression through steps; after confirmation,
  focus moves to the confirmation/result heading; no focus traps.
- **Confirmation:** an explicit confirmation step restates the
  selection in text before submission; confirm/cancel are clearly
  labelled, ≥ 44 px, and the confirm result is announced.
- **Progress:** announced once per step change (`aria-live="polite"`),
  not per animation; loading states use `role="status"`.
- **Errors/feedback:** inline, associated with the field, focus moves
  to the first invalid field; expired sessions are announced with a
  recovery action.
- **Results:** the "vote recorded" state is communicated in text
  immediately and must not depend on a transient toast.

## 20.14 Accessibility verification in development

Every new view or feature must verify, before being considered
complete, the 10-point checklist below and must run `npm run lint`
(which includes `eslint-plugin-jsx-a11y`). Reusable components carry
their label/error/role behavior in one place so that consumers do not
repeat accessibility fixes.

## 20.15 Pre-delivery checklist

Every new view or feature must pass the following 10 checks before it
counts as done:

1. **Keyboard**: every interactive element is reachable and operable
   with the keyboard alone (Tab, Enter, Space, arrows, Escape).
2. **Focus**: focus is clearly visible everywhere, never removed.
3. **Skip link**: a working "skip to main content" link (layouts).
4. **Landmark**: exactly one `<main>` per page; semantic regions.
5. **Headings**: one `h1`, no skipped levels.
6. **Labels**: every form control has a programmatically associated
   label and an accessible name.
7. **Contrast**: content and controls pass AA; no `outline: none`.
8. **Screen reader**: no unlabelled controls; errors announced with
   `role="alert"`, loading with `role="status"`; no empty
   interactive elements.
9. **Touch**: targets ≥ 44 px (main actions); minimum 24 px.
10. **Lint**: `npm run lint` passes with `eslint-plugin-jsx-a11y`
    enabled.

---

# 21. Design system implementation

Tailwind will be the main mechanism for materializing the tokens and
rules of the system.

## 21.1 Tokens

Tokens must define and centralize decisions related to:

```text
colors
spacing
typography
radius
shadows
breakpoints
z-index
transitions
```

Components must not repeat arbitrary values when an equivalent token
exists.

## 21.2 Semantic tokens

Components must prefer semantic tokens over direct references to visual
values.

Conceptual example:

```text
Correct:
color-primary
color-accent
color-surface
color-text-primary
color-text-secondary
color-success
color-error

Avoid as a conceptual dependency:
blue-600
amber-500
gray-100
```

The concrete implementation must adapt to the Tailwind configuration,
but the goal is to maintain a clear separation between:

- Design decision.
- Visual value.
- Functional use.

## 21.3 Variables and theme

Reusable decisions must be centralized through the configuration and
theming mechanisms defined for Tailwind.

Parallel systems of colors or styles per component must not be created.

---

# 22. Rules for new components

No external component library must be used. All components must be built
from scratch within the project, following the tokens and rules defined
by this design system.

Reusing existing internal components is encouraged before creating new
ones.

Before creating a new component, evaluate:

1.  Does a component that can be reused already exist?
2.  Will the new pattern be used more than once?
3.  Should the functionality be part of an existing component?
4.  Does it need variants?
5.  Which states must it support?
6.  Is it keyboard accessible?
7.  How does it work on small screens?
8.  What happens during loading?
9.  What happens when there is no data?
10. What happens when there is an error?

Every reusable component must define its states and variants before
being considered complete.

---

# 23. Animations and transitions

Animations must be used functionally.

Allowed uses:

- Communicate state changes.
- Provide feedback.
- Facilitate navigation or appearance transitions.
- Improve the perception of interaction.

Must avoid:

- Excessive decorative animations.
- Movements that delay actions.
- Animations that distract during electoral processes.

The user's preference related to reduced motion must be respected when
appropriate.

---

# 24. Tailwind usage

Tailwind must be used as the implementation of the design system, not as
a collection of arbitrary classes.

## Rules

- Prefer defined tokens.
- Maintain a consistent scale.
- Avoid unnecessary arbitrary values.
- Reuse patterns.
- Do not duplicate complex styles between components.
- Keep component variants organized and consistent.

The presence of Tailwind does not eliminate the need for component
architecture.

---

# 25. Consistency rules

Every new interface development must answer the following questions:

- Does it respect the visual identity?
- Does it use the defined colors?
- Does it use the defined typography?
- Does it respect the spacing scale?
- Does it use consistent radii and shadows?
- Does it reuse existing components?
- Does it correctly define visual states?
- Is it responsive?
- Is it accessible?
- Does it clearly communicate its actions and states?
- Does it introduce an unnecessary new visual decision?

If a new feature requires an undefined pattern, it must first be
evaluated whether the pattern must be formally incorporated into the
design system.

---

# 26. Final principle

The priority of the Votium design system is:

> **Creating a clear, reliable, neutral, consistent, and accessible
> interface that facilitates electoral processes without adding
> unnecessary visual complexity.**

All visual and interaction decisions must prioritize:

1.  Comprehension.
2.  Accessibility.
3.  Consistency.
4.  Trust.
5.  Functionality.
6.  Aesthetics.

Aesthetics are important, but must never compromise the clarity,
accessibility, or perceived security of the electoral process.

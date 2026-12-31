# Module 01 — Public homepage

Environment: local Next.js development server, `http://localhost:3101/`, Chromium via Playwright, 30 Dec 2026. Viewports: 375×812, 768×850, 1440×900 and default desktop. Status: **Bugs found**.

## Defects

| ID | Severity | Reproduction | Actual / expected |
|---|---|---|---|
| HOME-01 | Medium | Open `/`; inspect or click a hero slide. CMS has a `linkUrl` for each of six slides, e.g. `/about-us/approvals-and-recognitions`. | Slide is only an image; no link is rendered. Clicking should open its configured destination when supplied. |
| HOME-02 | Medium | Click the Facebook icon in the footer. Inspect the other social icons. | URL becomes `/#facebook`; other icons use `#twitter`, `#linkedin`, `#social`. Each should open the corresponding configured social profile, or be hidden if unavailable. |
| HOME-03 | Medium | Try to focus the hero Prev/Next, news next/prev or calendar month controls using the keyboard. | Hero anchors lack `href`; news controls are clickable divs; calendar anchors lack `href`. Programmatic focus on these elements failed. Use named, keyboard-operable buttons. |
| HOME-04 | Medium | At 375px, inspect the mobile menu toggle and use keyboard navigation. | The toggle has no accessible name and its anchor has a zero-size rectangle; only the positioned bars are clickable by pointer. Use a visible named button with an adequate target. |
| HOME-05 | Medium | Open the mobile menu, expand About Us, inspect the +/- button, then press Escape. | The expand button has no accessible name or `aria-expanded`; Escape does not close the overlay. Expose expanded state and support Escape and focus management. |
| HOME-06 | Medium | Leave the hero visible for more than five seconds; repeat with reduced motion enabled. | Slide changes automatically even with reduced motion; there is no pause control. Provide a way to stop rotation and respect the preference. |
| HOME-07 | Low | Inspect the initial Latest News cards. | The first two cards both display `01`. Display distinct sequence numbers or remove the sequence badges if they are not meaningful. |
| HOME-08 | Low | Click Circular prev/next with the current content. | Controls appear but the only circular card remains unchanged. Hide or disable controls when there is nothing to rotate. |
| HOME-09 | Low | Inspect header accreditation badges and portraits. | Their anchors render blocked `javascript:` URLs when no destination is set; badge links also lack accessible names. Render decorative images without links or provide meaningful destinations and names. |

## Checks performed

- Loaded homepage and inspected title, headings, images and links. No broken images were observed in the initial loaded DOM.
- Exercised hero next/previous, news next/previous, announcement up/down and calendar month next/previous and date selection. These worked with pointer interaction where applicable.
- Opened and closed the mobile menu and expanded/collapsed About Us. Tested Escape separately (HOME-05).
- Checked layout widths at 375, 768 and 1440px; no page level horizontal overflow was observed at these sizes.
- Requested 31 unique internal links found in the homepage sections and footer: all returned HTTP 200, including the anti-ragging PDF. This checks responses, not full functionality of destination modules. External sites were not verified.
- Browser console reported zero errors and warnings during the session.

## Scope limits

This report covers the public homepage and its shared header/footer. Destination content, admissions workflows, CMS editing, real social accounts, screen reader sessions and other browsers remain for their respective modules or further testing. No application code was changed.

## Fix verification

The homepage fixes were applied after the original test session. The Chrome smoke check in `scripts/check-homepage.mjs` passed for slide links and controls, unique news badges, placeholder link removal, calendar controls, mobile and tablet navigation, and slide rotation with pause and reduced motion. The original social profile URLs were placeholders. Add the college's verified URLs under Site & Header Setup to display the corresponding icons.

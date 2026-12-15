# BankWise homepage visual implementation

Date: 13 December 2026. Status: COMPLETE for the requested frontend visual scope.

## Implemented design

The public homepage now follows the supplied Sewa Unity Bank reference composition: a cream navigation/header, a wide photographic hero with live left-aligned text, a four-link highlights strip, three service cards, a forest-green document-assistant panel and a matching professional footer. The page remains React, not a static screenshot.

The hero uses accurate educational copy and existing destinations. No real account-opening action, customer counts, testimonials, awards, certifications, real branch claim or lending/transfer service was added. The required educational disclosure remains visible. Existing CMS home content and announcements are still rendered from the original API resource.

## Image asset

- Runtime asset: `frontend/public/assets/sewa-bankwise-hero.jpg`.
- Dimensions: 2098 x 750 pixels; 195,339 bytes (approximately 191 KiB).
- SHA-256: `f79e3dafa70c465679f2f28053e77bcc469b8204894df34379ab299705d20424`.
- A clean illustrative photograph was generated with the imagegen skill from the first supplied reference image. The complete screenshot was NOT used as a background. The asset contains no navigation, heading, button, bank signage, logo or other embedded text.
- The scene preserves the reference's visual direction: a woman using a smartphone, green clothing, an office building and a calm sand-colored left text area. It is an illustration, not evidence of a genuine customer or bank branch. Its alternative text identifies it as illustrative.
- The generated PNG was encoded as a JPEG at quality 90 without resizing or changing the scene, reducing the shipped asset from roughly 1.9 MB to 195 KB. The full-resolution source is retained at `history/sewa-bankwise-hero-original.png`; the runtime image is inside the project, not an external service or temporary URL.
- Mobile places the text above a deliberately cropped photographic panel to preserve readability and show the face/phone. Tablet uses a localized warm-cream contrast overlay. Desktop keeps the wide photographic composition. No purple/neon gradient was introduced.

## Colors and components

- Forest green `#0C311C`: headings, primary controls, assistant panel and footer.
- Soft sand `#F7F3E6`: homepage surface, hero tone and assistant action.
- Deep green `#1C4F2A`: supporting emphasis and hover states.
- Warm white and subtle neutral borders for cards/navigation.

Homepage styles are scoped under the new homepage/header/footer classes; existing private workspace layouts and backend behavior are preserved. Controls remain modestly rounded rectangles. The new native SVG mark adapts the reference's bar motif; no screenshot logo is baked into the hero photograph.

## Files changed

- `frontend/src/pages/PublicPages.jsx`: HomePage hero, disclosure, highlights, linked service cards, assistant promotion and help section. Other public page functions and CMS integration preserved.
- `frontend/src/components/Navbar.jsx`: reference-led Sewa Unity Bank branding, existing public destinations, customer/staff access and explicit mobile login links. Existing session/logout/sidebar controls preserved.
- `frontend/src/components/Footer.jsx`: matching forest-green footer, educational identity and all existing help/legal/access destinations.
- `frontend/src/index.css`: scoped reference palette, photo layout/crops, responsive sections and modest control styling. Signed-in header height remains compatible with the existing sidebar.
- `frontend/src/components/BankMark.jsx`: new reusable native SVG mark.
- `frontend/public/assets/sewa-bankwise-hero.jpg`: new optimized local hero image.
- `BANKWISE_HOMEPAGE_VISUAL_IMPLEMENTATION_REPORT.md`: this report.

Before editing, the four existing frontend files were preserved in `history/PRE_HOMEPAGE_VISUAL_SOURCE.zip`. Test drivers and screenshots are retained in the existing Git-ignored `history/` directory. No original user work was reset or committed.

## Validation actually performed

| Check | Result |
|---|---|
| `npm --prefix frontend test` | 9 passed, 0 failed. These are frontend API contract tests using mocked fetch. |
| `npm --prefix frontend run lint` | Exit 0, zero errors, one existing CustomerDashboard state-in-effect warning. Not a warning-free result. |
| `npm --prefix frontend run build` | Passed, Vite 7.3.8, final build 5.85 seconds. |
| `node history/homepage_visual_check.mjs` | Passed real Chrome + Vite + current FastAPI + disposable SQLite workflow, including existing public/customer/staff/admin pages, registration/session behavior, document review/publication, CMS FAQ, scope-change reapproval and the new homepage checks. |
| `node history/homepage_visual_focus.mjs` | Passed against the final tablet-overlay build: image loaded at its actual 2098 x 750 dimensions; no horizontal overflow at desktop 1440, tablet 768 and mobile 390; computed heading color rgb(12,49,28); original destinations present; disclosure present; mobile customer login and both hero actions clicked successfully. |
| Screenshot inspection | Desktop, tablet and mobile screenshots opened and visually reviewed. Tablet readability was improved after inspection and checked again. |
| Visual source scan | No em dash, purple/violet utility, pill class, generic gradient utility or Made-with-AI label in the changed components/styles. |
| `git diff --check` | Passed. |

One intermediate browser-test attempt failed because its added selector string was incorrectly escaped. The selector was corrected and the full test then passed; this was a test-driver error, not a hidden application success.

Screenshots:

- `history/homepage-desktop.png`
- `history/homepage-tablet.png`
- `history/homepage-mobile.png`

The browser checks used isolated ports 48001/5481 and temporary synthetic fixtures. They stopped only their own child processes and did not use or mutate the ordinary application database. No backend unit-test result is newly claimed for this visual-only task. No backend/API/database-schema/authentication code, original environment configuration or supplied training document was changed. No packages were installed and no Supabase connection was introduced.

## Remaining limitations

No requested visual item remains blocked. The existing unrelated CustomerDashboard lint warning remains. This is browser/layout verification, not a full accessibility certification or production deployment. Existing document activation/provider setup limitations described by the prior continuation report are outside this frontend task and were not represented as fixed.

To view the result locally, use the existing launchers from the project root:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

```powershell
npm --prefix frontend run dev
```

Open http://127.0.0.1:5173 . The usual authentication, public assistant and portal routes remain in place.

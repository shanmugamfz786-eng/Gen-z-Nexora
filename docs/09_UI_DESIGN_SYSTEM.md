# 09 -- UI Design System

## 1. Brand foundation

Use the supplied Gen Z Neural-X logo without stretching, recolouring or
rebuilding it. The visual identity is a black spherical mark with a
vivid blue-violet orbit and black wordmark on a light background.

Suggested palette (starting values; confirm against original brand
files): \| Token \| Hex \| Usage \| \|---\|---\|---\| \| `brand-ink` \|
`#111116` \| Main text \| \| `brand-black` \| `#08080D` \| Dark surfaces
\| \| `brand-violet` \| `#4935E8` \| Primary action \| \| `brand-blue`
\| `#315BFF` \| Accent \| \| `brand-lavender` \| `#8B7BFF` \| Highlights
\| \| `white` \| `#FFFFFF` \| Light background \| \| `surface` \|
`#F5F5FA` \| Page background \| \| `border` \| `#E6E6EF` \| Borders \|
\| `muted` \| `#686875` \| Secondary text \| \| `success` \| `#16845B`
\| Success state \| \| `warning` \| `#B7791F` \| Warning state \| \|
`danger` \| `#C03945` \| Error state \|

## 2. Visual style

-   Professional, premium, clean and minimal.
-   Mostly white/light neutral backgrounds for clarity.
-   Black typography and restrained violet-blue accents.
-   Use gradients sparingly for hero/primary highlights only.
-   Avoid excessive neon, glass effects and decorative animations.
-   Use consistent 8px spacing scale.
-   Rounded cards, subtle borders and restrained shadows.
-   Use Lucide icons consistently.

## 3. Typography

Use a modern sans-serif such as Inter or Geist. Use clear hierarchy: -
Page title: 28--32px desktop. - Section title: 18--22px. - Body:
14--16px. - Metadata: 12--13px. Use readable line height and avoid
overly thin weights.

## 4. Layout

-   Admin: fixed/ collapsible left sidebar, top bar, content canvas.
-   Client: branded sidebar/top navigation and project-focused
    dashboard.
-   Content max width should support tables and project detail views.
-   Tables must adapt to mobile using responsive cards or horizontal
    scrolling.
-   Forms should be grouped into short sections with clear labels.

## 5. Component standards

Create reusable components: - Button (primary, secondary, danger,
ghost). - Input, textarea, select, date picker. - Form field with label,
hint and error. - Status badge. - Data table with pagination. - Search
and filter toolbar. - Modal and confirmation dialog. - Tabs. - Progress
bar. - Empty state. - Skeleton loader. - Toast notification. - File
uploader with progress and validation. - Chat message bubble. -
Timeline/milestone component. - Approval decision panel.

## 6. Client theme implementation

Store validated brand values in `tenant_branding`. Apply CSS custom
properties after server-side tenant resolution: - `--tenant-primary` -
`--tenant-secondary` - `--tenant-accent` - `--tenant-logo` -
`--tenant-display-name`

Never accept raw CSS, scripts or arbitrary style declarations from
tenants. Provide accessible fallback colors if contrast is insufficient.

## 7. Interaction standards

-   Every action has loading and disabled states.
-   Destructive actions require confirmation.
-   Display success only after server confirms success.
-   Forms preserve valid data on recoverable errors.
-   Avoid colour-only status communication; include text/icon.
-   Provide keyboard focus, labels and accessible error announcements.

## 8. Logo usage

-   Use the original supplied logo asset.
-   Maintain aspect ratio and clear space.
-   Prefer transparent PNG/WebP or an official vector source if
    supplied.
-   Do not use the low-resolution preview as a source for redrawing.
-   Include a compact logo placement in admin sign-in and company
    navigation.

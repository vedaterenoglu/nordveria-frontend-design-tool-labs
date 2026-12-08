# Design contract

Project: nordveria-example

Contract hash: sha256:58be5f0441cd81efee24e0071cded343f4a4bc0ccbdbccbb6ac814c62eb06cd3

## Choices

| Category | Choice | Notes |
| --- | --- | --- |
| Palette | Forest Slate | A calm green primary on slate neutrals for product and operations interfaces. |
| Typography | Public Sans | One workhorse sans in three weights, sized for application interfaces. |
| Spacing | 72px sections | Slider step 1 |
| Density | Regular | Standard controls and rows for everyday business applications. |
| Corners | 6px base radius | Slider step 1 |
| Motion | Subtle | Short, restrained transitions with a standard ease-out curve. |
| Shell | Centered column | A centered 896px content column with inline navigation. |

## Resolved values

- Primary: #16a34a (600), dark mode #4ade80 (400)
- Neutral: #64748b (500)
- Body font: "Public Sans", ui-sans-serif, system-ui, sans-serif
- Display font: "Public Sans", ui-sans-serif, system-ui, sans-serif
- Type base: 16px at ratio 1.25, line height 1.6
- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 48 px
- Section spacing: 72px
- Control height: 40px (compact 32px)
- Radius: sm 4px, md 6px, lg 8px, panel 12px
- Motion: fast 120ms, normal 200ms, easing cubic-bezier(0.2, 0, 0, 1)
- Container: 896px, header 64px, navigation inline

## Effects

- Surface: Flat — add `data-sp-surface` to the page wrapper.
- Hover: None — add `data-sp-hover` to interactive cards and buttons.
- Pointer: None — add `data-sp-pointer` to the surfaces that should react.
- Element motion: None — add `data-sp-motion` to sections that should enter.

Hover styles apply only on devices with a hovering pointer, and all motion is disabled under
`prefers-reduced-motion: reduce`. The hooks are the same in every framework; the generated
`effects.css` contains only plain CSS.

## Components

- Navigation: None. Use `[data-sp-nav]` on the header and `[data-sp-nav-item]` on its links.

All enabled buttons, `[role="button"]` elements, and `[data-sp-hover]` elements use a hand cursor;
disabled buttons do not. Navigation layout and menu behaviour remain application concerns.

## Rules for every agent

1. Use Nuxt UI components for every button, input, select, card, and table. Do not hand-roll raw `<button>` or `<input>` elements.
2. Reference `--sp-*` tokens and Nuxt UI variables instead of literal colors, spacing values, radii, or durations.
3. Do not edit `generated.css`, `generated.app-config.ts`, `effects.css`, `effects.js`, `components.css`, or this file by hand. Change the choices through the dashboard and re-lock.
4. Keep light and dark modes working; the generated variables define both.
5. Respect the reduced-motion override; never animate beyond `--sp-motion-*` values.

## Commands

```sh
sp-design design   # open the visual dashboard
sp-design build    # regenerate the artifacts from the locked contract
sp-design check    # verify the lock and the generated files
```


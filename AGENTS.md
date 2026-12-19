# AKS Magnets website design standards

Use the shared styles in `styles.css` across tools, guides, recipes and products. Carry these rules into new templates, previews and project handoffs.

## Text links and FAQs

- Use regular black (#111, weight 400) for reading links, including inline references, credits, related resources and plain return links. Keep a visible 1 px underline with a 0.16 em offset, including after a visit. Use dark green #065D32 on hover and keyboard focus. Keep a visible keyboard outline.
- Use ordinary anchors in paragraphs and lists. Use `.aks-prose` for a new reading section or `.aks-text-link` on a standalone text link. Include links created by scripts. Avoid local color, weight or underline overrides.
- Use a bold black section heading and native `details` with `summary` as its first child. Put FAQ rows directly inside `.aks-faq`. The existing `.af-faq`, `#more` and `#reference` containers share the same style.
- FAQ questions and native triangles are #111 at weight 400. Use 1rem type, 1.5 line height, 14 px vertical padding and a single 1 px #D4DED7 rule between rows. Keep questions free of underlines. Preserve Enter and Space toggling and visible focus.
- Preserve the separate designs for header and footer navigation, jump pills, chart controls, cards, images, product purchase links and action buttons. Keep section headings bold. Do not apply a global anchor or summary reset.

## Buttons and release checks

- Use the shared `.aks-tool-button` style for ordinary and generated tool actions, matching the Instant Pot Rice Calculator. The approved normal face is #07AE58 with #058A46 raised shadow. Hover uses #058E49 with #047A3D shadow. Selected controls keep the green face and checkmark. Preserve Amazon buttons and attribution URLs.
- Check regular, visited, hovered and keyboard-focused links, wrapped questions, opened answers and generated results. Check desktop, 375 px and 320 px widths. Compare button states, card titles and product links against the current site. Inspect attribution URLs without creating Amazon clicks.
- Provide a preview and reviewable pull request. Obtain explicit approval for each public deployment. After approval verify the published revision, visual styles, mobile layout and interactions.

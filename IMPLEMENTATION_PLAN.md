# Burger & Cia - Delivery Premium (Home) Implementation Plan

## Source

- Superdesign project: `af2d3aaa-ee38-403e-835b-4a929859a6d1`
- Target draft: `93e4aa35-2d4b-49c8-9d1a-aab76038aa18`
- Draft title: `Burger & Cia - Delivery Premium (Home)`
- Fetched reference: [`.superdesign/drafts/burger-home.html`](./.superdesign/drafts/burger-home.html)
- Preview: https://p.superdesign.dev/draft/93e4aa35-2d4b-49c8-9d1a-aab76038aa18

The workspace has no existing application code or dependency manifest, so this plan is framework-neutral for the initial implementation and recommends React/Vite unless the team has an established stack.

## Goals

Implement the fetched home screen as a responsive, accessible restaurant ordering page while preserving the premium gold-and-charcoal visual direction.

## Page structure

1. Fixed desktop/mobile header
   - Brand/logo and name
   - Desktop navigation: Home, Cardápio, Meu Pedido
   - Desktop menu search
   - Cart action and cart count
2. Hero
   - Primary headline and supporting copy
   - Delivery-time and rating cards
3. Sticky category navigation
   - Horizontally scrollable categories
   - Active-category state
4. Featured product grid
   - Responsive 1/2/4-column card layout
   - Product image, name, badge, description, price, and add action
5. Promotional section
   - Dark rounded feature panel
   - Call-to-action
6. Footer
   - Brand, social/contact links, navigation groups, and legal/operational information
7. Mobile bottom navigation
   - Home, Menu, Cart, Profile (or the project's final route mapping)

## Functional behavior

- Search filters or searches the displayed menu and has an empty-state result.
- Category selection updates the active state and filters the menu.
- Product cards navigate to product detail.
- Favorite controls toggle state and remain keyboard accessible.
- Add controls update quantity/cart state and cart badge.
- Header cart and Meu Pedido actions navigate to the cart.
- The page preserves smooth in-app navigation behavior where supported.
- Loading, empty, and error states should exist for remote/API-backed menu data.

## Recommended implementation approach

If React/Vite is selected:

- Create a typed TypeScript application with a route/page structure.
- Place reusable UI in components for Header, CategoryRail, ProductCard, PromoPanel, Footer, and MobileNav.
- Keep menu/catalog data and cart state in typed modules or stores.
- Use CSS variables for brand colors and shared typography/spacing.
- Prefer locally maintained CSS/Tailwind consistently; do not mix styling systems within the same page.
- Replace draft-only external asset dependencies with uploaded/local project assets where appropriate.

Suggested files:

```text
src/
  app/
    routes.tsx
  components/
    layout/
      Header.tsx
      Footer.tsx
      MobileNav.tsx
    menu/
      CategoryRail.tsx
      ProductCard.tsx
      ProductGrid.tsx
    home/
      Hero.tsx
      PromoPanel.tsx
  data/menu.ts
  styles/
    theme.css
  types/
    menu.ts
  App.tsx
  main.tsx
```

The exact framework and folder convention should be aligned with the repository once implementation starts.

## Responsive behavior

- Mobile: one-column product grid, condensed hero, horizontally scrollable categories, and fixed bottom navigation.
- Tablet: two-column product grid and adaptive header.
- Desktop: up to four product columns, full navigation/search, and maximum-width content container.
- Sticky category rail should remain usable below the fixed header without obscuring focused controls.

## Accessibility

- Semantic header, nav, main, section, footer, and button/link elements.
- Descriptive accessible names for icon-only buttons.
- Visible keyboard focus states.
- Minimum touch target sizes for mobile actions.
- Respect reduced-motion preferences.
- Maintain sufficient contrast for gold accents and muted text.

## Visual and assets

- Base background: light neutral.
- Brand accent: `#D4AF37` (gold).
- Primary text: charcoal/dark neutral.
- Font: Plus Jakarta Sans (draft) or locally bundled equivalent.
- Preserve source asset/logo URLs only when rights and availability are confirmed; otherwise upload/replace through project asset management.
- Icons should be consistent and not mixed arbitrarily.

## Data model (initial)

```ts
type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  categoryId: string;
  badge?: string;
  available: boolean;
};

type Category = {
  id: string;
  label: string;
};

type CartItem = {
  productId: string;
  quantity: number;
};
```

## Implementation phases

### Phase 1 - Scaffold

- Initialize the selected frontend project and test/build tooling.
- Configure theme variables, global reset, typography, and icon strategy.
- Establish routes for Home, Menu/Product, Cart, and other linked destinations if present.

### Phase 2 - Static structure

- Implement Header, Hero, CategoryRail, ProductGrid, PromoPanel, Footer, and MobileNav.
- Match desktop/mobile layout and draft spacing at representative breakpoints.
- Extract hardcoded draft content into typed catalog data.

### Phase 3 - Interactions

- Implement category/search filtering.
- Implement favorites and cart quantity updates.
- Add route links and in-app navigation.
- Add loading, empty, error, and unavailable-product states.

### Phase 4 - Responsive/accessibility pass

- Verify 320px to wide desktop layouts.
- Check keyboard navigation and screen-reader names.
- Test sticky/fixed elements and overflow.
- Validate reduced-motion and focus behavior.

### Phase 5 - Verification

- Unit/component tests for filtering and cart/favorite state.
- Route/navigation tests.
- Responsive visual review against the fetched draft.
- Production build, lint/type-check, and basic accessibility checks.

## Acceptance criteria

- The home page preserves the fetched draft's hierarchy and premium gold/light visual language.
- Layout is usable and visually coherent across mobile, tablet, and desktop.
- Search, categories, favorites, cart, and navigation states work.
- Remote/data failures do not break the page.
- Interactive controls are keyboard accessible.
- The project has no console errors and passes the configured lint/build/type-check commands.

## Open decisions before implementation

1. Confirm React/Vite versus the team's actual framework; no application code exists to infer one.
2. Confirm whether menu/cart/auth services exist or need mocked/local implementation.
3. Confirm brand asset ownership and approved production URLs.
4. Confirm final mobile bottom-navigation labels/routes.
5. Confirm whether the reference draft should be reproduced exactly or used as a visual direction.

## Validation checklist

- [ ] Compare desktop and mobile screenshots against the draft
- [ ] Search and category filters
- [ ] Favorite toggle
- [ ] Add-to-cart and cart-count updates
- [ ] Product/cart navigation
- [ ] Loading/empty/error states
- [ ] Keyboard-only navigation
- [ ] Responsive overflow and sticky/fixed positioning
- [ ] Production build/lint/type-check

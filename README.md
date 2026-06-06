# Accessibility Lint

Accessibility Lint is a static HTML analyzer for common accessibility failures in public-service websites.

## Why It Matters

Forms for healthcare, housing, education, and benefits must work for people using assistive technology. Basic defects can block access to essential services.

## Technical Highlights

- Detects missing image alt text.
- Detects unlabeled form inputs.
- Detects icon-only buttons without accessible names.
- Flags heading-order jumps and likely keyboard traps.
- Computes contrast ratio for inline color/background styles.

## Run

```bash
npm test -- projects/accessibility-lint
```

## Next Steps

- Replace regex parsing with an HTML AST parser.
- Add WCAG rule IDs and autofix suggestions.
- Build a GitHub Action for pull-request accessibility checks.

## Install

```bash
npm install
npm test
npm run typecheck
```

## Repository Notes

This repository is intentionally standalone. The small `src/core` folder contains shared math, graph, geo, and optimization helpers needed by this project so it can be cloned and reviewed independently.

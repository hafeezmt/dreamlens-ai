# Contributing to DreamLens AI

Thanks for helping make visual accessibility tools more trustworthy.

## Before you start

- Read the README, especially the privacy and safety constraints.
- Check existing issues and open a small, focused pull request.
- For accessibility changes, describe how you tested with a screen reader or
  keyboard, and on which browser/device.

## Development workflow

```bash
npm install
cp .env.example .env.local   # optional for UI work
npm run dev
```

Before opening a pull request, run:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Guidelines

- **Never fabricate AI output.** Missing configuration, provider failures, and
  empty model responses must produce explicit errors.
- **Do not log or commit secrets, photos, or provider responses containing
  personal data.** Use the `.env.local` file for credentials.
- **Keep uploads validated** by size, MIME type, and magic bytes. Do not weaken
  the limits in `src/lib/validation/image.ts` without discussion.
- **Keep the service worker away from `/api/*`** and private image data.
- **Accessibility is a requirement, not a polish item.** Preserve semantic
  headings, labels, keyboard access, focus rings, live regions, and large touch
  targets. Test with reduced motion enabled.
- **Localisation**: keep `en` and `ha` dictionaries structurally identical and
  request descriptions in the selected language instead of translating after
  the fact. Hausa copy needs native review.
- **On-device AI**: do not claim local analysis works until a compatible model
  and adapter have been integrated and tested on real devices.
- **Safety language**: never describe output as obstacle detection, safe
  navigation, or emergency guidance.

## Commit style

Small, descriptive commits are preferred, for example:

```text
feat(camera): release the stream when the page is hidden
fix(api): reject images whose signature does not match the MIME type
docs: document the Hausa speech fallback
```

## Reporting security issues

Do not open a public issue for a credential leak or an upload-validation bypass.
Contact the repository owner privately with reproduction steps and the affected
version.

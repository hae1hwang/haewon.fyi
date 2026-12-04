This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Password-gating a case study

Gated case studies are written in `private/studies.ts` (never committed), with their images in
`private/work/`. `npm run encrypt` locks them into `public/protected/`, which is safe to commit.
Passwords live in `.env.local` as `PROTECTED_PASSWORDS="one,two"`. On localhost the lock opens by
itself. Identity is gated this way. Multiview is currently public.

To gate a public case study again (Multiview as the example):

1. Move the study from `src/data/multiview.ts` back into `private/studies.ts` as `const multiview`,
   and list it in `protectedStudies` as `"YouTube TV/Multiview": multiview`. Then delete
   `src/data/multiview.ts`, and its import and entry in `src/data/caseStudies.ts`.
2. Move its images from `public/work/multiview/` to `private/work/multiview/`.
3. Add `locked: true` to its folder (YouTube TV) in `src/data/site.ts`.
4. Run `npm run encrypt`, check it on localhost and the built site, then commit.

Gating something again hides it from the site from then on. It does not remove what was already
public: earlier commits, caches and anyone's saved copies still have it.

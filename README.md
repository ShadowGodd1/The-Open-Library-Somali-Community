# The Open Library of Somali Community

A digital platform for discovering, preserving, and sharing Somali literature and cultural heritage.

This is a [Next.js](https://nextjs.org/) project built with React and TailwindCSS.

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

You can start editing the code in `src`. The page auto-updates as you edit the file.

## Deployment

This project is configured for deployment on [Vercel](https://vercel.com), which is the recommended hosting platform for Next.js applications.

### Deploying to Vercel

1. Create an account on [Vercel](https://vercel.com) if you don't have one already
2. Install the Vercel CLI:
   ```bash
   npm install -g vercel
   ```
3. Login to Vercel:
   ```bash
   vercel login
   ```
4. Deploy the project:
   ```bash
   npm run deploy
   ```
   or
   ```bash
   vercel --prod
   ```

### Environment Variables

The following environment variables should be set in your Vercel project settings:

- `NEXT_PUBLIC_SITE_NAME`: The name of the site ("Open Library of the Somali Community")
- `NEXT_PUBLIC_SITE_URL`: The URL of the deployed site

## Resources

- [React Documentation](https://react.dev/) - learn about React
- [TailwindCSS Documentation](https://tailwindcss.com/) - learn about TailwindCSS
- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial
- [Vercel Documentation](https://vercel.com/docs) - learn about Vercel deployment
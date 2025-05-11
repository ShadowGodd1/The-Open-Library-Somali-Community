# The Open Library of Somali Community

A digital platform for discovering, preserving, and sharing Somali literature and cultural heritage.

This is a [Next.js](https://nextjs.org/) project built with React, TailwindCSS, and MongoDB.

## Features

- **Multilingual Support**: English, Somali, and Arabic
- **Material Categories**: Books, Manuscripts, Audio, and Academic Research
- **User Authentication**: Secure login and registration
- **User Dashboard**: Manage contributions, favorites, and downloads
- **Admin Panel**: Content moderation and site management
- **Advanced Search**: Filter by category, language, year, and more
- **Responsive Design**: Works on all devices

## Prerequisites

- Node.js 18.x or later
- MongoDB (local or Atlas)
- npm or yarn

## Getting Started

1. Clone the repository:

```bash
git clone https://github.com/yourusername/somali-library.git
cd somali-library
```

2. Install dependencies:

```bash
npm install
# or
yarn install
```

3. Set up environment variables:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your MongoDB connection string and other configuration.

4. Seed the database with sample data:

```bash
npm run seed
# or
yarn seed
```

5. Run the development server:

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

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

- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT token generation
- `NEXTAUTH_URL`: The URL of your deployed site
- `NEXTAUTH_SECRET`: Secret key for NextAuth
- `AWS_ACCESS_KEY_ID`: AWS access key (for file uploads)
- `AWS_SECRET_ACCESS_KEY`: AWS secret key
- `AWS_REGION`: AWS region
- `AWS_BUCKET_NAME`: S3 bucket name for file storage

## Project Structure

```
somali-library/
├── public/             # Static assets
├── src/
│   ├── app/            # Next.js app router pages
│   │   ├── api/        # API routes
│   │   ├── admin/      # Admin pages
│   │   ├── browse/     # Browse pages
│   │   ├── category/   # Category pages
│   │   ├── contribute/ # Contribution pages
│   │   ├── dashboard/  # User dashboard
│   │   ├── login/      # Authentication pages
│   │   ├── material/   # Material detail pages
│   │   ├── search/     # Search pages
│   │   └── signup/     # Registration pages
│   ├── components/     # Reusable components
│   ├── lib/            # Utility functions
│   ├── models/         # Mongoose models
│   └── scripts/        # Database scripts
├── .env.example        # Example environment variables
├── .env.local          # Local environment variables (git-ignored)
├── jest.config.js      # Jest configuration
└── next.config.js      # Next.js configuration
```

## Testing

Run tests with:

```bash
npm test
# or
yarn test
```

## Resources

- [React Documentation](https://react.dev/) - learn about React
- [TailwindCSS Documentation](https://tailwindcss.com/) - learn about TailwindCSS
- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API
- [MongoDB Documentation](https://docs.mongodb.com/) - learn about MongoDB
- [Mongoose Documentation](https://mongoosejs.com/docs/) - learn about Mongoose
- [NextAuth Documentation](https://next-auth.js.org/) - learn about NextAuth
- [Vercel Documentation](https://vercel.com/docs) - learn about Vercel deployment
# Connectly — CodeAlpha Task 2: Social Media Platform

A MERN-style social media application built with React, Express, Node.js and MongoDB.

## Features
- User registration and login with hashed passwords and JWT authentication
- User profile viewing and editing
- Create text posts and posts with an image URL
- Like and unlike posts
- Add comments to posts
- Discover users and follow/unfollow them
- Personal profile with post, follower and following counts
- Responsive interface

## Requirements
- Node.js and npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## Setup

### 1. Backend
Open a terminal:

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and keep these values for local MongoDB:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/codealpha_social
JWT_SECRET=replace_this_with_a_long_random_secret
```

Start the backend:

```bash
npm run dev
```

### 2. Frontend
Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

## Notes
- Create a user account through the registration screen. There is no default account.
- Image posts and profile pictures use public image URLs.
- Do not upload your real `.env` file or `node_modules` to GitHub.

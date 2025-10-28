# 🌍 Global Job Intellect

A real-time job tracking application that aggregates developer job postings from various sources and updates hourly. Features include job search, filtering, detailed job views, and user authentication with Google OAuth.

## ✨ Features

- **🔄 Hourly Job Updates**: Automatically fetches and caches job listings every hour
- **🔍 Advanced Search**: Search jobs by title, company, or keywords
- **👤 User Authentication**: 
  - Email/Password registration and login
  - Google OAuth integration for one-click sign-in
- **💾 Save Jobs**: Save favorite jobs to your personal collection (stored in localStorage)
- **📱 Responsive Design**: Beautiful UI that works on desktop, tablet, and mobile
- **🎨 Interactive UI**: Password strength meter, form validation, loading spinners

## 🚀 Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose (for user and job data)
- **Passport.js** (authentication with local and Google OAuth strategies)
- **bcrypt** (password hashing)
- **node-cron** (scheduled job updates)

### Frontend
- **Vanilla JavaScript** (no frameworks)
- **HTML5 & CSS3** with custom properties
- **Font Awesome** icons
- **LocalStorage** for saved jobs

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account or local MongoDB instance
- Google Cloud Console account (for OAuth credentials)
- RapidAPI account (for job data API)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/hourly-job-tracker.git
   cd hourly-job-tracker
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory (copy from `.env.example`):
   ```bash
   cp .env.example .env
   ```

   Fill in your credentials:
   ```env
   # MongoDB
   MONGO_URI=your_mongodb_connection_string
   
   # Session
   SESSION_SECRET=your_random_secret_key
   
   # Server
   PORT=3000
   
   # Job API (RapidAPI - JSearch)
   EXTERNAL_JOB_API=https://jsearch.p.rapidapi.com/search
   RAPIDAPI_KEY=your_rapidapi_key
   RAPIDAPI_HOST=jsearch.p.rapidapi.com
   
   # Google OAuth
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
   ```

4. **Set up Google OAuth**
   
   Follow the detailed instructions in `GOOGLE_OAUTH_SETUP.md` to:
   - Create a Google Cloud project
   - Configure OAuth consent screen
   - Generate Client ID and Client Secret

5. **Start the server**
   ```bash
   npm start
   ```

6. **Access the application**
   
   Open your browser and navigate to: `http://localhost:3000`

## 📁 Project Structure

```
hourly-job-tracker/
├── database/
│   ├── jobModel.js          # Job schema and model
│   ├── jobScheduler.js      # Cron job for hourly updates
│   └── userModel.js         # User schema with OAuth support
├── public/
│   ├── index.html           # Homepage (public)
│   ├── jobs.html            # Job listings (authenticated)
│   ├── job-details.html     # Detailed job view
│   ├── login.html           # Login page
│   ├── signup.html          # Registration page
│   ├── saved-jobs.html      # User's saved jobs
│   └── style.css            # Global styles
├── .env.example             # Environment variables template
├── .gitignore               # Git ignore rules
├── GOOGLE_OAUTH_SETUP.md    # OAuth setup guide
├── package.json             # Project dependencies
├── README.md                # This file
└── server.js                # Express server and API routes
```

## 🔐 Authentication Flow

1. **Local Authentication**: Users can sign up with email/password
2. **Google OAuth**: One-click sign-in with Google account
3. **Account Linking**: If you sign up with email, then use Google OAuth with the same email, accounts are automatically linked

## 🌐 API Endpoints

### Public Routes
- `GET /` - Homepage
- `GET /login.html` - Login page
- `GET /signup.html` - Registration page

### Authentication Routes
- `POST /api/signup` - Create new account
- `POST /api/login` - Email/password login
- `POST /api/logout` - Sign out
- `GET /auth/google` - Initiate Google OAuth
- `GET /auth/google/callback` - Google OAuth callback
- `GET /api/current-user` - Get current session user

### Job Routes (Authenticated)
- `GET /api/jobs` - Get all cached jobs
- `GET /api/jobs?search=keyword` - Search jobs
- `GET /api/jobs/:id` - Get specific job details

## 🎨 Features in Detail

### Google Sign-In
- Professional Google branding
- Automatic account creation
- Secure session management

### Saved Jobs
- Client-side storage using localStorage
- Save/unsave toggle functionality
- Persistent across sessions

### Job Search
- Real-time search filtering
- Search by title, company, or keywords
- Reset functionality

### Responsive Design
- Mobile-first approach
- Adaptive grid layouts
- Touch-friendly interactions

## 🔒 Security Features

- Password hashing with bcrypt
- Session-based authentication
- Environment variable protection
- Input validation and sanitization
- OAuth 2.0 secure flow

## 📝 License

ISC

## 👤 Author

Your Name - [Your GitHub Profile](https://github.com/YOUR_USERNAME)

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

## ⭐ Show your support

Give a ⭐️ if this project helped you!

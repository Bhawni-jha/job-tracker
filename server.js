require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcrypt');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const Job = require('./database/jobModel');
const User = require('./database/userModel');
const { startJobScheduler } = require('./database/jobScheduler');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-secret';

// --- Mongoose Connection ---
mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('MongoDB successfully connected!');
        // Start the scheduler to populate the database cache
        startJobScheduler();
    })
    .catch(err => console.error('MongoDB connection error:', err));

// --- Middleware Setup ---
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Session (simple memory store — fine for development)
app.use(session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 } // 7 days
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Passport serialization
passport.serializeUser((user, done) => {
    done(null, user._id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done(err, null);
    }
});

// Google OAuth Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback'
    }, async (accessToken, refreshToken, profile, done) => {
        try {
            // Check if user exists by Google ID
            let user = await User.findOne({ googleId: profile.id });
            
            if (!user) {
                // Check if email already exists (link accounts)
                user = await User.findOne({ email: profile.emails[0].value });
                
                if (user) {
                    // Link Google account to existing user
                    user.googleId = profile.id;
                    user.authProvider = 'google';
                    await user.save();
                } else {
                    // Create new user
                    user = new User({
                        name: profile.displayName,
                        email: profile.emails[0].value,
                        username: profile.emails[0].value,
                        googleId: profile.id,
                        authProvider: 'google'
                    });
                    await user.save();
                }
            }
            
            return done(null, user);
        } catch (err) {
            return done(err, null);
        }
    }));
}

// --- API Routes ---

// Google OAuth routes
app.get('/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

app.get('/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/login.html' }),
    (req, res) => {
        // Set session for compatibility with existing code
        req.session.user = {
            id: req.user._id,
            email: req.user.email,
            name: req.user.name
        };
        res.redirect('/jobs.html');
    }
);

// Signup
app.post('/api/signup', async (req, res) => {
    try {
        console.log('POST /api/signup called');
        const { name, email, password } = req.body;
        if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });

        const existing = await User.findOne({ email });
        if (existing) return res.status(409).json({ error: 'User already exists.' });

        const hash = await bcrypt.hash(password, 10);
    // Fill username to avoid conflicts with any pre-existing username unique index
    const user = new User({ name, username: email, email, passwordHash: hash });
        await user.save();

        req.session.user = { id: user._id, email: user.email, name: user.name };
        res.status(201).json({ message: 'User created', user: { email: user.email, name: user.name } });
    } catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ error: 'Failed to create user.' });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    try {
        console.log('POST /api/login called');
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });

        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ error: 'Invalid credentials.' });

        // Check if user is OAuth user without password
        if (user.authProvider === 'google' && !user.passwordHash) {
            return res.status(401).json({ error: 'Please sign in with Google.' });
        }

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return res.status(401).json({ error: 'Invalid credentials.' });

        req.session.user = { id: user._id, email: user.email, name: user.name };
        res.json({ message: 'Logged in', user: { email: user.email, name: user.name } });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Failed to login.' });
    }
});

// Logout
app.post('/api/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) return res.status(500).json({ error: 'Failed to logout.' });
        res.json({ message: 'Logged out' });
    });
});

// Current user
app.get('/api/current-user', (req, res) => {
    console.log('GET /api/current-user called');
    if (req.session && req.session.user) return res.json({ user: req.session.user });
    res.json({ user: null });
});

// GET /api/jobs (Reads CACHED jobs, supporting the 'search' query parameter)
app.get('/api/jobs', async (req, res) => {
    try {
        const { search } = req.query;
        let filter = {};

        if (search) {
            const regex = new RegExp(search, 'i');
            filter = {
                $or: [
                    { title: { $regex: regex } },
                    { company: { $regex: regex } },
                    { description: { $regex: regex } }
                ]
            };
        }

        const isAuth = req.session && req.session.user;

        let query = Job.find(filter).sort({ cachedAt: -1 });
        if (!isAuth) query = query.limit(9); // Show only up to 9 jobs to non-authenticated users

        const jobs = await query.exec();

        if (!jobs || jobs.length === 0) return res.status(204).json({ message: 'No jobs found in cache matching criteria.' });

        res.json(jobs);
    } catch (error) {
        console.error('Error fetching jobs from cache:', error);
        res.status(500).json({ error: 'Failed to retrieve jobs from the server cache.' });
    }
});

// GET job details (requires auth)
app.get('/api/jobs/:id', async (req, res) => {
    try {
        if (!req.session || !req.session.user) return res.status(401).json({ error: 'Authentication required.' });

        const { id } = req.params;
        const job = await Job.findById(id).exec();
        if (!job) return res.status(404).json({ error: 'Job not found.' });

        res.json(job);
    } catch (err) {
        console.error('Error fetching job details:', err);
        res.status(500).json({ error: 'Failed to fetch job details.' });
    }
});

// Serve the index.html file for the root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
// Debug: list registered routes (helpful during development)
function listRegisteredRoutes() {
    try {
        console.log('\nRegistered routes:');
        app._router.stack.forEach(mw => {
            if (mw.route && mw.route.path) {
                const methods = Object.keys(mw.route.methods).join(',').toUpperCase();
                console.log(methods.padEnd(8), mw.route.path);
            }
        });
    } catch (e) {
        console.log('Unable to list routes:', e.message);
    }
}

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Access the Job Tracker at: http://localhost:${PORT}`);
    listRegisteredRoutes();
});

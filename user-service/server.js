const express = require('express');
const session = require('express-session');
const axios = require('axios');
const passport = require('passport');
const GitHubStrategy = require('passport-github2').Strategy;
const path = require('path');

// Read config from the root .env file
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const port = process.env.USER_PORT || 4000;

// 1. Session Configuration
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));

// 2. Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Serialize user into the session
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

// 3. Configure GitHub Strategy
passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL: `http://localhost:${port}/auth/github/callback`
  },
  (accessToken, refreshToken, profile, done) => {
    // In a real app, you'd save the profile to a database here.
    // For our microservice, we just pass the profile into the session.
    return done(null, profile);
  }
));

// 4. Routes
// 1. The Home Page
app.get('/', (req, res) => {
    if (req.isAuthenticated()) {
      // If logged in, show a button to the Dashboard
      res.send(`Welcome back, ${req.user.username}! Go to My Dashboard`);
    } else {
      // If logged out, show the Login button
      res.send(`Weather Proxy App Log in with GitHub`);
    }
  });
  
// The route that sends the user to GitHub
app.get('/auth/github', passport.authenticate('github', { scope: [ 'user:email' ] }));
  
// 2. The Updated Callback Route
app.get('/auth/github/callback', 
    passport.authenticate('github', { failureRedirect: '/' }),
    (req, res) => {
      // Redirect back to the home page after successful login
      res.redirect('/');
    }
);

// The route that sends the user to GitHub
// app.get('/auth/github', passport.authenticate('github', { scope: [ 'user:email' ] }));

// // The route GitHub sends the user back to
// app.get('/auth/github/callback', 
//   passport.authenticate('github', { failureRedirect: '/' }),
//   (req, res) => {
//     res.redirect('/api/profile');
//   }
// );

// A protected route! Only accessible if logged in.
app.get('/api/profile', (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }
  res.json({
    message: 'Authentication successful!',
    user: {
      id: req.user.id,
      username: req.user.username,
      profileUrl: req.user.profileUrl
    }
  });
});

// The Unified Dashboard Route
app.get('/api/dashboard', async (req, res) => {
    // 1. The Gateway Check: Are you logged in?
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }
  
    try {
      // 2. Service-to-Service Network Call
      // The User Service reaches out to the Weather Service internally
      console.log(`📡 Fetching weather data for user: ${req.user.username}`);
      const weatherResponse = await axios.get('http://weather-service:3000/api/weather');
      
      // 3. Combine Identity and Data
      res.json({
        welcome_message: `Hello, ${req.user.username}! Here is your dashboard.`,
        weather_data: weatherResponse.data
      });
    } catch (error) {
      console.error('❌ Error contacting Weather Service:', error.message);
      res.status(500).json({ error: 'Backend services are currently unavailable.' });
    }
});

app.listen(port, () => {
  console.log(`🔐 User Service running on port ${port}`);
});
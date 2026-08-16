# Weather Proxy Dashboard 🌤️

A containerized microservices application built to demonstrate advanced web architecture concepts, including Single Sign-On (SSO), Multi-Factor Authentication (TOTP), server-side caching, and Docker orchestration.

## Architecture Overview

This project consists of three interconnected services running securely within a Docker network:

* **User Service (Port 4000):** Acts as a lightweight API Gateway and handles user identity via GitHub OAuth (Passport.js) and Multi-Factor Authentication using TOTP.
* **Weather Service (Port 3000):** Fetches live data from the Open-Meteo API, utilizing a cache-aside pattern to optimize performance.
* **Redis (Port 6379):** High-speed, in-memory cache to prevent external API rate-limiting and minimize latency.

## Prerequisites

* [Docker](https://www.docker.com/) installed and running.
* A GitHub account to register an OAuth application.
* An authenticator app, such as Microsoft Authenticator, Google Authenticator, or Authy, installed on your mobile device.

## Setup Instructions

### 1. Register GitHub OAuth App

1. Go to your GitHub Developer Settings → OAuth Apps → New OAuth App.
2. Set the **Homepage URL** to `http://localhost:4000`.
3. Set the **Authorization Callback URL** to `http://localhost:4000/auth/github/callback`.
4. Generate a Client Secret and keep it handy.

### 2. Environment Variables

Create a `.env` file in the root directory. **Do not commit this file to version control.**

```env
ENVIRONMENT=development
PORT=3000
USER_PORT=4000
WEATHER_API_URL=https://api.open-meteo.com/v1/forecast
REDIS_URL=redis://redis:6379
SESSION_SECRET=create_a_random_string_here
GITHUB_CLIENT_ID=your_github_client_id_here
GITHUB_CLIENT_SECRET=your_github_client_secret_here
```

### 3. Build and Run

Open your terminal in the root directory and run Docker to build the images and start the application:

```bash
docker-compose up --build
```

## Authentication Flow

The application uses a two-step authentication process:

1. **GitHub SSO:** The user authenticates through GitHub OAuth.
2. **MFA Verification:** After successful SSO authentication, the user configures and verifies a TOTP-based Multi-Factor Authentication code using an authenticator app.
3. **Secure Dashboard Access:** The `/api/dashboard` endpoint requires both a valid authenticated session and successful MFA verification.

## Available Routes (Endpoints)

The User Service includes a minimal HTML UI to guide users through the authentication and MFA flow.

### User Service

**Base URL:** `http://localhost:4000`

* `/` — Home page. Prompts login if unauthenticated, or provides UI buttons to navigate to the Dashboard and Profile if logged in.
* `/auth/github` — Initiates the GitHub SSO OAuth flow.
* `/api/profile` — Protected route. Displays a minimal UI showing the authenticated GitHub profile data and ID.
* `/mfa/setup` — Protected route. Generates a TOTP secret and displays a Base64 QR code that can be scanned using an authenticator app.
* `/mfa/verify` — Protected route. Validates the 6-digit TOTP token submitted by the user.
* `/api/dashboard` — Protected route requiring both SSO and MFA verification. Acts as the unified API gateway endpoint, verifies the session, enforces MFA, makes an internal network request to the Weather Service, and returns the secure dashboard.

### Weather Service

**Base URL:** `http://localhost:3000`

* `/api/weather` — Fetches the current weather payload and demonstrates the cache-aside pattern using Redis.

> **Note:** The User Service communicates with the Weather Service internally via `http://weather-service:3000/api/weather` when running inside Docker.

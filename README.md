# Weather Proxy Dashboard 🌤️

A containerized microservices application built to demonstrate advanced web architecture concepts, including Single Sign-On (SSO), server-side caching, and Docker orchestration.

## Architecture Overview

This project consists of three interconnected services running securely within a Docker network:

* **User Service (Port 4000):** Acts as a lightweight API Gateway and handles user identity via GitHub OAuth (Passport.js).
* **Weather Service (Port 3000):** Fetches live data from the Open-Meteo API, utilizing a cache-aside pattern to optimize performance.
* **Redis (Port 6379):** High-speed, in-memory cache to prevent external API rate-limiting and minimize latency.

## Prerequisites

* [Docker](https://www.docker.com/) installed and running.
* A GitHub account (to register an OAuth application).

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

Open your terminal in the root directory and tell Docker to build the images and spin up the architecture:

```bash
docker-compose up --build
```

## Available Routes (Endpoints)

Since there is minimal frontend UI, you can manually navigate to these endpoints in your browser to test the architecture.

### User Service

**Base URL:** `http://localhost:4000`

* `/` — Home page. Prompts login if unauthenticated, or links to the dashboard if logged in.
* `/auth/github` — Initiates the GitHub SSO OAuth flow.
* `/api/profile` — Protected route. Returns your authenticated GitHub profile data (JSON).
* `/api/dashboard` — Protected route. The unified API gateway endpoint. It verifies your session, makes an internal network request to the Weather Service, and returns the combined dashboard (JSON).

### Weather Service

**Base URL:** `http://localhost:3000`

* `/api/weather` — Fetches the current weather payload. Demonstrates the cache-aside pattern using Redis.

> **Note:** The User Service communicates with this route internally via `http://weather-service:3000/api/weather` when running in Docker.

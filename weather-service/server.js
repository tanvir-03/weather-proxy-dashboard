const express = require('express');
const axios = require('axios');
const { createClient } = require('redis');
const path = require('path');

// Read config from the root .env file
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const port = process.env.PORT || 3000;

// Initialize Redis Client
const redisClient = createClient({ url: process.env.REDIS_URL });
redisClient.on('error', (err) => console.error('Redis Client Error', err));

async function startServer() {
  // Connect to the Redis container we just started
  await redisClient.connect();
  console.log('✅ Connected to Redis');
  
  app.get('/api/weather', async (req, res) => {
    // We use hardcoded coordinates for London to keep the logic simple
    const cacheKey = 'weather:london';
 
    try {
        // 1. CACHE CHECK: Try to fetch the data from RAM first
        const cachedData = await redisClient.get(cacheKey);
        
        if (cachedData) {
          console.log('⚡ Cache Hit! Serving from memory.');
          return res.json(JSON.parse(cachedData));
        }
        
        // 2. CACHE MISS: Fetch from the external API
        console.log('☁️ Cache Miss! Fetching from Open-Meteo API...');
        
        // FIX 1: Add .trim() to safely remove hidden Windows characters from the .env variable
        // FIX 2: Use the modern Open-Meteo parameter format
        const response = await axios.get(process.env.WEATHER_API_URL.trim(), {
            params: {
              latitude: 51.5074,
              longitude: -0.1278,
              current: 'temperature_2m,weather_code'
            }
          });
        const weatherData = response.data;
        
        // 3. CACHE SAVE: Save response to Redis for 10 minutes (600 seconds)
        await redisClient.setEx(cacheKey, 600, JSON.stringify(weatherData));
        
        res.json(weatherData);
      } catch (error) {
        // FIX 3: Log the ACTUAL error payload from Open-Meteo, not just the Axios wrapper
        console.error('❌ API Error:', error.response ? error.response.data : error.message);
        res.status(500).json({ error: 'Failed to fetch weather data' });
      }
  });

  app.listen(port, () => {
    console.log(`🌤️  Weather Service running on port ${port}`);
  });
}

startServer();
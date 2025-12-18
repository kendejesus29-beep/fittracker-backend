const express = require('express');
const router = express.Router();

// Server-side fetch of remote recipe endpoints (avoids hardcoding in frontend)
// Base URL can be overridden via environment variable RECIPES_BASE_URL
const BASE = process.env.RECIPES_BASE_URL || 'https://api-qa-web-b0d73-default-rtdb.firebaseio.com/meals';
const MAX_MEALS = Number(process.env.RECIPES_MAX || 40);

// Simple in-memory cache to avoid fetching every request
let cache = null;
let cacheTs = 0;
const CACHE_TTL_MS = 1000 * 60 * 5; // 5 minutes

async function fetchJson(url) {
  // Use global fetch if available, otherwise try require('node-fetch')
  const _fetch = (typeof fetch !== 'undefined') ? fetch : (await import('node-fetch')).default;
  try {
    const res = await _fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return data;
  } catch (err) {
    return null;
  }
}

router.get('/', async (req, res) => {
  try {
    const now = Date.now();
    if (cache && (now - cacheTs) < CACHE_TTL_MS) {
      return res.json({ recipes: cache });
    }

    const urls = Array.from({ length: MAX_MEALS }, (_, i) => `${BASE}/meal${i + 1}.json`);
    const promises = urls.map((u) => fetchJson(u));
    const results = await Promise.all(promises);
    const recipes = results.filter(Boolean).map((r, idx) => ({
      id: r.id || `meal${idx+1}`,
      name: r.name || r.title || `Meal ${idx+1}`,
      description: r.description || r.summary || '',
      calories: r.calories || r.calory || 0,
      protein: r.protein || 0,
      servings: r.servings || 1,
      prep_time: r.prep_time || r.prepTime || 0,
      tags: r.tags || r.categories || [],
      raw: r,
    }));

    cache = recipes;
    cacheTs = now;

    res.json({ recipes });
  } catch (err) {
    console.error('Failed to fetch recipes:', err);
    res.status(500).json({ message: 'Failed to fetch recipes' });
  }
});

module.exports = router;

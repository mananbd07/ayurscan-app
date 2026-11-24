import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './types';
import {
  handleHealth,
  handleGetFoods,
  handleGetFoodBySlug,
  handleAnalyzePlateRules,
  handleGetImage
} from './handlers/foods';
import {
  handleScanFood,
  handleCreateMeal,
  handleGetMeals,
  handleDeleteMeal
} from './handlers/scanner';

const app = new Hono<{ Bindings: Env }>();

// Enable CORS for API routes
app.use(
  '/api/*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Guest-Id']
  })
);

// Register ALL API routes directly on the root app instance (Strict Architectural Rule)
// Task 1: Health & Food catalog routes
app.get('/api/health', handleHealth);
app.get('/api/foods', handleGetFoods);
app.get('/api/foods/:slug', handleGetFoodBySlug);
app.post('/api/analyze-plate-rules', handleAnalyzePlateRules);
app.get('/images/:key{.+}', handleGetImage);

// Task 2: Scanner & Meals API routes
app.post('/api/scan-food', handleScanFood);
app.post('/api/meals', handleCreateMeal);
app.get('/api/meals', handleGetMeals);
app.delete('/api/meals/:id', handleDeleteMeal);

// Fallback to Cloudflare Static Assets for SPA frontend (PWA shell)
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Not Found', 404);
});

export default app;

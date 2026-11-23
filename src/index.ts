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

const app = new Hono<{ Bindings: Env }>();

// Enable CORS for API routes
app.use(
  '/api/*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization']
  })
);

// Register ALL API routes directly on the root app instance (Strict Architectural Rule)
app.get('/api/health', handleHealth);
app.get('/api/foods', handleGetFoods);
app.get('/api/foods/:slug', handleGetFoodBySlug);
app.post('/api/analyze-plate-rules', handleAnalyzePlateRules);
app.get('/images/:key{.+}', handleGetImage);

// Fallback to Cloudflare Static Assets for SPA frontend (PWA shell)
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Not Found', 404);
});

export default app;

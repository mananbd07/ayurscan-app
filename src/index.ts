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
import {
  handleSignup,
  handleLogin,
  handleLogout,
  handleGetMe,
  handlePrakritiQuiz,
  handleGetAvatar
} from './handlers/auth';
import {
  handleVoiceLog,
  handleGetTodayDashboard
} from './handlers/dashboard';

const app = new Hono<{ Bindings: Env }>();

const ALLOWED_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
  'https://mananbidawatka.xyz',
  'https://ayurscan-app.mananbd07.workers.dev'
]);

function resolveAllowedOrigin(origin: string): string {
  if (!origin) return 'https://mananbidawatka.xyz';
  if (
    ALLOWED_ORIGINS.has(origin) ||
    origin.startsWith('http://localhost:') ||
    origin.startsWith('https://localhost:') ||
    origin.startsWith('http://127.0.0.1:') ||
    origin.endsWith('.workers.dev')
  ) {
    return origin;
  }
  return 'https://mananbidawatka.xyz';
}

// Enable CORS for web & Capacitor mobile API routes
app.use(
  '/api/*',
  cors({
    origin: (origin) => resolveAllowedOrigin(origin),
    credentials: true,
    allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Guest-Id'],
    exposeHeaders: ['Set-Cookie']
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

// Task 3: Auth, Prakriti & Avatar Engine routes
app.post('/api/auth/signup', handleSignup);
app.post('/api/auth/login', handleLogin);
app.post('/api/auth/logout', handleLogout);
app.get('/api/auth/me', handleGetMe);
app.post('/api/profile/prakriti', handlePrakritiQuiz);
app.get('/api/avatar', handleGetAvatar);

// Task 4: Voice Logging & Dashboard routes
app.post('/api/voice-log', handleVoiceLog);
app.get('/api/dashboard/today', handleGetTodayDashboard);

// Fallback inside Hono app
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Not Found', 404);
});

const SUBPATH_PREFIX = '/ayurscan';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Redirect bare /ayurscan -> /ayurscan/ so relative ./assets/ & ./manifest.webmanifest resolve cleanly
    if (url.pathname === SUBPATH_PREFIX) {
      return new Response(null, {
        status: 301,
        headers: {
          Location: `${url.origin}${SUBPATH_PREFIX}/${url.search}`
        }
      });
    }

    const hasSubpathPrefix = url.pathname.startsWith(`${SUBPATH_PREFIX}/`);
    let rewrittenUrl = url;
    let rewrittenReq = request;

    // Strip /ayurscan prefix cleanly for dual-mode subpath support
    if (hasSubpathPrefix) {
      let strippedPath = url.pathname.slice(SUBPATH_PREFIX.length) || '/';
      // Serve root HTML directly instead of /index.html so ASSETS doesn't 307-redirect to Location: /
      if (strippedPath === '/index.html') {
        strippedPath = '/';
      }
      rewrittenUrl = new URL(url.toString());
      rewrittenUrl.pathname = strippedPath;
      rewrittenReq = new Request(rewrittenUrl.toString(), request);
    } else if (url.pathname === '/index.html') {
      rewrittenUrl = new URL(url.toString());
      rewrittenUrl.pathname = '/';
      rewrittenReq = new Request(rewrittenUrl.toString(), request);
    }

    const path = rewrittenUrl.pathname;

    // Route API and R2 image endpoints through root Hono app
    if (path.startsWith('/api/') || path === '/api' || path.startsWith('/images/')) {
      return app.fetch(rewrittenReq, env, ctx);
    }

    // Serve static assets with SPA navigation fallback & subpath redirect guard
    if (env.ASSETS) {
      let assetRes = await env.ASSETS.fetch(rewrittenReq);
      if (assetRes.status === 404) {
        const lastSegment = path.split('/').pop() || '';
        const isNavigationRoute = !lastSegment.includes('.');
        if (isNavigationRoute && (rewrittenReq.method === 'GET' || rewrittenReq.method === 'HEAD')) {
          const indexUrl = new URL('/', rewrittenUrl);
          assetRes = await env.ASSETS.fetch(
            new Request(indexUrl.toString(), {
              method: rewrittenReq.method,
              headers: rewrittenReq.headers
            })
          );
        }
      }

      if (hasSubpathPrefix && assetRes.status >= 300 && assetRes.status < 400) {
        const loc = assetRes.headers.get('location');
        if (loc && loc.startsWith('/') && !loc.startsWith(SUBPATH_PREFIX)) {
          const headers = new Headers(assetRes.headers);
          headers.set('Location', `${SUBPATH_PREFIX}${loc}`);
          return new Response(assetRes.body, {
            status: assetRes.status,
            statusText: assetRes.statusText,
            headers
          });
        }
      }

      if (path === '/sw.js' || path === '/registerSW.js') {
        const headers = new Headers(assetRes.headers);
        headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        return new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers
        });
      }

      return assetRes;
    }

    return app.fetch(rewrittenReq, env, ctx);
  }
};

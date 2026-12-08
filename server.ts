import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, LiveServerMessage, Modality, Type } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import {
  createSession,
  createUserAccount,
  deleteSession,
  deleteWebsiteRecord,
  exportDatabaseSnapshot,
  findUserByEmail,
  getDatabaseOverview,
  getUserBySessionToken,
  insertNote,
  listNotes,
  listWebsiteRecords,
  logChatTurn,
  logMediaMetadata,
  logSearchEntry,
  type PublicUser,
  removeNote,
  resetTransientHistory,
  runSafeSelectQuery,
  saveWebsiteRecord,
  toPublicUser,
  updateUserProfile,
  verifyPassword,
} from './server/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_CATEGORIES = [
  'Creative Studio',
  'Modern SaaS',
  'Portfolio',
  'Agency',
  'Business',
  'Education',
  'E-commerce',
  'Blog',
  'Gaming',
] as const;
const ALLOWED_THEMES = ['indigo-violet', 'ocean-blue', 'emerald-slate', 'amber-warm', 'rose-plum', 'hyper-orange', 'monochrome-silver'] as const;
const ALLOWED_FONTS = ['modern', 'editorial', 'minimal'] as const;

type AllowedCategory = (typeof ALLOWED_CATEGORIES)[number];

interface GenerateWebsiteBody {
  prompt?: string;
  category?: string;
  refinement?: string;
  previousSite?: Record<string, unknown>;
}

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

function createAiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('UPSTREAM_TIMEOUT')), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function classifyGeminiError(err: unknown): {
  status: number;
  code: string;
  error: string;
} {
  const message = err instanceof Error ? err.message : 'Unexpected Gemini API error';
  const lower = message.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('invalid api key')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      error: 'The Gemini API key appears invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (lower.includes('403') || lower.includes('permission_denied')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      error: 'Permission denied by Gemini API. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      error: 'Free-tier AI rate limit reached right now. Please wait a moment and try again.',
    };
  }

  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand') || lower.includes('upstream_timeout')) {
    return {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      error: 'Free Gemini model is experiencing brief high demand right now. Please try again in a few seconds.',
    };
  }

  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      error: `Model endpoint not found: ${message}`,
    };
  }

  return {
    status: 500,
    code: 'AI_REQUEST_FAILED',
    error: message,
  };
}

const websiteResponseSchema = {
  type: Type.OBJECT,
  properties: {
    brandName: { type: Type.STRING, description: 'Short memorable brand or website name (2-4 words max).' },
    tagline: { type: Type.STRING, description: 'Concise 1-line subtitle describing what the site offers.' },
    heroHeadline: { type: Type.STRING, description: 'Compelling, clear hero headline (8-12 words max).' },
    heroSubheadline: { type: Type.STRING, description: 'Plain-language value proposition in 1-2 sentences.' },
    primaryCta: { type: Type.STRING, description: 'Action-oriented primary button label (2-3 words).' },
    secondaryCta: { type: Type.STRING, description: 'Secondary anchor button label (2-3 words).' },
    aboutTitle: { type: Type.STRING, description: 'Heading for the About/Story section.' },
    aboutBody: { type: Type.STRING, description: '2-3 sentences explaining the mission or approach in plain human language.' },
    sectionTitle: { type: Type.STRING, description: 'Heading for the main 3-card showcase section (services, portfolio projects, courses, products, or articles).' },
    sectionSubtitle: { type: Type.STRING, description: 'Short 1-sentence subtitle for the showcase section.' },
    items: {
      type: Type.ARRAY,
      description: 'Exactly 3 domain-authentic showcase items tailored to the category and user prompt.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          description: { type: Type.STRING },
          priceOrMeta: { type: Type.STRING, description: 'Price, timeline, reading time, or course duration.' },
          ctaLabel: { type: Type.STRING, description: 'Short 2-word action label for this card.' },
        },
        required: ['id', 'title', 'subtitle', 'description', 'priceOrMeta', 'ctaLabel'],
      },
    },
    highlightMetrics: {
      type: Type.ARRAY,
      description: 'Exactly 3 concrete, realistic proof metrics with units or context.',
      items: {
        type: Type.OBJECT,
        properties: {
          value: { type: Type.STRING },
          label: { type: Type.STRING },
        },
        required: ['value', 'label'],
      },
    },
    testimonial: {
      type: Type.OBJECT,
      properties: {
        quote: { type: Type.STRING },
        author: { type: Type.STRING },
        role: { type: Type.STRING },
      },
      required: ['quote', 'author', 'role'],
    },
    contactTitle: { type: Type.STRING },
    contactSubtitle: { type: Type.STRING },
    contactEmail: { type: Type.STRING },
    footerNote: { type: Type.STRING },
    themeId: {
      type: Type.STRING,
      description: 'Must be one of: indigo-violet, ocean-blue, emerald-slate, amber-warm, rose-plum',
    },
    darkPreview: { type: Type.BOOLEAN, description: 'Whether dark or light surface best suits the brand.' },
    fontVibe: {
      type: Type.STRING,
      description: 'Must be one of: modern, editorial, minimal',
    },
  },
  required: [
    'brandName',
    'tagline',
    'heroHeadline',
    'heroSubheadline',
    'primaryCta',
    'secondaryCta',
    'aboutTitle',
    'aboutBody',
    'sectionTitle',
    'sectionSubtitle',
    'items',
    'highlightMetrics',
    'testimonial',
    'contactTitle',
    'contactSubtitle',
    'contactEmail',
    'footerNote',
    'themeId',
    'darkPreview',
    'fontVibe',
  ],
};

interface DesignDirection {
  id: string;
  name: string;
  spec: string;
}

// Ovvoru generation-um ithula oru direction-a edukkum. Ithu thaan
// "ellame same-aa irukku" problem-a fix pannum.
const DESIGN_DIRECTIONS: DesignDirection[] = [
  {
    id: 'cinematic-dark',
    name: 'Cinematic Dark',
    spec: [
      'Full-viewport hero with an animated backdrop that feels like video: a slow-moving canvas or CSS/SVG aurora, grain, or light-streak loop (no external video files).',
      'Very large display headline (clamp 4rem to 11rem), tight tracking, pairs one expressive display face with one quiet sans.',
      'Floating glass navigation pill (backdrop-filter blur) centered at the top.',
      'Projects shown as a horizontal reel of tall panels with a cursor-following label.',
      'Near-black base but pick an unexpected tint and ONE accent that fits the subject. Not purple gradients.',
      'One orchestrated page-load intro (headline lines rise in sequence). After that, motion only on scroll and hover.',
    ].join(' '),
  },
  {
    id: 'editorial-light',
    name: 'Editorial Light',
    spec: [
      'Light paper-like surface (a cool or slightly tinted white, not beige) with large high-contrast serif headlines and a clean grotesk for body.',
      'Asymmetric 12-column grid, generous whitespace, oversized pull-quote style intro.',
      'Projects as a typographic index list: big titles in rows, hovering a row reveals a floating preview made from CSS art or inline SVG.',
      'Thin rules only where they separate real content. No decorative numbering.',
      'Subtle scroll-linked parallax on one hero element only.',
    ].join(' '),
  },
  {
    id: 'bento-grid',
    name: 'Bento Grid',
    spec: [
      'Whole page after the hero is a bento grid of tiles with deliberately different sizes and radii by hierarchy.',
      'Tiles: intro, 3-4 projects, skills, a live-feeling clock or status tile, contact, tiny interactive tile (toggle, hover reveal, or counter).',
      'Each tile has its own surface treatment (solid, gradient mesh, outlined, image-like SVG pattern) so it does not look like identical cards.',
      'Rounded, soft, confident colors chosen for the subject. Tiles animate in with a short stagger once.',
    ].join(' '),
  },
  {
    id: 'brutalist-bold',
    name: 'Brutalist Bold',
    spec: [
      'Loud typographic layout: giant condensed or heavy grotesk type that fills the width, thick 3-4px borders, hard offset shadows, zero gradients.',
      'Two or three clashing flat colors on a stark background. Marquee strip with the person or brand name.',
      'Projects as stacked slabs that invert colors on hover.',
      'Cursor-aware details welcome (custom cursor, hover swaps). Everything feels intentional, not messy.',
    ].join(' '),
  },
  {
    id: 'parallax-depth',
    name: 'Parallax Depth',
    spec: [
      'Layered parallax hero built from CSS/SVG shapes at different scroll speeds (GSAP ScrollTrigger scrub).',
      'One pinned storytelling section where content changes as the user scrolls.',
      'Project cards with CSS 3D tilt following the mouse.',
      'Atmospheric palette (dusk, ocean, desert, or similar) chosen from the subject matter, with depth via blur and overlap.',
    ].join(' '),
  },
  {
    id: 'split-scroll',
    name: 'Split Scroll',
    spec: [
      'Two-column layout: a sticky left panel with name, role, and nav; right column scrolls through work, about, and contact.',
      'Kinetic typography: the role line cycles or the headline weight/width shifts with scroll (variable font axes if available on Google Fonts).',
      'Project entries are wide rows with a hover-expanding detail area.',
      'Calm, high-craft palette with one saturated accent used sparingly.',
    ].join(' '),
  },
];

function pickDesignDirection(requestedId?: string, avoidId?: string): DesignDirection {
  const requested = DESIGN_DIRECTIONS.find((d) => d.id === requestedId);
  if (requested) return requested;
  const pool = DESIGN_DIRECTIONS.filter((d) => d.id !== avoidId);
  return pool[Math.floor(Math.random() * pool.length)];
}

function buildHtmlSystemInstruction(direction: DesignDirection): string {
  return [
    'You are a senior web designer at a studio known for giving every client a distinct identity. You output ONE complete, self-contained HTML file and nothing else.',
    '',
    'OUTPUT RULES',
    '- Return raw HTML only, starting with <!DOCTYPE html> and ending with </html>. No markdown fences, no commentary.',
    '- Single file: inline <style> and <script>. Allowed external resources: Google Fonts (<link>), and GSAP + ScrollTrigger from https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/. Nothing else.',
    '- No external images or video URLs (they break). Build visuals with CSS, inline SVG, or canvas. No placeholder boxes that say "image here".',
    '- Fully responsive down to 360px. Visible keyboard focus. Respect prefers-reduced-motion by disabling non-essential animation.',
    '- Write real, specific copy for the subject in plain English. No lorem ipsum. Avoid the words supercharge, empower, unlock, elevate, seamless.',
    '- Include the sections the brief needs (for a portfolio: hero, selected work, about, skills or services, contact). Contact can use a mailto link.',
    '',
    'DESIGN DIRECTION (follow closely): ' + direction.name,
    direction.spec,
    '',
    'AVOID THESE GENERIC TELLS',
    '- Default purple/indigo gradient hero, or a centered hero followed by three identical rounded cards.',
    '- Inter/Roboto/Arial as the only typeface. Pick fonts that suit the subject.',
    '- One word in a headline colored or italicized as the accent trick.',
    '- Tracked-out ALL-CAPS eyebrow label above every heading, 01/02/03 numbering on non-sequential content, arrows appended to every button.',
    '- Fade-and-slide-up on every section and hover lift on every card. Spend motion in one or two memorable moments.',
    '',
    'BEFORE WRITING CODE, silently decide: 4-6 named hex colors, the font pairing, and the one memorable element. Then build to that plan.',
  ].join('\n');
}

function extractHtmlDocument(raw: string): string | null {
  let text = raw.trim();
  text = text.replace(/^```(?:html)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = text.search(/<!doctype html|<html/i);
  const end = text.toLowerCase().lastIndexOf('</html>');
  if (start === -1 || end === -1) return null;
  return text.slice(start, end + '</html>'.length);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 80,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      code: 'RATE_LIMITED',
      error: 'Too many requests in a short window. Please wait a few seconds and try again.',
    },
  });

  app.use('/api', apiLimiter);

  const extractSessionToken = (req: express.Request): string | null => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
      return authHeader.slice(7).trim() || null;
    }
    const rawCookie = req.headers.cookie;
    if (typeof rawCookie === 'string') {
      const cookies = rawCookie.split(';');
      for (const pair of cookies) {
        const idx = pair.indexOf('=');
        if (idx > 0 && pair.slice(0, idx).trim() === 'buildsmart_session') {
          return decodeURIComponent(pair.slice(idx + 1).trim()) || null;
        }
      }
    }
    return null;
  };

  const getRequestUser = (req: express.Request): PublicUser | null => {
    const token = extractSessionToken(req);
    return getUserBySessionToken(token);
  };

  const setSessionCookie = (res: express.Response, token: string, expiresAt: string) => {
    const isHttps = process.env.NODE_ENV === 'production';
    res.setHeader(
      'Set-Cookie',
      `buildsmart_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Expires=${new Date(
        expiresAt
      ).toUTCString()}${isHttps ? '; Secure' : ''}`
    );
  };

  const clearSessionCookie = (res: express.Response) => {
    res.setHeader(
      'Set-Cookie',
      'buildsmart_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'
    );
  };

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getConfiguredApiKey()),
      mapsConfigured: true,
      databaseReady: true,
      authReady: true,
      freeTierOnly: true,
      cloudBillingRequired: false,
    });
  });

  app.get('/api/capabilities', (_req, res) => {
    const aiConfigured = Boolean(getConfiguredApiKey());
    res.json({
      ok: true,
      freeTierOnly: true,
      cloudBillingRequired: false,
      aiConfigured,
      mapsConfigured: true,
      databaseReady: true,
      authReady: true,
      mapsEngine: 'OpenStreetMap + Leaflet + OSRM (Free)',
      searchEngine: 'Wikipedia + DuckDuckGo + Free Gemini',
      storageEngine: 'Node.js SQLite SQL Engine + Server Sessions (Free)',
      browserCreativeTools: true,
      freeTierModels: {
        chat: 'gemini-4-hydrogen',
        search: 'gemini-4-hydrogen',
        mapsAgent: 'gemini-4-hydrogen',
        transcribe: 'gemini-3.5-transcribe',
        liveTranscribe: 'gemini-3.5-transcribe-live',
        liveVoice: 'gemini-3.8-live',
        tts: 'gemini-3.8-flash-lite-tts',
      },
    });
  });

  // 1. Existing BuildSmart Website Builder Route
  app.post('/api/generate-website', async (req, res) => {
    const body = (req.body || {}) as GenerateWebsiteBody;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const rawCategory = typeof body.category === 'string' ? body.category : 'Business';
    const category: AllowedCategory = ALLOWED_CATEGORIES.includes(rawCategory as AllowedCategory)
      ? (rawCategory as AllowedCategory)
      : 'Business';
    const refinement = typeof body.refinement === 'string' ? body.refinement.trim() : '';

    if (!prompt && !refinement) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please enter a short description of the website you want to build.',
      });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error:
          'No Gemini API key is configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets (or .env) for live AI generation, or click "Use Instant Prototype" to test immediately.',
      });
      return;
    }

    try {
      const ai = createAiClient(apiKey);
      const userInstruction =
        refinement && body.previousSite
          ? `Original website description: "${prompt}"\nCategory: ${category}\nCurrent website JSON:\n${JSON.stringify(body.previousSite)}\n\nPlease update and regenerate this website applying the user's refinement request: "${refinement}". Keep everything cohesive and accurate.`
          : `Website Category: ${category}\nUser Website Description: "${prompt}"\n\nGenerate a complete, authentic, beginner-friendly website structure tailored specifically to this description.`;

      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userInstruction,
          config: {
            systemInstruction:
              'You are BuildSmart AI, a premier motion-first web designer and copywriter helping beginners with zero coding knowledge launch distinctive, production-grade websites inspired by modern design systems like MotionSite.ai. Analyze the user prompt to determine the target audience, brand personality, content hierarchy, and motion strategy. Write warm, concrete, domain-authentic copy in plain English. Avoid corporate buzzwords like "supercharge", "empower", "unlock", or "elevate". Ensure headlines, items, metrics, testimonials, and contact info feel realistic, distinctive, and tailored to the chosen category. Never include HTML tags in JSON string values.',
            responseMimeType: 'application/json',
            responseSchema: websiteResponseSchema,
          },
        }),
        11000
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          code: 'EMPTY_RESPONSE',
          error: 'The AI returned an empty response. Please try generating again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const safeTheme = ALLOWED_THEMES.includes(parsed.themeId as (typeof ALLOWED_THEMES)[number])
        ? parsed.themeId
        : 'indigo-violet';
      const safeFont = ALLOWED_FONTS.includes(parsed.fontVibe as (typeof ALLOWED_FONTS)[number])
        ? parsed.fontVibe
        : 'modern';

      const finalSite = {
        ...parsed,
        category,
        themeId: safeTheme,
        fontVibe: safeFont,
      };

      try {
        const authUser = getRequestUser(req);
        saveWebsiteRecord({
          userId: authUser?.id ?? null,
          brandName: String(parsed.brandName || 'BuildSmart Site'),
          category,
          prompt: prompt || refinement || category,
          siteJson: finalSite,
        });
      } catch {
        // Non-blocking DB logging
      }

      res.json({
        website: finalSite,
      });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({
        code: mapped.code,
        error: mapped.error,
      });
    }
  });

  let lastDirectionId: string | undefined;

  app.post('/api/generate-website-html', async (req, res) => {
    const body = (req.body || {}) as {
      prompt?: string;
      category?: string;
      styleId?: string;
      refinement?: string;
      previousHtml?: string;
    };
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const refinement = typeof body.refinement === 'string' ? body.refinement.trim() : '';
    const category = typeof body.category === 'string' ? body.category : 'Portfolio';

    if (!prompt && !refinement) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please enter a short description of the website you want to build.',
      });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'No Gemini API key is configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const direction = pickDesignDirection(body.styleId, lastDirectionId);
    lastDirectionId = direction.id;

    const contents =
      refinement && typeof body.previousHtml === 'string' && body.previousHtml.length > 0
        ? 'Here is the current website HTML:\n' +
          body.previousHtml.slice(0, 120000) +
          '\n\nApply this change and return the full updated HTML file: "' +
          refinement +
          '". Keep the same design direction and everything else intact.'
        : 'Website category: ' + category + '\nBrief: "' + prompt + '"\n\nDesign and build the complete website.';

    try {
      const ai = createAiClient(apiKey);
      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction: buildHtmlSystemInstruction(direction),
            temperature: 1,
            maxOutputTokens: 24000,
          },
        }),
        90000
      );

      const html = extractHtmlDocument(response.text ?? '');
      if (!html) {
        res.status(502).json({
          code: 'INVALID_HTML',
          error: 'The AI did not return a complete HTML page. Please try generating again.',
        });
        return;
      }

      res.json({ html, styleId: direction.id, styleName: direction.name });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.error });
    }
  });

  // 2. Veenus AI Multi-Turn Chatbot Route
  app.post('/api/chat', async (req, res) => {
    const body = (req.body || {}) as {
      messages?: Array<{ role?: string; text?: string }>;
      systemContext?: string;
    };

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const cleaned = rawMessages
      .filter(
        (m): m is { role: 'user' | 'model'; text: string } =>
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-24);

    if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please enter a message for Veenus to answer.',
      });
      return;
    }

    const buildLocalChatFallback = (question: string, contextText?: string): string => {
      const lower = question.toLowerCase();
      const ctxNote = contextText?.trim()
        ? `\n\nKeeping your project context in mind ("${contextText.trim().slice(0, 140)}"):`
        : '';

      if (lower.includes('headline') || lower.includes('copy') || lower.includes('portfolio')) {
        return `Here is a step-by-step formula from Veenus to write clear, high-trust headlines:${ctxNote}\n\n1. Lead with the outcome: Say who you help and what result they get in under 10 words.\n2. Add a plain-English subheadline: Explain how it works in 1 concise sentence without buzzwords.\n3. Pair with 1 concrete proof metric: e.g., "14+ shipped client websites" or "Delivered in 48 hours".\n4. Use an action-oriented button label: e.g., "View Selected Work" or "Book a Free Intro Call".`;
      }

      if (lower.includes('product') || lower.includes('pricing') || lower.includes('tier')) {
        return `Here are 3 clean product & pricing tier ideas you can use right away:${ctxNote}\n\n1. Starter ($19–$29): Core template, quick-start checklist, and instant digital download.\n2. Pro Bundle ($49–$79): Full toolkit, editable source files, and 3 customizable layout presets.\n3. Studio / Team ($129+): Everything in Pro plus 1-on-1 setup guidance and priority updates.`;
      }

      if (lower.includes('trust') || lower.includes('landing page') || lower.includes('bakery') || lower.includes('website')) {
        return `Here is a practical step-by-step launch plan for your website:${ctxNote}\n\n1. Pick your category in the Website Builder and enter a 1–2 sentence description of what you offer.\n2. Highlight 3 specific offerings or menu items with transparent pricing or timelines.\n3. Add real proof points (hours, location, customer quote, and direct email contact).\n4. Preview both Desktop and Mobile layouts, then click "Export HTML" or "Download Package (.zip)" to publish anywhere for free.`;
      }

      return `Here is a quick step-by-step response from Veenus (built-in assistant while live Gemini handles high demand):${ctxNote}\n\n1. Focus on your main goal for "${question.slice(0, 90)}" and break it into 3 small actions.\n2. Use the Website Builder on the home tab to generate a tailored layout in seconds.\n3. Open any of the 13 free tools in the AI Dashboard (Search, OpenStreetMap, Image/Video/Music Studios, or Local SQL) to enrich your project.`;
    };

    const apiKey = getConfiguredApiKey();
    const latestMessage = cleaned[cleaned.length - 1].text.slice(0, 6000);
    const authUser = getRequestUser(req);

    const persistChat = (replyText: string) => {
      try {
        logChatTurn(authUser?.id ?? null, 'user', latestMessage);
        logChatTurn(authUser?.id ?? null, 'model', replyText);
      } catch {
        // Non-blocking DB log
      }
    };

    if (!apiKey) {
      const fallbackReply = buildLocalChatFallback(latestMessage, body.systemContext);
      persistChat(fallbackReply);
      res.json({
        reply: fallbackReply,
        model: 'veenus-local-fallback',
        fallback: true,
      });
      return;
    }

    try {
      const ai = createAiClient(apiKey);
      const historyMessages = cleaned.slice(0, -1).map((m) => ({
        role: m.role,
        parts: [{ text: m.text.slice(0, 6000) }],
      }));

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: historyMessages,
        config: {
          systemInstruction: `You are Veenus, the smart AI assistant for BuildSmart AI (Founded by Veenus). You help beginners and creators step-by-step with building websites, troubleshooting ideas, writing copy, planning features, and answering questions clearly in plain, helpful language. Remember the full conversation context. When giving step-by-step help, use crisp numbered steps.${body.systemContext ? `\nContext: ${body.systemContext.slice(0, 600)}` : ''}`,
        },
      });

      const response = await withTimeout(chat.sendMessage({ message: latestMessage }), 10000);
      const reply = (response.text ?? '').trim();
      if (!reply) {
        const fallbackReply = buildLocalChatFallback(latestMessage, body.systemContext);
        persistChat(fallbackReply);
        res.json({
          reply: fallbackReply,
          model: 'veenus-local-fallback',
          fallback: true,
        });
        return;
      }

      persistChat(reply);
      res.json({ reply, model: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      if (mapped.status === 503 || mapped.status === 429) {
        const fallbackReply = buildLocalChatFallback(latestMessage, body.systemContext);
        persistChat(fallbackReply);
        res.json({
          reply: fallbackReply,
          model: 'veenus-local-fallback',
          fallback: true,
        });
        return;
      }
      res.status(mapped.status).json({
        code: mapped.code,
        error: mapped.error,
      });
    }
  });

  // 3. Free Web Search & Fact Verification (Wikipedia Public API + DuckDuckGo Instant Answer + Free Gemini Synthesis)
  app.post('/api/search', async (req, res) => {
    const body = (req.body || {}) as { query?: string; mode?: string };
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    const mode = typeof body.mode === 'string' ? body.mode : 'general';

    if (!query || query.length > 1000) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please enter a search question (up to 1000 characters).',
      });
      return;
    }

    const modeHint =
      mode === 'news'
        ? 'Focus on recent context, timeline facts, and clear summaries.'
        : mode === 'facts'
          ? 'Verify facts carefully from the provided sources and note any uncertainty.'
          : 'Provide a clear, accurate, plain-English overview.';

    const decodeEntities = (str: string) =>
      str
        .replace(/<[^>]+>/g, '')
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>');

    try {
      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query
      )}&utf8=&format=json&srlimit=5`;
      const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
        query
      )}&format=json&no_html=1&skip_disambig=1`;

      const [wikiRes, ddgRes] = await Promise.allSettled([
        withTimeout(
          fetch(wikiUrl, { headers: { 'User-Agent': 'BuildSmartAI/1.0 (Free Educational Tool)' } }),
          5000
        ),
        withTimeout(
          fetch(ddgUrl, { headers: { 'User-Agent': 'BuildSmartAI/1.0 (Free Educational Tool)' } }),
          5000
        ),
      ]);

      const sources: Array<{ title: string; uri: string; snippet: string }> = [];
      const seenUris = new Set<string>();

      if (ddgRes.status === 'fulfilled' && ddgRes.value.ok) {
        try {
          const ddgJson = (await ddgRes.value.json()) as {
            Heading?: string;
            AbstractText?: string;
            AbstractURL?: string;
            RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
          };
          if (ddgJson.AbstractText && ddgJson.AbstractURL && !seenUris.has(ddgJson.AbstractURL)) {
            seenUris.add(ddgJson.AbstractURL);
            sources.push({
              title: `${ddgJson.Heading || query} — DuckDuckGo Instant Reference`,
              uri: ddgJson.AbstractURL,
              snippet: decodeEntities(ddgJson.AbstractText),
            });
          }
          for (const topic of (ddgJson.RelatedTopics || []).slice(0, 2)) {
            if (topic.Text && topic.FirstURL && !seenUris.has(topic.FirstURL)) {
              seenUris.add(topic.FirstURL);
              sources.push({
                title: topic.Text.split(' - ')[0]?.slice(0, 64) || 'Related Reference',
                uri: topic.FirstURL,
                snippet: decodeEntities(topic.Text),
              });
            }
          }
        } catch {
          // ignore malformed DuckDuckGo body
        }
      }

      if (wikiRes.status === 'fulfilled' && wikiRes.value.ok) {
        const wikiJson = (await wikiRes.value.json()) as {
          query?: { search?: Array<{ title?: string; snippet?: string }> };
        };
        for (const h of (wikiJson.query?.search ?? []).slice(0, 5)) {
          if (!h.title) continue;
          const uri = `https://en.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, '_'))}`;
          if (!seenUris.has(uri)) {
            seenUris.add(uri);
            sources.push({
              title: `${h.title} — Wikipedia`,
              uri,
              snippet: decodeEntities(h.snippet || ''),
            });
          }
        }
      }

      const contextText = sources
        .map((s, idx) => `[${idx + 1}] ${s.title}: ${s.snippet}`)
        .join('\n');

      let answer = '';
      const apiKey = getConfiguredApiKey();
      if (apiKey) {
        try {
          const ai = createAiClient(apiKey);
          const synth = await withTimeout(
            ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: `${modeHint}\n\nUser Question: "${query}"\n\nRetrieved Free Public Source Snippets:\n${contextText || 'No snippets found.'}\n\nWrite a clear, factual summary grounded in the snippets above (using bracketed citation numbers like [1], [2] where relevant).`,
            }),
            8000
          );
          answer = (synth.text ?? '').trim();
        } catch {
          answer = '';
        }
      }

      if (!answer) {
        answer =
          sources.length > 0
            ? `Here are the top verified public reference summaries for "${query}":\n\n${sources
                .map((s, i) => `[${i + 1}] ${s.title}\n${s.snippet}`)
                .join('\n\n')}`
            : `No public reference results were found for "${query}". Try searching with shorter keywords.`;
      }

      const cleanSources = sources.map(({ title, uri }) => ({ title, uri }));
      try {
        const authUser = getRequestUser(req);
        logSearchEntry({
          userId: authUser?.id ?? null,
          query,
          mode,
          answer,
          sources: cleanSources,
        });
      } catch {
        // Non-blocking DB log
      }

      res.json({
        answer,
        webSearchQueries: [query],
        sources: cleanSources,
        model: apiKey && answer ? 'Wikipedia + DuckDuckGo + Free Gemini' : 'Wikipedia + DuckDuckGo (Free)',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Search error';
      res.status(500).json({
        code: 'SEARCH_FAILED',
        error: `Could not complete free search lookup: ${msg}`,
      });
    }
  });

  // 4A. Free OpenStreetMap Nominatim Place Search Proxy (Zero API Keys / Zero Billing)
  app.get('/api/maps/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q || q.length > 250) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Enter a place or address to search.' });
      return;
    }

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(
        q
      )}`;
      const upstream = await withTimeout(
        fetch(url, {
          headers: {
            'User-Agent': 'BuildSmartAI/1.0 (Free OpenStreetMap Explorer)',
            Accept: 'application/json',
          },
        }),
        6000
      );
      if (!upstream.ok) {
        res.status(502).json({ code: 'OSM_ERROR', error: 'OpenStreetMap Nominatim search temporarily unavailable.' });
        return;
      }
      const raw = (await upstream.json()) as Array<{
        place_id?: number;
        display_name?: string;
        name?: string;
        type?: string;
        class?: string;
        lat?: string;
        lon?: string;
      }>;

      const places = raw
        .filter((item) => item.lat && item.lon)
        .map((item) => ({
          id: String(item.place_id || `${item.lat},${item.lon}`),
          name: item.name || (item.display_name || '').split(',')[0] || q,
          address: item.display_name || q,
          category: item.type || item.class || 'place',
          lat: Number(item.lat),
          lng: Number(item.lon),
          osmUrl: `https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lon}#map=16/${item.lat}/${item.lon}`,
        }));

      res.json({ places });
    } catch (err: unknown) {
      res.status(500).json({
        code: 'OSM_SEARCH_FAILED',
        error: err instanceof Error ? err.message : 'Failed to query OpenStreetMap search.',
      });
    }
  });

  // 4B. Free OSRM Turn-by-Turn Routing Proxy (Zero API Keys / Zero Billing)
  app.get('/api/maps/route', async (req, res) => {
    const fromLat = Number(req.query.fromLat);
    const fromLon = Number(req.query.fromLon);
    const toLat = Number(req.query.toLat);
    const toLon = Number(req.query.toLon);
    const rawMode = typeof req.query.mode === 'string' ? req.query.mode.toLowerCase() : 'driving';
    const profile = rawMode === 'walking' ? 'foot' : rawMode === 'cycling' ? 'bicycle' : 'driving';

    if (
      !Number.isFinite(fromLat) ||
      !Number.isFinite(fromLon) ||
      !Number.isFinite(toLat) ||
      !Number.isFinite(toLon)
    ) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Valid origin and destination coordinates are required.' });
      return;
    }

    try {
      const url = `https://router.project-osrm.org/route/v1/${profile}/${fromLon},${fromLat};${toLon},${toLat}?overview=full&geometries=geojson&steps=true`;
      const upstream = await withTimeout(
        fetch(url, { headers: { 'User-Agent': 'BuildSmartAI/1.0 (Free OSRM Router)' } }),
        7000
      );
      if (!upstream.ok) {
        res.status(502).json({ code: 'OSRM_ERROR', error: 'Free routing service is temporarily unavailable.' });
        return;
      }
      const data = (await upstream.json()) as {
        code?: string;
        routes?: Array<{
          distance?: number;
          duration?: number;
          geometry?: { coordinates?: Array<[number, number]> };
          legs?: Array<{
            steps?: Array<{
              name?: string;
              distance?: number;
              maneuver?: { type?: string; modifier?: string };
            }>;
          }>;
        }>;
      };

      const route = data.routes?.[0];
      if (!route) {
        res.status(404).json({ code: 'NO_ROUTE', error: 'No drivable/walkable route found between these points.' });
        return;
      }

      const coordinates = (route.geometry?.coordinates || []).map(([lon, lat]) => [lat, lon] as [number, number]);
      const steps = (route.legs?.[0]?.steps || []).slice(0, 12).map((s) => {
        const action = [s.maneuver?.type, s.maneuver?.modifier].filter(Boolean).join(' ');
        const road = s.name ? ` onto ${s.name}` : '';
        const dist = s.distance ? ` (${Math.round(s.distance)}m)` : '';
        return `${action || 'Continue'}${road}${dist}`.trim();
      });

      res.json({
        distanceKm: ((route.distance ?? 0) / 1000).toFixed(2),
        durationMins: Math.max(1, Math.round((route.duration ?? 0) / 60)),
        coordinates,
        steps,
      });
    } catch (err: unknown) {
      res.status(500).json({
        code: 'ROUTE_FAILED',
        error: err instanceof Error ? err.message : 'Unable to compute route.',
      });
    }
  });

  // 4C. Free Location & Maps AI Assistant (OpenStreetMap Nominatim + Free Gemini Assistant)
  app.post('/api/maps-agent', async (req, res) => {
    const body = (req.body || {}) as {
      prompt?: string;
      latLng?: { latitude?: number; longitude?: number };
    };
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

    if (!prompt || prompt.length > 1000) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please enter a place, route, or local assistance question.',
      });
      return;
    }

    const hasValidLatLng =
      body.latLng &&
      typeof body.latLng.latitude === 'number' &&
      typeof body.latLng.longitude === 'number' &&
      Number.isFinite(body.latLng.latitude) &&
      Number.isFinite(body.latLng.longitude);

    let osmPlaces: Array<{ title: string; uri: string; reviewSnippets?: string[] }> = [];
    try {
      const cleanQuery = prompt
        .replace(/^(best|top|find|show|good|quiet|where|directions to)\s+/i, '')
        .slice(0, 100);
      const osmUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&q=${encodeURIComponent(
        cleanQuery
      )}`;
      const osmRes = await withTimeout(
        fetch(osmUrl, { headers: { 'User-Agent': 'BuildSmartAI/1.0 (Free OSM Assistant)' } }),
        4000
      );
      if (osmRes.ok) {
        const items = (await osmRes.json()) as Array<{
          display_name?: string;
          name?: string;
          lat?: string;
          lon?: string;
          type?: string;
        }>;
        osmPlaces = items
          .filter((i) => i.lat && i.lon)
          .map((i) => ({
            title: i.name || (i.display_name || '').split(',')[0] || 'OpenStreetMap Place',
            uri: `https://www.openstreetmap.org/?mlat=${i.lat}&mlon=${i.lon}#map=16/${i.lat}/${i.lon}`,
            reviewSnippets: i.display_name ? [i.display_name] : [],
          }));
      }
    } catch {
      osmPlaces = [];
    }

    const apiKey = getConfiguredApiKey();
    let answer = '';
    if (apiKey) {
      try {
        const ai = createAiClient(apiKey);
        const locationNote = hasValidLatLng
          ? `User reference coordinates: (${body.latLng!.latitude!.toFixed(4)}, ${body.latLng!.longitude!.toFixed(4)}). `
          : '';
        const osmNote =
          osmPlaces.length > 0
            ? `Matching OpenStreetMap places:\n${osmPlaces
                .map((p, idx) => `${idx + 1}. ${p.title} (${p.reviewSnippets?.[0] || ''})`)
                .join('\n')}\n\n`
            : '';
        const aiRes = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `${locationNote}${osmNote}Help the user clearly and practically with this location, itinerary, or directions request:\n\n"${prompt}"`,
          }),
          8000
        );
        answer = (aiRes.text ?? '').trim();
      } catch {
        answer = '';
      }
    }

    if (!answer) {
      answer =
        osmPlaces.length > 0
          ? `Here are matching free OpenStreetMap locations for "${prompt}":\n\n${osmPlaces
              .map((p, i) => `${i + 1}. ${p.title} — ${p.reviewSnippets?.[0] || 'View on OpenStreetMap'}`)
              .join('\n')}`
          : `Use the OpenStreetMap search bar on the left to pin specific neighborhoods, landmarks, or street addresses and calculate free turn-by-turn routes via OSRM.`;
    }

    res.json({
      answer,
      places: osmPlaces,
      model: apiKey && answer ? 'OpenStreetMap + Free Gemini' : 'OpenStreetMap Nominatim (Free)',
    });
  });

  // 5. Audio File Transcription
  app.post('/api/transcribe-audio', async (req, res) => {
    const body = (req.body || {}) as {
      audioBase64?: string;
      mimeType?: string;
      languageHint?: string;
      includeTimestamps?: boolean;
    };
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : 'audio/webm';

    if (!audioBase64) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'No audio data received.' });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'GEMINI_API_KEY is required in Settings > Secrets for server audio transcription.',
      });
      return;
    }

    try {
      const ai = createAiClient(apiKey);
      const instructionParts = [
        'Transcribe the speech in this audio accurately into clean, well-punctuated text.',
      ];
      if (body.languageHint) {
        instructionParts.push(`Language hint: ${body.languageHint}.`);
      }
      if (body.includeTimestamps) {
        instructionParts.push('Include speaker labels or section timestamps where natural.');
      }

      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              { inlineData: { mimeType, data: audioBase64 } },
              { text: instructionParts.join(' ') },
            ],
          },
        }),
        14000
      );

      res.json({
        transcript: (response.text ?? '').trim(),
        model: 'gemini-3.5-transcribe',
      });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({
        code: mapped.code,
        error: `Could not transcribe audio: ${mapped.error}`,
      });
    }
  });

  // 6. Free Creative AI Helpers (Uses free-tier gemini-4-hydrogen only, zero Cloud Billing)
  app.post('/api/creative/storyboard', async (req, res) => {
    const body = (req.body || {}) as { prompt?: string };
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Please enter a script or topic.' });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'GEMINI_API_KEY is not configured. Using local storyboard slides instead.',
      });
      return;
    }

    try {
      const ai = createAiClient(apiKey);
      const schema = {
        type: Type.OBJECT,
        properties: {
          slides: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                caption: { type: Type.STRING },
                accentHex: { type: Type.STRING },
              },
              required: ['headline', 'caption', 'accentHex'],
            },
          },
        },
        required: ['slides'],
      };
      const result = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Break this text or script into 4 concise video storyboard slides (short 4-7 word headline, 1-sentence caption, and a hex color like #6366F1 or #0EA5E9):\n\n"${prompt.slice(0, 2000)}"`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: schema,
          },
        }),
        8000
      );
      const parsed = JSON.parse((result.text ?? '{}').trim()) as {
        slides?: Array<{ headline: string; caption: string; accentHex: string }>;
      };
      res.json({ slides: (parsed.slides ?? []).slice(0, 5), model: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.error });
    }
  });

  app.post('/api/creative/music-score', async (req, res) => {
    const body = (req.body || {}) as { prompt?: string; genre?: string; mood?: string };
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Please describe the track idea.' });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'GEMINI_API_KEY is not configured. Using built-in synth presets instead.',
      });
      return;
    }

    try {
      const ai = createAiClient(apiKey);
      const schema = {
        type: Type.OBJECT,
        properties: {
          bpm: { type: Type.NUMBER },
          scaleNotes: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
            description: '4 to 8 MIDI note numbers between 48 and 76',
          },
          lyrics: { type: Type.STRING, description: 'Short 4-8 line lyric or liner note' },
        },
        required: ['bpm', 'scaleNotes', 'lyrics'],
      };
      const result = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Compose a synthesizer blueprint for: Genre=${body.genre || 'Ambient'}, Mood=${body.mood || 'Warm'}, Prompt="${prompt.slice(0, 800)}". Choose BPM (70-135), 6 melodic MIDI notes (48-76), and short original lyrics or liner notes.`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: schema,
          },
        }),
        8000
      );
      const parsed = JSON.parse((result.text ?? '{}').trim()) as {
        bpm?: number;
        scaleNotes?: number[];
        lyrics?: string;
      };
      res.json({
        bpm: Math.max(70, Math.min(140, Math.round(parsed.bpm || 96))),
        scaleNotes:
          Array.isArray(parsed.scaleNotes) && parsed.scaleNotes.length >= 4
            ? parsed.scaleNotes.slice(0, 8)
            : [60, 64, 67, 71, 69, 64],
        lyrics: (parsed.lyrics || '').trim(),
        model: 'gemini-4-hydrogen',
      });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.error });
    }
  });

  // 9. Existing Veenus Voice Assistant Route
  app.post('/api/veenus-assistant', async (req, res) => {
    const body = (req.body || {}) as {
      message?: string;
      currentCategory?: string;
      hasSite?: boolean;
      currentBrandName?: string;
      voiceEnabled?: boolean;
    };

    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Please say or type a message for Veenus.' });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured yet. Using built-in voice commands.',
      });
      return;
    }

    try {
      const ai = createAiClient(apiKey);
      const assistantSchema = {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Friendly, helpful 1-2 sentence spoken response from Veenus in plain beginner-friendly English.',
          },
          actionType: {
            type: Type.STRING,
            description:
              'Must be one of: none, generate_website, set_category, load_sample, set_viewport, set_dark_preview, toggle_inline_edit',
          },
          category: {
            type: Type.STRING,
            description: 'Optional category: Business, Portfolio, Education, E-commerce, or Blog',
          },
          prompt: {
            type: Type.STRING,
            description: 'Website description to generate if actionType is generate_website.',
          },
          viewport: {
            type: Type.STRING,
            description: 'Optional viewport if actionType is set_viewport: desktop, tablet, or mobile.',
          },
          darkPreview: {
            type: Type.BOOLEAN,
            description: 'Optional darkPreview flag if actionType is set_dark_preview.',
          },
        },
        required: ['reply', 'actionType'],
      };

      const contextText = `User current category: ${body.currentCategory || 'Business'}\nHas active preview: ${Boolean(body.hasSite)}\nCurrent preview brand: ${body.currentBrandName || 'None'}\nUser request: "${message}"`;

      const chatResponse = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: contextText,
          config: {
            systemInstruction:
              'You are Veenus, the friendly voice assistant inside BuildSmart AI, a beginner-friendly website builder. Answer in 1 to 2 short, warm, clear sentences suitable for speaking aloud. Whenever the user asks to create/build a website, switch categories, preview a sample, change desktop/tablet/mobile view, toggle dark/light preview, or turn on text editing, choose the matching actionType and parameters.',
            responseMimeType: 'application/json',
            responseSchema: assistantSchema,
          },
        }),
        9000
      );

      const raw = (chatResponse.text ?? '').trim();
      const parsed = JSON.parse(raw || '{}') as {
        reply?: string;
        actionType?: string;
        category?: string;
        prompt?: string;
        viewport?: string;
        darkPreview?: boolean;
      };

      const replyText =
        parsed.reply?.trim() || "I'm Veenus! Tell me what kind of website you'd like to build.";

      let audioBase64: string | null = null;
      if (body.voiceEnabled !== false) {
        try {
          const ttsResponse = await withTimeout(
            ai.models.generateContent({
              model: 'gemini-3.8-flash-lite-tts',
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: replyText,
                      speechMetadata: {
                        style: 'Warm, clear, friendly guide for beginners',
                      },
                    },
                  ],
                },
              ],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                  },
                },
              },
            }),
            5000
          );

          const inlineAudio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (typeof inlineAudio === 'string' && inlineAudio.length > 0) {
            audioBase64 = inlineAudio;
          }
        } catch {
          audioBase64 = null;
        }
      }

      res.json({
        reply: replyText,
        action: {
          type: parsed.actionType || 'none',
          category: parsed.category,
          prompt: parsed.prompt,
          viewport: parsed.viewport,
          darkPreview: parsed.darkPreview,
        },
        audioBase64,
      });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({
        code: mapped.code,
        error: mapped.error,
      });
    }
  });

  // 10. Authentication & Session Routes (Node.js crypto scrypt + SQLite sessions, zero billing)
  app.get('/api/auth/me', (req, res) => {
    const user = getRequestUser(req);
    res.json({ user });
  });

  app.post('/api/auth/register', (req, res) => {
    const body = (req.body || {}) as {
      displayName?: string;
      email?: string;
      password?: string;
      role?: string;
      organization?: string;
    };

    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!displayName || displayName.length < 2) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Please enter a display name (at least 2 characters).' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Please enter a valid email address.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Password must be at least 6 characters long.' });
      return;
    }

    const existing = findUserByEmail(email);
    if (existing) {
      res.status(409).json({ code: 'EMAIL_EXISTS', error: 'An account with this email already exists. Try signing in.' });
      return;
    }

    const user = createUserAccount({
      displayName,
      email,
      password,
      role: body.role,
      organization: body.organization,
    });
    const session = createSession(user.id);
    setSessionCookie(res, session.token, session.expiresAt);
    res.status(201).json({ user, token: session.token });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = (req.body || {}) as { email?: string; password?: string };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Email and password are required.' });
      return;
    }

    const row = findUserByEmail(email);
    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ code: 'INVALID_CREDENTIALS', error: 'Invalid email or password.' });
      return;
    }

    const user = toPublicUser(row);
    const session = createSession(user.id);
    setSessionCookie(res, session.token, session.expiresAt);
    res.json({ user, token: session.token });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractSessionToken(req);
    deleteSession(token);
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.put('/api/auth/profile', (req, res) => {
    const user = getRequestUser(req);
    if (!user) {
      res.status(401).json({ code: 'UNAUTHORIZED', error: 'Sign in first to update your server profile.' });
      return;
    }
    const body = (req.body || {}) as {
      displayName?: string;
      role?: string;
      organization?: string;
      bio?: string;
    };
    const updated = updateUserProfile(user.id, body);
    if (!updated) {
      res.status(404).json({ code: 'NOT_FOUND', error: 'User profile not found.' });
      return;
    }
    res.json({ user: updated });
  });

  // 11. Structured SQLite Database Routes (Parameterized queries, zero billing)
  app.get('/api/db/overview', (req, res) => {
    const user = getRequestUser(req);
    res.json(getDatabaseOverview(user?.id ?? null));
  });

  app.get('/api/db/notes', (req, res) => {
    const user = getRequestUser(req);
    res.json({ notes: listNotes(user?.id ?? null) });
  });

  app.post('/api/db/notes', (req, res) => {
    const body = (req.body || {}) as { title?: string; category?: string };
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Note title cannot be empty.' });
      return;
    }
    const user = getRequestUser(req);
    const note = insertNote(user?.id ?? null, title, body.category || 'Project');
    res.status(201).json({ note });
  });

  app.delete('/api/db/notes/:id', (req, res) => {
    const user = getRequestUser(req);
    const deleted = removeNote(req.params.id, user?.id ?? null);
    if (!deleted) {
      res.status(404).json({ code: 'NOT_FOUND', error: 'Note not found or access denied.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/db/websites', (req, res) => {
    const user = getRequestUser(req);
    res.json({ websites: listWebsiteRecords(user?.id ?? null) });
  });

  app.post('/api/db/websites', (req, res) => {
    const body = (req.body || {}) as {
      brandName?: string;
      category?: string;
      prompt?: string;
      siteJson?: Record<string, unknown>;
    };
    if (!body.siteJson || typeof body.siteJson !== 'object') {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Website payload is required.' });
      return;
    }
    const user = getRequestUser(req);
    const id = saveWebsiteRecord({
      userId: user?.id ?? null,
      brandName: body.brandName || 'BuildSmart Site',
      category: body.category || 'Business',
      prompt: body.prompt || '',
      siteJson: body.siteJson,
    });
    res.status(201).json({ id });
  });

  app.delete('/api/db/websites/:id', (req, res) => {
    const user = getRequestUser(req);
    const deleted = deleteWebsiteRecord(req.params.id, user?.id ?? null);
    if (!deleted) {
      res.status(404).json({ code: 'NOT_FOUND', error: 'Saved website not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/db/media', (req, res) => {
    const body = (req.body || {}) as {
      kind?: string;
      title?: string;
      prompt?: string;
      model?: string;
    };
    if (!body.title) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Media title is required.' });
      return;
    }
    const user = getRequestUser(req);
    const record = logMediaMetadata({
      userId: user?.id ?? null,
      kind: body.kind || 'image',
      title: body.title,
      prompt: body.prompt || '',
      model: body.model || 'Browser Studio',
    });
    res.status(201).json({ record });
  });



  app.post('/api/db/query', (req, res) => {
    const body = (req.body || {}) as { sql?: string };
    const sql = typeof body.sql === 'string' ? body.sql : '';
    if (!sql.trim()) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Enter a SELECT SQL query to run.' });
      return;
    }
    try {
      const user = getRequestUser(req);
      const result = runSafeSelectQuery(sql, user?.id ?? null);
      res.json(result);
    } catch (err: unknown) {
      res.status(400).json({
        code: 'INVALID_SQL_QUERY',
        error: err instanceof Error ? err.message : 'Invalid SQL query.',
      });
    }
  });

  app.get('/api/db/export', (req, res) => {
    const user = getRequestUser(req);
    res.json(exportDatabaseSnapshot(user?.id ?? null));
  });

  app.delete('/api/db/reset', (req, res) => {
    const user = getRequestUser(req);
    resetTransientHistory(user?.id ?? null);
    res.json({ ok: true });
  });

  // Always return JSON for unknown /api/* routes instead of Vite SPA HTML
  app.all('/api/*', (req, res) => {
    res.status(404).json({
      code: 'API_ROUTE_NOT_FOUND',
      error: `Endpoint ${req.method} ${req.path} does not exist.`,
    });
  });

  // Global JSON error handler for malformed request bodies or unexpected middleware errors
  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api')) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      res.status(400).json({ code: 'SERVER_ERROR', error: message });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const urlPath = (request.url || '').split('?')[0];
    if (urlPath === '/ws/live-voice' || urlPath === '/ws/live-transcribe') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs: WebSocket, request: http.IncomingMessage) => {
    const rawUrl = request.url || '/ws/live-voice';
    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const isTranscribe = parsedUrl.pathname === '/ws/live-transcribe';
    const voiceNameParam = parsedUrl.searchParams.get('voice') || 'Zephyr';
    const allowedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
    const voiceName = allowedVoices.includes(voiceNameParam) ? voiceNameParam : 'Zephyr';

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          code: 'MISSING_API_KEY',
          error:
            'GEMINI_API_KEY is required in Settings > Secrets to start a live real-time session.',
        })
      );
      clientWs.close();
      return;
    }

    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    try {
      const ai = createAiClient(apiKey);
      session = await ai.live.connect({
        model: isTranscribe ? 'gemini-3.5-transcribe-live' : 'gemini-3.8-live',
        config: isTranscribe
          ? {
              responseModalities: [Modality.TEXT],
              inputAudioTranscription: {
                languageCodes: [],
              },
            }
          : {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction:
                'You are Veenus, a helpful, warm voice partner inside BuildSmart AI. Keep spoken answers clear, friendly, and concise.',
            },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'ready' }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.interimInputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'interimTranscript',
                  text: content.interimInputTranscription.text,
                })
              );
            }
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'inputTranscript',
                  text: content.inputTranscription.text,
                })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'outputTranscript',
                  text: content.outputTranscription.text,
                })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(
                  JSON.stringify({
                    type: 'audio',
                    audio: part.inlineData.data,
                  })
                );
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ type: 'turnComplete' }));
            }
          },
          onerror: (ev: { message?: string }) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'error',
                  error: ev?.message || 'Live session encountered a connection error.',
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'closed' }));
              clientWs.close();
            }
          },
        },
      });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            type: 'error',
            code: mapped.code,
            error: mapped.error,
          })
        );
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const msg = JSON.parse(raw.toString()) as { audio?: string; text?: string };
        if (msg.audio) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.text && !isTranscribe) {
          session.sendRealtimeInput({
            text: msg.text,
          });
        }
      } catch {
        // Ignore malformed frame
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close();
      } catch {
        // Already closed
      }
    });
  });

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`BuildSmart AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

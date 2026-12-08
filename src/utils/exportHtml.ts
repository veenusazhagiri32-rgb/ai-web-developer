import { COLOR_THEMES } from '../data/starterTemplates';
import type { GeneratedWebsiteData } from '../types/website';
import { generateSeoHeadTagsHtml, resolveSiteSeo } from './seoUtils';
import { getSiteTheme } from './themeUtils';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateStandaloneHtml(site: GeneratedWebsiteData): string {
  const seo = resolveSiteSeo(site);
  const seoHeadTags = generateSeoHeadTagsHtml(site, seo);
  const theme = getSiteTheme(site);
  const bg = site.darkPreview ? '#090F22' : '#F8FAFC';
  const surface = site.darkPreview ? '#111A33' : '#FFFFFF';
  const textMain = site.darkPreview ? '#F8FAFC' : '#0F172A';
  const textMuted = site.darkPreview ? '#94A3B8' : '#475569';
  const borderCol = site.darkPreview ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.1)';

  const headingFont =
    site.fontVibe === 'editorial'
      ? "'Playfair Display', Georgia, serif"
      : "'Plus Jakarta Sans', system-ui, sans-serif";

  const itemsHtml = site.items
    .map(
      (item) => `
      <div style="background:${surface};border:1px solid ${borderCol};border-radius:16px;padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div style="font-size:13px;color:${theme.hexPrimary};font-weight:600;margin-bottom:6px;">${escapeHtml(item.subtitle)} · ${escapeHtml(item.priceOrMeta)}</div>
          <h3 style="font-family:${headingFont};font-size:20px;font-weight:700;margin:0 0 8px 0;color:${textMain};">${escapeHtml(item.title)}</h3>
          <p style="margin:0;color:${textMuted};line-height:1.6;font-size:15px;">${escapeHtml(item.description)}</p>
        </div>
        <a href="#contact" style="display:inline-block;margin-top:8px;font-size:14px;font-weight:600;color:${theme.hexPrimary};text-decoration:none;">${escapeHtml(item.ctaLabel)} →</a>
      </div>`
    )
    .join('\n');

  const metricsHtml = site.highlightMetrics
    .map(
      (m) => `
      <div style="padding:20px;background:${surface};border:1px solid ${borderCol};border-radius:14px;">
        <div style="font-size:28px;font-weight:700;font-family:${headingFont};color:${textMain};font-variant-numeric:tabular-nums;">${escapeHtml(m.value)}</div>
        <div style="font-size:14px;color:${textMuted};margin-top:4px;">${escapeHtml(m.label)}</div>
      </div>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
${seoHeadTags}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      font-family: 'DM Sans', system-ui, sans-serif;
      background: ${bg};
      color: ${textMain};
      line-height: 1.6;
    }
    .container { max-width: 1120px; margin: 0 auto; padding: 0 24px; }
    .btn-primary {
      display: inline-block;
      background: linear-gradient(135deg, ${theme.hexPrimary}, ${theme.hexSecondary});
      color: #ffffff;
      padding: 12px 24px;
      border-radius: 10px;
      font-weight: 600;
      text-decoration: none;
      border: none;
      cursor: pointer;
    }
    .btn-secondary {
      display: inline-block;
      background: transparent;
      color: ${textMain};
      border: 1px solid ${borderCol};
      padding: 12px 24px;
      border-radius: 10px;
      font-weight: 600;
      text-decoration: none;
    }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; }
    @media (max-width: 768px) {
      .hero-grid { grid-template-columns: 1fr !important; }
      .nav-links { display: none !important; }
    }
  </style>
</head>
<body>
  <header style="border-bottom:1px solid ${borderCol};padding:18px 0;">
    <div class="container" style="display:flex;align-items:center;justify-content:space-between;gap:24px;">
      <a href="#" style="font-family:${headingFont};font-size:20px;font-weight:700;color:${textMain};text-decoration:none;">${escapeHtml(site.brandName)}</a>
      <nav class="nav-links" style="display:flex;gap:28px;font-size:14px;font-weight:500;">
        <a href="#about" style="color:${textMuted};text-decoration:none;">About</a>
        <a href="#featured" style="color:${textMuted};text-decoration:none;">${escapeHtml(site.category === 'E-commerce' ? 'Shop' : site.category === 'Education' ? 'Courses' : site.category === 'Blog' ? 'Essays' : 'Services')}</a>
        <a href="#testimonial" style="color:${textMuted};text-decoration:none;">Stories</a>
        <a href="#contact" style="color:${textMuted};text-decoration:none;">Contact</a>
      </nav>
      <a href="#contact" class="btn-primary" style="padding:10px 18px;font-size:14px;">${escapeHtml(site.primaryCta)}</a>
    </div>
  </header>

  <main>
    <section style="padding:64px 0;">
      <div class="container hero-grid" style="display:grid;grid-template-columns:1.1fr 0.9fr;gap:40px;align-items:center;">
        <div>
          <p style="font-size:14px;font-weight:600;color:${theme.hexPrimary};margin:0 0 12px 0;">${escapeHtml(site.tagline)}</p>
          <h1 style="font-family:${headingFont};font-size:clamp(34px,4.5vw,52px);line-height:1.12;margin:0 0 18px 0;text-wrap:balance;">${escapeHtml(site.heroHeadline)}</h1>
          <p style="font-size:17px;color:${textMuted};margin:0 0 28px 0;max-width:560px;">${escapeHtml(site.heroSubheadline)}</p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;">
            <a href="#contact" class="btn-primary">${escapeHtml(site.primaryCta)}</a>
            <a href="#featured" class="btn-secondary">${escapeHtml(site.secondaryCta)}</a>
          </div>
        </div>
        <div style="border-radius:18px;overflow:hidden;border:1px solid ${borderCol};background:${surface};padding:32px;min-height:280px;display:flex;flex-direction:column;justify-content:center;background-image:radial-gradient(circle at top right, ${theme.hexPrimary}33, transparent 60%);">
          <div style="font-size:13px;color:${textMuted};margin-bottom:10px;">${escapeHtml(site.category)} Spotlight</div>
          <div style="font-family:${headingFont};font-size:24px;font-weight:700;margin-bottom:10px;">${escapeHtml(site.brandName)}</div>
          <p style="margin:0;color:${textMuted};font-size:15px;">${escapeHtml(site.aboutBody)}</p>
        </div>
      </div>
    </section>

    <section id="about" style="padding:24px 0 48px 0;">
      <div class="container">
        <div class="grid-3">${metricsHtml}</div>
      </div>
    </section>

    <section id="featured" style="padding:48px 0;">
      <div class="container">
        <h2 style="font-family:${headingFont};font-size:30px;margin:0 0 8px 0;">${escapeHtml(site.sectionTitle)}</h2>
        <p style="color:${textMuted};margin:0 0 28px 0;">${escapeHtml(site.sectionSubtitle)}</p>
        <div class="grid-3">${itemsHtml}</div>
      </div>
    </section>

    <section id="testimonial" style="padding:48px 0;">
      <div class="container">
        <div style="background:${surface};border:1px solid ${borderCol};border-radius:18px;padding:36px;">
          <blockquote style="margin:0 0 16px 0;font-size:20px;line-height:1.5;font-family:${headingFont};">“${escapeHtml(site.testimonial.quote)}”</blockquote>
          <div style="font-weight:600;color:${textMain};">${escapeHtml(site.testimonial.author)}</div>
          <div style="font-size:14px;color:${textMuted};">${escapeHtml(site.testimonial.role)}</div>
        </div>
      </div>
    </section>

    <section id="contact" style="padding:56px 0 72px 0;">
      <div class="container">
        <div style="background:${surface};border:1px solid ${borderCol};border-radius:18px;padding:36px;max-width:680px;margin:0 auto;">
          <h2 style="font-family:${headingFont};font-size:28px;margin:0 0 8px 0;">${escapeHtml(site.contactTitle)}</h2>
          <p style="color:${textMuted};margin:0 0 24px 0;">${escapeHtml(site.contactSubtitle)}</p>
          <form onsubmit="event.preventDefault();document.getElementById('sent-msg').style.display='block';this.reset();" style="display:grid;gap:14px;">
            <input type="text" required placeholder="Your name" style="padding:12px 14px;border-radius:10px;border:1px solid ${borderCol};background:${bg};color:${textMain};font-size:15px;" />
            <input type="email" required placeholder="Your email address" style="padding:12px 14px;border-radius:10px;border:1px solid ${borderCol};background:${bg};color:${textMain};font-size:15px;" />
            <textarea rows="3" required placeholder="Tell us how we can help..." style="padding:12px 14px;border-radius:10px;border:1px solid ${borderCol};background:${bg};color:${textMain};font-size:15px;"></textarea>
            <button type="submit" class="btn-primary">${escapeHtml(site.primaryCta)}</button>
            <p id="sent-msg" style="display:none;color:#10b981;font-weight:600;margin:4px 0 0 0;">Thank you! Your message has been received.</p>
          </form>
        </div>
      </div>
    </section>
  </main>

  <footer style="border-top:1px solid ${borderCol};padding:28px 0;text-align:center;color:${textMuted};font-size:14px;">
    <div class="container">${escapeHtml(site.footerNote)} · ${escapeHtml(site.contactEmail)}</div>
  </footer>
</body>
</html>`;
}

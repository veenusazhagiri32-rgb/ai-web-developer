import JSZip from 'jszip';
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

export function getSiteSlug(brandName: string): string {
  return (
    brandName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'buildsmart-website'
  );
}

export async function generateWebsitePackageZip(
  site: GeneratedWebsiteData
): Promise<Blob> {
  const zip = new JSZip();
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

  const itemsMarkup = site.items
    .map(
      (item) => `
        <article class="card">
          <div>
            <div class="card-meta">${escapeHtml(item.subtitle)} · ${escapeHtml(item.priceOrMeta)}</div>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.description)}</p>
          </div>
          <button type="button" class="card-action" data-item-title="${escapeHtml(item.title)}">${escapeHtml(item.ctaLabel)} →</button>
        </article>`
    )
    .join('\n');

  const metricsMarkup = site.highlightMetrics
    .map(
      (m) => `
        <div class="metric-card">
          <div class="metric-value">${escapeHtml(m.value)}</div>
          <div class="metric-label">${escapeHtml(m.label)}</div>
        </div>`
    )
    .join('\n');

  const seo = resolveSiteSeo(site);
  const seoHeadTags = generateSeoHeadTagsHtml(site, seo);

  const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
${seoHeadTags}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a href="#" class="brand">${escapeHtml(site.brandName)}</a>
      <nav class="nav-links" aria-label="Primary navigation">
        <a href="#about">About</a>
        <a href="#featured">${escapeHtml(site.category === 'E-commerce' ? 'Shop' : site.category === 'Education' ? 'Courses' : site.category === 'Blog' ? 'Essays' : 'Services')}</a>
        <a href="#testimonial">Stories</a>
        <a href="#contact">Contact</a>
      </nav>
      <a href="#contact" class="btn-primary btn-sm">${escapeHtml(site.primaryCta)}</a>
    </div>
  </header>

  <main>
    <section class="hero-section">
      <div class="container hero-grid">
        <div>
          <p class="eyebrow">${escapeHtml(site.tagline)}</p>
          <h1>${escapeHtml(site.heroHeadline)}</h1>
          <p class="hero-copy">${escapeHtml(site.heroSubheadline)}</p>
          <div class="cta-row">
            <a href="#contact" class="btn-primary">${escapeHtml(site.primaryCta)}</a>
            <a href="#featured" class="btn-secondary">${escapeHtml(site.secondaryCta)}</a>
          </div>
        </div>
        <div class="spotlight-card">
          <div class="spotlight-kicker">${escapeHtml(site.category)} Spotlight</div>
          <h2>${escapeHtml(site.brandName)}</h2>
          <p>${escapeHtml(site.aboutBody)}</p>
        </div>
      </div>
    </section>

    <section id="about" class="metrics-section">
      <div class="container grid-3">
${metricsMarkup}
      </div>
    </section>

    <section id="featured" class="showcase-section">
      <div class="container">
        <h2>${escapeHtml(site.sectionTitle)}</h2>
        <p class="section-subtitle">${escapeHtml(site.sectionSubtitle)}</p>
        <div class="grid-3">
${itemsMarkup}
        </div>
        <p id="action-feedback" class="action-feedback" hidden></p>
      </div>
    </section>

    <section id="testimonial" class="testimonial-section">
      <div class="container">
        <div class="quote-box">
          <blockquote>“${escapeHtml(site.testimonial.quote)}”</blockquote>
          <div class="quote-author">${escapeHtml(site.testimonial.author)}</div>
          <div class="quote-role">${escapeHtml(site.testimonial.role)}</div>
        </div>
      </div>
    </section>

    <section id="contact" class="contact-section">
      <div class="container">
        <div class="contact-card">
          <h2>${escapeHtml(site.contactTitle)}</h2>
          <p class="section-subtitle">${escapeHtml(site.contactSubtitle)}</p>
          <form id="contact-form" class="contact-form">
            <input type="text" required placeholder="Your name" />
            <input type="email" required placeholder="Your email address" />
            <textarea rows="3" required placeholder="Tell us how we can help..."></textarea>
            <button type="submit" class="btn-primary">${escapeHtml(site.primaryCta)}</button>
            <p id="sent-msg" class="sent-msg" hidden>Thank you! Your message has been received.</p>
          </form>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">${escapeHtml(site.footerNote)} · ${escapeHtml(site.contactEmail)}</div>
  </footer>

  <script src="./script.js"></script>
</body>
</html>
`;

  const stylesCss = `:root {
  --bg: ${bg};
  --surface: ${surface};
  --text-main: ${textMain};
  --text-muted: ${textMuted};
  --border-color: ${borderCol};
  --accent-primary: ${theme.hexPrimary};
  --accent-secondary: ${theme.hexSecondary};
  --heading-font: ${headingFont};
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  font-family: 'DM Sans', system-ui, -apple-system, sans-serif;
  background: var(--bg);
  color: var(--text-main);
  line-height: 1.6;
}

h1, h2, h3, .brand, .metric-value, blockquote {
  font-family: var(--heading-font);
}

.container {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 24px;
}

.site-header {
  border-bottom: 1px solid var(--border-color);
  padding: 18px 0;
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-main);
  text-decoration: none;
}

.nav-links {
  display: flex;
  gap: 28px;
  font-size: 14px;
  font-weight: 500;
}

.nav-links a {
  color: var(--text-muted);
  text-decoration: none;
}

.nav-links a:hover {
  color: var(--text-main);
}

.btn-primary {
  display: inline-block;
  background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
  color: #ffffff;
  padding: 12px 24px;
  border-radius: 10px;
  font-weight: 600;
  text-decoration: none;
  border: none;
  cursor: pointer;
}

.btn-sm {
  padding: 10px 18px;
  font-size: 14px;
}

.btn-secondary {
  display: inline-block;
  background: transparent;
  color: var(--text-main);
  border: 1px solid var(--border-color);
  padding: 12px 24px;
  border-radius: 10px;
  font-weight: 600;
  text-decoration: none;
}

.hero-section {
  padding: 64px 0;
}

.hero-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 40px;
  align-items: center;
}

.eyebrow {
  font-size: 14px;
  font-weight: 600;
  color: var(--accent-primary);
  margin: 0 0 12px 0;
}

h1 {
  font-size: clamp(34px, 4.5vw, 52px);
  line-height: 1.12;
  margin: 0 0 18px 0;
  text-wrap: balance;
}

.hero-copy {
  font-size: 17px;
  color: var(--text-muted);
  margin: 0 0 28px 0;
  max-width: 560px;
}

.cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.spotlight-card {
  border-radius: 18px;
  border: 1px solid var(--border-color);
  background: var(--surface);
  padding: 32px;
  min-height: 260px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background-image: radial-gradient(circle at top right, ${theme.hexPrimary}33, transparent 60%);
}

.spotlight-kicker {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 10px;
}

.spotlight-card h2 {
  font-size: 24px;
  margin: 0 0 10px 0;
}

.spotlight-card p {
  margin: 0;
  color: var(--text-muted);
  font-size: 15px;
}

.metrics-section {
  padding: 24px 0 48px 0;
}

.grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 20px;
}

.metric-card, .card, .quote-box, .contact-card {
  background: var(--surface);
  border: 1px solid var(--border-color);
  border-radius: 16px;
}

.metric-card {
  padding: 20px;
}

.metric-value {
  font-size: 28px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.metric-label {
  font-size: 14px;
  color: var(--text-muted);
  margin-top: 4px;
}

.showcase-section, .testimonial-section {
  padding: 48px 0;
}

.showcase-section h2, .contact-card h2 {
  font-size: 30px;
  margin: 0 0 8px 0;
}

.section-subtitle {
  color: var(--text-muted);
  margin: 0 0 28px 0;
}

.card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
}

.card-meta {
  font-size: 13px;
  color: var(--accent-primary);
  font-weight: 600;
  margin-bottom: 6px;
}

.card h3 {
  font-size: 20px;
  margin: 0 0 8px 0;
}

.card p {
  margin: 0;
  color: var(--text-muted);
  font-size: 15px;
}

.card-action {
  background: none;
  border: none;
  padding: 0;
  text-align: left;
  font-size: 14px;
  font-weight: 600;
  color: var(--accent-primary);
  cursor: pointer;
}

.action-feedback {
  margin-top: 18px;
  font-size: 14px;
  font-weight: 600;
  color: var(--accent-primary);
}

.quote-box {
  padding: 36px;
}

blockquote {
  margin: 0 0 16px 0;
  font-size: 20px;
  line-height: 1.5;
}

.quote-author {
  font-weight: 600;
}

.quote-role {
  font-size: 14px;
  color: var(--text-muted);
}

.contact-section {
  padding: 56px 0 72px 0;
}

.contact-card {
  padding: 36px;
  max-width: 680px;
  margin: 0 auto;
}

.contact-form {
  display: grid;
  gap: 14px;
}

.contact-form input, .contact-form textarea {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  background: var(--bg);
  color: var(--text-main);
  font-size: 15px;
  font-family: inherit;
}

.sent-msg {
  color: #10b981;
  font-weight: 600;
  margin: 4px 0 0 0;
}

.site-footer {
  border-top: 1px solid var(--border-color);
  padding: 28px 0;
  text-align: center;
  color: var(--text-muted);
  font-size: 14px;
}

@media (max-width: 768px) {
  .hero-grid {
    grid-template-columns: 1fr;
  }
  .nav-links {
    display: none;
  }
}
`;

  const scriptJs = `document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('contact-form');
  var sentMsg = document.getElementById('sent-msg');
  var feedback = document.getElementById('action-feedback');
  var actionButtons = document.querySelectorAll('.card-action');

  if (form && sentMsg) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      sentMsg.hidden = false;
      form.reset();
    });
  }

  actionButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var title = btn.getAttribute('data-item-title') || 'item';
      if (feedback) {
        feedback.textContent = 'Selected "' + title + '" — scroll down to the contact section to inquire or connect.';
        feedback.hidden = false;
      }
      var contactSection = document.getElementById('contact');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
});
`;

  const readmeTxt = `${site.brandName} — Website Package
Generated with BuildSmart AI

What is inside this folder:
1. index.html  -> Your main webpage structure
2. styles.css  -> Colors, layout, fonts, and mobile responsiveness
3. script.js   -> Contact form confirmation and interactive buttons

How to preview on your computer:
1. Unzip (extract) this downloaded folder.
2. Double-click "index.html" to open your website in Chrome, Safari, Edge, or Firefox.

How to publish online for free (no coding needed):
- Netlify Drop: Visit https://app.netlify.com/drop and drag the unzipped folder onto the page.
- GitHub Pages / Cloudflare Pages: Upload these 3 files (index.html, styles.css, script.js) to your repository or project.
`;

  const folderName = getSiteSlug(site.brandName);
  const folder = zip.folder(folderName);
  if (folder) {
    folder.file('index.html', indexHtml);
    folder.file('styles.css', stylesCss);
    folder.file('script.js', scriptJs);
    folder.file('README.txt', readmeTxt);
  }

  return zip.generateAsync({ type: 'blob' });
}

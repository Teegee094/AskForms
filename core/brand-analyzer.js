/**
 * AskForms Zero-Cost Website Brand Analyzer
 * Deterministic HTML + CSS parser (no AI, no paid APIs).
 * Extracts brand name, logo candidates, accent & canvas colors, palette swatches,
 * typography preset, and border-radius style from any public website URL.
 */

const PRIVATE_HOST_RE =
  /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|0\.0\.0\.0|\[?::1\]?|.*\.(local|internal|localhost))$/i;

export function normalizeWebsiteUrl(raw) {
  let s = String(raw || '').trim();
  if (!s) throw new Error('Enter a website URL to analyze.');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let parsed;
  try {
    parsed = new URL(s);
  } catch {
    throw new Error('Please enter a valid website URL (e.g. https://yourbusiness.com).');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// websites can be analyzed.');
  }
  if (!parsed.hostname || !parsed.hostname.includes('.') || PRIVATE_HOST_RE.test(parsed.hostname)) {
    throw new Error('Please enter a public website domain.');
  }
  return parsed;
}

function resolveAbsoluteUrl(candidate, baseUrl) {
  const raw = String(candidate || '').trim();
  if (!raw || raw.startsWith('javascript:') || raw.startsWith('mailto:') || raw.startsWith('#')) return '';
  if (raw.startsWith('data:image/svg+xml')) return raw.length < 16000 ? raw : '';
  if (raw.startsWith('data:')) return '';
  try {
    return new URL(raw, baseUrl).href;
  } catch {
    return '';
  }
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeHex(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) {
    return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  }
  const rgb = s.match(/^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})/);
  if (rgb) {
    const r = Math.min(255, Number(rgb[1]));
    const g = Math.min(255, Number(rgb[2]));
    const b = Math.min(255, Number(rgb[3]));
    return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');
  }
  return '';
}

function hexToHsl(hex) {
  const clean = normalizeHex(hex);
  if (!clean) return { h: 0, s: 0, l: 0 };
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function colorDistance(hexA, hexB) {
  const a = [parseInt(hexA.slice(1, 3), 16), parseInt(hexA.slice(3, 5), 16), parseInt(hexA.slice(5, 7), 16)];
  const b = [parseInt(hexB.slice(1, 3), 16), parseInt(hexB.slice(3, 5), 16), parseInt(hexB.slice(5, 7), 16)];
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

function getAttr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const m = tag.match(re);
  return m ? decodeHtmlEntities(m[1] ?? m[2] ?? m[3] ?? '') : '';
}

export function extractBrandFromHtmlAndCss(html, cssTexts = [], baseUrl = 'https://example.com') {
  const safeHtml = String(html || '').slice(0, 400000);
  const combinedCss = [
    ...Array.from(safeHtml.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)).map((m) => m[1] || ''),
    ...(Array.isArray(cssTexts) ? cssTexts : []),
  ]
    .join('\n')
    .slice(0, 450000);

  // 1. Brand Name
  let brandName = '';
  const metaTags = safeHtml.match(/<meta\b[^>]*>/gi) || [];
  let themeColorMeta = '';
  let ogImage = '';
  for (const tag of metaTags) {
    const prop = (getAttr(tag, 'property') || getAttr(tag, 'name')).toLowerCase();
    const content = getAttr(tag, 'content');
    if (!content) continue;
    if ((prop === 'og:site_name' || prop === 'application-name') && !brandName) {
      brandName = content;
    } else if ((prop === 'theme-color' || prop === 'msapplication-tilecolor') && !themeColorMeta) {
      const hex = normalizeHex(content);
      if (hex) themeColorMeta = hex;
    } else if ((prop === 'og:image' || prop === 'twitter:image') && !ogImage) {
      ogImage = resolveAbsoluteUrl(content, baseUrl);
    }
  }
  if (!brandName) {
    const titleMatch = safeHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleMatch) {
      const rawTitle = decodeHtmlEntities(titleMatch[1]);
      brandName = rawTitle.split(/\s*(?:\||—|–|·|•|:|\s-\s)\s*/)[0].trim();
    }
  }
  if (!brandName) {
    try {
      const host = new URL(baseUrl).hostname.replace(/^www\./i, '');
      brandName = host.split('.')[0].replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    } catch {
      brandName = 'Your Brand';
    }
  }
  brandName = brandName.slice(0, 60);

  // 2. Logo Candidates
  const logoCandidates = [];
  const seenLogo = new Set();
  const pushLogo = (url, score, source) => {
    const abs = resolveAbsoluteUrl(url, baseUrl);
    if (!abs || seenLogo.has(abs)) return;
    if (/gravatar|pixel|analytics|facebook\.com\/tr|doubleclick|1x1/i.test(abs)) return;
    seenLogo.add(abs);
    logoCandidates.push({ url: abs, score, source });
  };

  // Header / Nav logo images (highest priority)
  const headerMatch = safeHtml.match(/<(?:header|nav)\b[\s\S]*?<\/(?:header|nav)>/i);
  const headerHtml = headerMatch ? headerMatch[0] : safeHtml.slice(0, 25000);
  const imgTags = headerHtml.match(/<img\b[^>]*>/gi) || [];
  for (const tag of imgTags.slice(0, 25)) {
    const src = getAttr(tag, 'src') || getAttr(tag, 'data-src');
    if (!src) continue;
    const alt = getAttr(tag, 'alt');
    const cls = getAttr(tag, 'class');
    const id = getAttr(tag, 'id');
    const hay = `${src} ${alt} ${cls} ${id}`.toLowerCase();
    let score = 40;
    if (/logo|brand|wordmark/i.test(hay)) score += 45;
    if (/\.svg(\?|$)/i.test(src)) score += 15;
    if (/\.png(\?|$)|\.webp(\?|$)/i.test(src)) score += 8;
    if (/avatar|banner|hero|photo|slider|background/i.test(hay)) score -= 30;
    if (score >= 55) pushLogo(src, score, 'Header image');
  }

  // Link icons (SVG favicon, apple-touch-icon, standard icon)
  const linkTags = safeHtml.match(/<link\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    const rel = getAttr(tag, 'rel').toLowerCase();
    const href = getAttr(tag, 'href');
    const type = getAttr(tag, 'type').toLowerCase();
    if (!href) continue;
    if (rel.includes('icon')) {
      let score = 50;
      if (type.includes('svg') || /\.svg(\?|$)/i.test(href)) score = 78;
      else if (rel.includes('apple-touch-icon')) score = 74;
      else if (/\.png(\?|$)/i.test(href)) score = 62;
      pushLogo(href, score, rel.includes('apple-touch-icon') ? 'Touch icon' : 'Site icon');
    }
  }

  if (ogImage) pushLogo(ogImage, 32, 'Open Graph image');
  logoCandidates.sort((a, b) => b.score - a.score);

  // 3. Colors (meta theme-color + CSS variables + weighted color frequency)
  const colorScores = new Map();
  const bumpColor = (raw, weight) => {
    const hex = normalizeHex(raw);
    if (!hex) return;
    colorScores.set(hex, (colorScores.get(hex) || 0) + weight);
  };

  if (themeColorMeta) bumpColor(themeColorMeta, 45);

  // CSS Custom Properties (--primary, --brand, --accent, --bg, --background, etc.)
  let explicitBgColor = '';
  const varMatches = combinedCss.matchAll(/--([a-z0-9_-]+)\s*:\s*(#[0-9a-f]{3,6}|rgba?\([^)]+\))/gi);
  for (const m of varMatches) {
    const varName = m[1].toLowerCase();
    const hex = normalizeHex(m[2]);
    if (!hex) continue;
    if (/brand|primary|accent|cta|action|theme|main|highlight/i.test(varName) && !/bg|back|surface|text|ink|muted|border/i.test(varName)) {
      bumpColor(hex, 35);
    } else if (/^(bg|background|canvas|page-bg|body-bg|surface-canvas|color-bg)$/i.test(varName)) {
      const { l } = hexToHsl(hex);
      if (l >= 88 && !explicitBgColor) explicitBgColor = hex;
    } else {
      bumpColor(hex, 4);
    }
  }

  // Body background-color
  const bodyBgMatch = combinedCss.match(/(?:body|html)\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-f]{3,6}|rgba?\([^)]+\))/i);
  if (bodyBgMatch && !explicitBgColor) {
    const hex = normalizeHex(bodyBgMatch[1]);
    if (hex && hexToHsl(hex).l >= 86) explicitBgColor = hex;
  }

  // Button / CTA / link colors get extra weight
  const btnBlocks = combinedCss.match(/(?:button|\.btn|\.button|\.cta|a:hover|\[type=["']?submit["']?\])[^{]*\{[^}]{0,600}\}/gi) || [];
  for (const block of btnBlocks.slice(0, 60)) {
    const colors = block.match(/#[0-9a-f]{3,6}\b|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*[\d.]+)?\s*\)/gi) || [];
    for (const c of colors) bumpColor(c, 10);
  }

  // General frequency scan across CSS + inline style attributes
  const allColors = combinedCss.match(/#[0-9a-f]{3,6}\b|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*[\d.]+)?\s*\)/gi) || [];
  for (const c of allColors.slice(0, 4000)) {
    bumpColor(c, 1);
  }

  // Rank distinct vibrant brand colors vs neutral light backgrounds
  const rankedAccent = [];
  const rankedLightBg = [];
  for (const [hex, score] of colorScores.entries()) {
    const { s, l } = hexToHsl(hex);
    if (l >= 92 && l <= 99 && s <= 35 && hex !== '#ffffff') {
      rankedLightBg.push({ hex, score });
    }
    // Good accent/brand colors: not near-white, not pure black, decent saturation or dark rich tone
    if (l >= 10 && l <= 78 && (s >= 18 || (l <= 32 && s >= 10))) {
      // Slightly boost saturated colors over muddy greys
      const effectiveScore = score * (1 + s / 90);
      rankedAccent.push({ hex, score: effectiveScore });
    }
  }
  rankedAccent.sort((a, b) => b.score - a.score);
  rankedLightBg.sort((a, b) => b.score - a.score);

  const palette = [];
  for (const item of rankedAccent) {
    if (palette.length >= 6) break;
    if (palette.every((existing) => colorDistance(existing, item.hex) > 36)) {
      palette.push(item.hex);
    }
  }

  const accentColor = palette[0] || themeColorMeta || '#14383e';
  const bgColor = explicitBgColor || (rankedLightBg[0] ? rankedLightBg[0].hex : '#eef4f6');

  // Predict header background (inspect header/nav CSS first, fall back to dark/primary palette color)
  let headerColor = '';
  const headerCssMatch = combinedCss.match(/(?:header|nav|\.navbar|\.site-header)\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-f]{3,6}|rgba?\([^)]+\))/i);
  if (headerCssMatch) {
    const hHex = normalizeHex(headerCssMatch[1]);
    if (hHex) headerColor = hHex;
  }
  if (!headerColor) {
    headerColor = palette[0] || themeColorMeta || '#14383e';
  }

  // Contrast-aware text color helper (WCAG relative luminance)
  const contrastTextFor = (hex) => {
    const c = normalizeHex(hex) || '#14383e';
    const r = parseInt(c.slice(1, 3), 16) / 255;
    const g = parseInt(c.slice(3, 5), 16) / 255;
    const b = parseInt(c.slice(5, 7), 16) / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum > 0.56 ? '#14383e' : '#ffffff';
  };

  const headerTextColor = contrastTextFor(headerColor);
  const buttonTextColor = contrastTextFor(accentColor);
  const surfaceColor = '#ffffff';
  const fieldColor = hexToHsl(bgColor).l < 95 ? '#f8fafb' : '#ffffff';

  // 4. Typography Detection
  const detectedFonts = [];
  const gfMatches = safeHtml.matchAll(/fonts\.googleapis\.com\/css2?\?[^"'>\s]+/gi);
  for (const m of gfMatches) {
    const famMatches = m[0].matchAll(/family=([^&:]+)/gi);
    for (const fm of famMatches) {
      const fam = decodeURIComponent(fm[1].replace(/\+/g, ' ')).split(':')[0].trim();
      if (fam && !detectedFonts.includes(fam)) detectedFonts.push(fam);
    }
  }
  if (detectedFonts.length === 0) {
    const cssFontMatch = combinedCss.match(/(?:body|h1|h2)\s*\{[^}]*font-family\s*:\s*([^;}{]+)/i);
    if (cssFontMatch) {
      const firstFont = cssFontMatch[1].split(',')[0].replace(/["']/g, '').trim();
      if (firstFont && !/^(inherit|initial|sans-serif|serif|system-ui|-apple-system)$/i.test(firstFont)) {
        detectedFonts.push(firstFont);
      }
    }
  }

  const fontJoined = detectedFonts.join(' ').toLowerCase();
  let fontPreset = 'minimal';
  if (/merriweather|playfair|lora|georgia|garamond|baskerville|crimson|fraunces|newsreader|serif/i.test(fontJoined)) {
    fontPreset = detectedFonts.length > 1 ? 'editorial' : 'classic';
  } else if (/dm sans|outfit|manrope|poppins|montserrat|sora/i.test(fontJoined)) {
    fontPreset = 'geometric';
  } else if (/jetbrains|fira code|ibm plex mono|space mono/i.test(fontJoined)) {
    fontPreset = 'technical';
  } else if (/plus jakarta|space grotesk/i.test(fontJoined)) {
    fontPreset = 'modern';
  }

  // 5. Border Radius Style Detection
  let pillCount = 0;
  let sharpCount = 0;
  let softCount = 0;
  const radiusMatches = combinedCss.matchAll(/border-radius\s*:\s*(\d+)(px|rem|em)/gi);
  for (const m of radiusMatches) {
    const val = Number(m[1]) * (m[2].toLowerCase() === 'px' ? 1 : 16);
    if (val >= 40) pillCount++;
    else if (val <= 4) sharpCount++;
    else softCount++;
  }
  let radiusPreset = 'soft';
  if (pillCount > softCount && pillCount >= sharpCount) radiusPreset = 'balanced';
  else if (sharpCount > softCount && sharpCount > pillCount) radiusPreset = 'sharp';

  const buttonShape = radiusPreset === 'balanced' ? 'pill' : radiusPreset === 'sharp' ? 'sharp' : 'rounded';
  const fieldRadius = radiusPreset === 'sharp' ? 'sharp' : radiusPreset === 'soft' ? 'rounded' : 'soft';

  return {
    website_url: baseUrl,
    brand_name: brandName,
    logo_url: logoCandidates[0]?.url || '',
    logo_candidates: logoCandidates.slice(0, 4),
    header_color: headerColor,
    header_text_color: headerTextColor,
    accent_color: accentColor,
    accent_text_color: buttonTextColor,
    field_color: fieldColor,
    surface_color: surfaceColor,
    bg_color: bgColor,
    palette: palette.length ? palette : [accentColor],
    font_preset: fontPreset,
    detected_fonts: detectedFonts.slice(0, 3),
    radius_preset: radiusPreset,
    button_shape: buttonShape,
    field_radius: fieldRadius,
  };
}

export async function analyzeWebsiteBrand(rawUrl) {
  const parsed = normalizeWebsiteUrl(rawUrl);
  const fetchHeaders = {
    'User-Agent': 'Mozilla/5.0 (compatible; AskFormsBrandBot/1.0; +https://askforms.app)',
    Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
  };

  let res;
  try {
    res = await fetch(parsed.href, {
      method: 'GET',
      redirect: 'follow',
      headers: fetchHeaders,
      signal: AbortSignal.timeout(7000),
    });
  } catch (err) {
    throw new Error(`Could not reach ${parsed.hostname}. Check the URL and try again.`);
  }

  if (!res.ok) {
    throw new Error(`Website returned HTTP ${res.status}. Make sure the site is publicly accessible.`);
  }

  const finalUrl = res.url || parsed.href;
  const html = (await res.text()).slice(0, 400000);

  // Fetch up to 2 same-origin external stylesheets for accurate color/font extraction
  const cssUrls = [];
  const linkTags = html.match(/<link\b[^>]*>/gi) || [];
  const finalOrigin = new URL(finalUrl).origin;
  for (const tag of linkTags) {
    const rel = getAttr(tag, 'rel').toLowerCase();
    const href = getAttr(tag, 'href');
    if (rel.includes('stylesheet') && href) {
      const abs = resolveAbsoluteUrl(href, finalUrl);
      if (abs && abs.startsWith(finalOrigin) && !cssUrls.includes(abs)) {
        cssUrls.push(abs);
      }
    }
    if (cssUrls.length >= 2) break;
  }

  const cssTexts = [];
  await Promise.all(
    cssUrls.map(async (cssUrl) => {
      try {
        const cssRes = await fetch(cssUrl, {
          method: 'GET',
          headers: { 'User-Agent': fetchHeaders['User-Agent'], Accept: 'text/css,*/*;q=0.1' },
          signal: AbortSignal.timeout(3500),
        });
        if (cssRes.ok) {
          cssTexts.push((await cssRes.text()).slice(0, 180000));
        }
      } catch {
        // Ignore individual CSS fetch timeouts
      }
    })
  );

  return extractBrandFromHtmlAndCss(html, cssTexts, finalUrl);
}

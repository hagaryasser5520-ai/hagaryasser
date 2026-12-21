import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const POSTS_DIR = path.join(ROOT, 'content', 'posts');
const BLOG_INDEX_PATH = path.join(ROOT, 'blog', 'index.html');
const SITEMAP_PATH = path.join(ROOT, 'sitemap.xml');
const SITE_URL = 'https://www.hagaryasser.com';

const EXISTING_GUIDES = [
  {
    slug: 'how-long-does-the-flu-last',
    title: 'How Long Does the Flu Last? Symptoms, Recovery, and When to Seek Medical Care',
    fullHeadline: 'How Long Does the Flu Last? Symptoms, Recovery, and When to Seek Medical Care',
    description: 'How long does the flu last? See fever, cough, contagious period, return to work rules, antiviral timing, testing, and warning signs that need urgent care.',
    category: 'For Patients',
    date: '2026-12-21',
    image: '/blog/how-long-does-the-flu-last/featured.jpg',
    image_alt: 'Illustration of fading influenza virus particles beside tea, tissues, thermometer, and a blanket by a sunny window',
    readMinutes: 13
  },
  {
    slug: 'ada-standards-of-care-2027-pharmacists',
    title: 'ADA Standards of Care 2027: What Pharmacists Need to Know',
    fullHeadline: 'ADA Standards of Care 2027: What Pharmacists Need to Know',
    description: 'ADA Standards of Care 2027 updates for pharmacists: earlier CGM, GMI use, AID, GLP-1 therapy, kidney protection, lipids, and MASH care in practice.',
    category: 'For Healthcare Professionals',
    date: '2026-12-21',
    image: '/blog/ada-standards-of-care-2027-pharmacists/featured.jpg',
    image_alt: 'Pharmacist reviewing diabetes care guidance on a laptop beside a glucose monitor and insulin pen',
    readMinutes: 9
  },
  {
    slug: 'ai-overviews-healthcare',
    title: 'AI Overviews in Healthcare: How Pharmacies and Clinics Get Cited in Google and ChatGPT',
    fullHeadline: 'AI Overviews in Healthcare: How Pharmacies and Clinics Get Cited in Google and ChatGPT',
    description: 'Practical AI Overviews strategy for pharmacies and clinics, including how to earn visibility in Google AI summaries and ChatGPT.',
    category: 'Medical Writing & Healthcare SEO',
    date: '2026-12-20',
    image: '/blog/ai-overviews-healthcare/featured.jpg',
    image_alt: 'Independent pharmacist reviewing structured clinical service pages on a laptop',
    readMinutes: 14
  },
  {
    slug: 'pharmacy-seo-for-independent-pharmacies',
    title: 'Pharmacy SEO for Independent Pharmacies: How to Rank Locally and Win More Patients',
    fullHeadline: 'Pharmacy SEO for Independent Pharmacies: How to Rank Locally and Win More Patients in 2027',
    description: 'Rank in Google Maps, earn reviews without HIPAA risks, build FDA-compliant service pages, and win local prescription transfers.',
    category: 'Pharmacy Marketing & SEO',
    date: '2026-12-19',
    image: '/blog/pharmacy-seo-for-independent-pharmacies/featured.jpg',
    image_alt: 'Independent pharmacist at a consultation counter reviewing a local pharmacy map listing on a laptop',
    readMinutes: 15
  }
];

function escHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/&[a-z]+;/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: raw };
  const yamlBlock = match[1];
  const body = match[2];
  const data = {};
  const lines = yamlBlock.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();

    if (val === '|' || val === '>' || val === '|-' || val === '>-') {
      const folded = val.startsWith('>');
      const buf = [];
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1] === '')) {
        i++;
        buf.push(lines[i].replace(/^\s{2}/, ''));
      }
      data[key] = buf.join(folded ? ' ' : '\n').trim();
    } else {
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1).replace(/\\"/g, '"').replace(/''/g, "'");
      }
      if (val === 'true') data[key] = true;
      else if (val === 'false') data[key] = false;
      else data[key] = val;
    }
  }
  return { data, body };
}

function formatInline(text) {
  let s = text;
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    return `<figure class="my-7 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm"><img src="${escHtml(src.trim())}" alt="${escHtml(alt)}" class="w-full h-auto rounded-xl object-cover" loading="lazy"></figure>`;
  });
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const href = url.trim();
    const isExt = /^https?:\/\//i.test(href) && !href.includes('hagaryasser.com');
    const attrs = isExt ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${escHtml(href)}"${attrs} class="inline-link">${label}</a>`;
  });
  s = s.replace(/`([^`]+)`/g, (_, code) => `<code class="text-xs bg-slate-100 px-1.5 py-0.5 rounded">${escHtml(code)}</code>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  return s;
}

function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const headings = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Raw HTML block passthrough
    if (/^\s*<(div|section|aside|table|figure|details|blockquote|ul|ol|pre|svg)\b/i.test(line)) {
      const buf = [line];
      i++;
      while (i < lines.length && lines[i].trim() !== '') {
        buf.push(lines[i]);
        i++;
      }
      out.push(buf.join('\n'));
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      out.push(`<div class="my-6 rounded-xl overflow-hidden border border-slate-300 bg-brandNavy shadow-sm"><pre class="p-4 text-xs leading-relaxed text-slate-100 overflow-x-auto"><code>${escHtml(buf.join('\n'))}</code></pre></div>`);
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = Math.min(4, Math.max(2, hMatch[1].length === 1 ? 2 : hMatch[1].length));
      const rawText = hMatch[2].trim().replace(/\s+#+\s*$/, '');
      const plainText = rawText.replace(/[*_`]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
      const id = slugify(plainText) || `section-${headings.length + 1}`;
      if (level === 2) {
        headings.push({ id, text: plainText });
        out.push(`<h2 id="${id}">${formatInline(rawText)}</h2>`);
      } else {
        out.push(`<h${level} id="${id}">${formatInline(rawText)}</h${level}>`);
      }
      i++;
      continue;
    }

    // Markdown table
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const parseRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(parseRow(lines[i]));
        i++;
      }
      const thead = headers.map(h => `<th class="py-3.5 px-4 font-bold">${formatInline(h)}</th>`).join('');
      const tbody = rows.map(r => `<tr>${r.map((c, idx) => `<td class="py-3.5 px-4 ${idx === 0 ? 'font-semibold text-brandNavy' : ''}">${formatInline(c)}</td>`).join('')}</tr>`).join('');
      out.push(`<div class="my-7 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div class="overflow-x-auto"><table class="w-full text-left border-collapse text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200 text-brandNavy font-heading">${thead}</tr></thead><tbody class="divide-y divide-slate-200 text-brandSlate">${tbody}</tbody></table></div></div>`);
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      out.push(`<blockquote class="my-6 bg-brandAmberSoft border-l-4 border-brandAmber rounded-r-xl p-5 text-sm sm:text-base text-brandSlate italic leading-relaxed">${formatInline(buf.join(' '))}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
        i++;
      }
      out.push(`<ul class="list-disc pl-6 space-y-2 mb-5 text-brandSlate">${items.map(it => `<li>${formatInline(it)}</li>`).join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      out.push(`<ol class="list-decimal pl-6 space-y-2.5 mb-5 text-brandSlate">${items.map(it => `<li>${formatInline(it)}</li>`).join('')}</ol>`);
      continue;
    }

    // Horizontal rule
    if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
      out.push('<hr class="my-8 border-slate-200">');
      i++;
      continue;
    }

    // Paragraph
    const pBuf = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('```') &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i])
    ) {
      pBuf.push(lines[i].trim());
      i++;
    }
    const pText = pBuf.join(' ');
    if (/^!\[([^\]]*)\]\(([^)]+)\)$/.test(pText)) {
      out.push(formatInline(pText));
    } else {
      out.push(`<p>${formatInline(pText)}</p>`);
    }
  }

  return { html: out.join('\n          '), headings };
}

function formatDateShort(dateStr) {
  const d = new Date(dateStr + 'T12:00:00Z');
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).toUpperCase();
}

function formatMonthYear(dateStr) {
  const d = new Date(dateStr + 'T12:00:00Z');
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function buildPostHtml(post) {
  const postUrl = `${SITE_URL}/blog/${post.slug}/`;
  const metaTitle = post.meta_title || post.title;
  const metaDesc = post.description || post.title;
  const imgUrl = post.image
    ? (post.image.startsWith('http') ? post.image : `${SITE_URL}${post.image.startsWith('/') ? '' : '/'}${post.image}`)
    : `${SITE_URL}/og-image.png?v=4`;
  const imgSrc = post.image
    ? (post.image.startsWith('http') || post.image.startsWith('/') ? post.image : `/${post.image}`)
    : '';

  const serviceCta = /seo|marketing/i.test(post.category || '')
    ? { href: '/services/healthcare-seo/', label: 'See Healthcare SEO Services', explore: 'Explore Healthcare SEO' }
    : { href: '/services/medical-blog-writing/', label: 'See Medical Blog Writing Services', explore: 'Explore Medical Blog Writing' };
  const desktopToc = post.headings.length > 0
    ? post.headings.map((h, idx) => `<a href="#${h.id}" class="toc-link block py-1.5 px-3 rounded-r-md hover:text-brandNavy">${idx + 1}. ${escHtml(h.text)}</a>`).join('\n            ')
    : '';

  const mobileToc = post.headings.length > 0
    ? `<details class="lg:hidden bg-white rounded-xl border border-slate-200 p-4 mb-8">
            <summary class="font-heading font-bold text-sm text-brandNavy flex items-center justify-between cursor-pointer">
              <span>Jump to Section (Table of Contents)</span>
              <svg class="faq-chevron w-4 h-4 text-brandAmber transition-transform" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </summary>
            <nav class="mt-3 pt-3 border-t border-slate-100 space-y-2 text-sm text-brandMuted">
              ${post.headings.map((h, idx) => `<a href="#${h.id}" class="block hover:text-brandNavy">${idx + 1}. ${escHtml(h.text)}</a>`).join('\n              ')}
            </nav>
          </details>`
    : '';

  const schemaObj = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${postUrl}#webpage`,
        "url": postUrl,
        "name": metaTitle,
        "description": metaDesc,
        "inLanguage": "en-US",
        "datePublished": post.date,
        "dateModified": post.date,
        "reviewedBy": { "@id": `${SITE_URL}/#hagar-toto` }
      },
      {
        "@type": "Article",
        "@id": `${postUrl}#article`,
        "headline": post.title,
        "description": metaDesc,
        "image": imgUrl,
        "inLanguage": "en-US",
        "datePublished": post.date,
        "dateModified": post.date,
        "author": { "@id": `${SITE_URL}/#hagar-toto` },
        "publisher": { "@id": `${SITE_URL}/#hagar-toto` },
        "mainEntityOfPage": { "@id": `${postUrl}#webpage` }
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#hagar-toto`,
        "name": "Hagar Toto, PharmD",
        "jobTitle": "Pharmacist, Medical Writer & Healthcare SEO Strategist",
        "url": `${SITE_URL}/`
      }
    ]
  };

  if (Array.isArray(post.faqs) && post.faqs.length > 0) {
    schemaObj["@graph"].push({
      "@type": "FAQPage",
      "@id": `${postUrl}#faq`,
      "mainEntity": post.faqs.map(faq => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": { "@type": "Answer", "text": faq.answer }
      }))
    });
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml(metaTitle)}</title>
  <meta name="description" content="${escHtml(metaDesc)}">
  <meta name="author" content="Hagar Toto, PharmD">
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
  <link rel="canonical" href="${escHtml(postUrl)}">

  <meta property="og:type" content="article">
  <meta property="og:title" content="${escHtml(metaTitle)}">
  <meta property="og:description" content="${escHtml(metaDesc)}">
  <meta property="og:url" content="${escHtml(postUrl)}">
  <meta property="og:image" content="${escHtml(imgUrl)}">
  <meta property="article:published_time" content="${escHtml(post.date)}">
  <meta property="article:modified_time" content="${escHtml(post.date)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon-96x96.png" sizes="96x96" type="image/png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta name="theme-color" content="#14213D">
  <meta name="twitter:title" content="${escHtml(metaTitle)}">
  <meta name="twitter:description" content="${escHtml(metaDesc)}">
  <meta name="twitter:image" content="${escHtml(imgUrl)}">

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&amp;family=Figtree:wght@400;500;600;700&amp;display=swap" rel="stylesheet">

  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            brandNavy: '#14213D',
            brandNavyLight: '#0C1428',
            brandSlate: '#34405A',
            brandMuted: '#4A5570',
            brandAmber: '#C8243A',
            brandAmberSoft: '#F4F6FA',
            brandAmberBorder: '#E3E6EE',
            brandTeal: '#0F766E',
            brandTealSoft: '#F0FDFA',
            brandTealBorder: '#CCFBF1',
            brandCrimson: '#C8243A',
            brandCrimsonSoft: '#FEF2F2',
            brandCrimsonBorder: '#FECACA',
            brandSurface: '#FFFFFF',
            brandRedDark: '#A51E33',
            brandGold: '#E2A03F'
          },
          fontFamily: {
            heading: ['"Cormorant Garamond"', 'Georgia', 'serif'],
            body: ['Figtree', 'system-ui', 'sans-serif']
          }
        }
      }
    };
  </script>

  <style>
:root{--navy:#14213D;--navy-d:#0C1428;--red:#C8243A;--red-d:#A51E33;--gold:#E2A03F;--gold-l:#F3C77A;--text:#34405A;--muted:#4A5570;--rule:#E3E6EE;--mist:#F4F6FA;--serif:'Cormorant Garamond',Georgia,serif;--sans:Figtree,system-ui,sans-serif}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;scroll-padding-top:90px}
body{margin:0;background:#fff;color:var(--navy);font-family:var(--sans);overflow-x:clip;font-size:17px;line-height:1.75;color:#34405A;-webkit-font-smoothing:antialiased}
img{max-width:100%}
a{color:var(--navy)}a:hover{color:var(--red)}
h1,h2,h3,h4,.font-heading{font-family:var(--serif);color:var(--navy);font-variant-numeric:lining-nums;text-wrap:balance}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:2px dashed var(--red);outline-offset:4px}
.wm{font-family:var(--serif);font-weight:700;line-height:1;white-space:nowrap}
.tw{position:relative;display:inline-block;width:.583em;height:.871em;vertical-align:-.088em;margin-left:-.04em}
.tw img{display:block;width:100%;height:100%}
.shine{position:absolute;inset:0;opacity:0;background:linear-gradient(0deg,transparent 0%,transparent 38%,#FFF4D6 50%,transparent 62%,transparent 100%);background-size:100% 300%;background-position:0 0;animation:shine 2.4s ease-in-out 1.4s 1;-webkit-mask:url(/brand/T-lines.png) 0 0/100% 100% no-repeat;mask:url(/brand/T-lines.png) 0 0/100% 100% no-repeat}
.oto{margin-left:-.14em}
.amp{font-family:var(--sans);font-weight:500;font-style:normal;font-size:.78em}
@keyframes shine{0%{background-position:0 0;opacity:1}95%{background-position:0 100%;opacity:1}100%{background-position:0 100%;opacity:0}}
.topbar{background:var(--navy);padding:0 5%;position:sticky;top:0;z-index:20}
.topbar .in{max-width:1240px;margin:0 auto;display:flex;align-items:center;gap:12px}
.plaque{align-self:flex-start;margin-bottom:-46px;display:flex;flex-direction:column;align-items:center;gap:10px;padding:20px 30px 16px;background:var(--navy);border-bottom:4px solid var(--red);border-radius:0 0 22px 22px;text-decoration:none;font-size:62px;box-shadow:0 22px 30px -20px rgba(20,33,61,.55)}
.plaque .tag{font:600 11.5px/1 var(--sans);letter-spacing:.3em;color:var(--gold)}
.links{display:flex;gap:2px;margin-left:auto;flex-wrap:wrap;padding:18px 0}
.links a{padding:10px 11px;font-size:16px;color:#D6DBE7;text-decoration:none}
.links a:hover,.links a[aria-current=page]{color:#fff;text-decoration:underline;text-decoration-color:var(--red);text-decoration-thickness:2px;text-underline-offset:8px}
.navcta{margin-left:auto;display:inline-flex;align-items:center;min-height:44px;padding:0 22px;border-radius:999px;background:var(--red);color:#fff!important;font-size:15px;font-weight:600;text-decoration:none;flex:none}
.menu{display:none;position:relative}
.menu summary{list-style:none;cursor:pointer;display:grid;place-items:center;width:44px;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.35);color:#fff}
.menu summary::-webkit-details-marker{display:none}
.menu nav{position:absolute;right:0;top:54px;min-width:220px;background:#fff;border-radius:14px;box-shadow:0 24px 40px -18px rgba(20,33,61,.5);padding:8px;display:grid}
.menu nav a{padding:12px 14px;border-radius:10px;text-decoration:none;font-size:16px;color:var(--navy)}
.menu nav a:hover{background:var(--mist)}
@media(max-width:1120px){.links{display:none}.menu{display:block}.navcta{margin-left:auto}}
@media(max-width:820px){.plaque{font-size:34px;padding:12px 16px 10px;margin-bottom:-28px;gap:7px}.plaque .tag{font-size:8.5px;letter-spacing:.2em}.navcta{padding:0 16px;font-size:14px}}
.article-prose p{margin-bottom:1.35rem;color:#34405A}
.article-prose h1{font-weight:700;letter-spacing:-.01em}
.article-prose h2{font-size:2.15rem;line-height:1.15;font-weight:700;margin-top:3rem;margin-bottom:1rem;scroll-margin-top:7rem}
.article-prose h3{font-size:1.55rem;line-height:1.25;font-weight:700;margin-top:2rem;margin-bottom:.75rem}
.article-prose a.inline-link{color:var(--navy);font-weight:600;text-decoration:underline;text-decoration-color:var(--red);text-decoration-thickness:2px;text-underline-offset:3px;transition:all .2s ease}
.article-prose a.inline-link:hover{color:var(--red);background:var(--mist)}
.toc-link{transition:all .2s ease;border-left:2px solid transparent}
.toc-link.active{color:var(--navy);font-weight:600;border-left-color:var(--red);background:var(--mist)}
details>summary{list-style:none}details>summary::-webkit-details-marker{display:none}
details[open] .faq-chevron{transform:rotate(180deg)}
</style>

  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>
</head>
<body class="min-h-screen flex flex-col bg-white">

  <div class="fixed top-0 left-0 w-full h-1 bg-slate-200 z-50">
    <div id="reading-progress" class="h-full bg-brandAmber transition-all duration-150" style="width: 0%;"></div>
  </div>
<header class="topbar">
<div class="in">
<a href="/" class="plaque" aria-label="Hagar Toto, home"><span class="wm" style="color: #FFFFFF">Hagar <span class="tw"><img src="/brand/T-white.png" alt="" width="241" height="360"><span class="shine" aria-hidden="true"></span></span><span class="oto">oto</span></span><span class="tag">MEDICAL WRITING <span class="amp">&amp;</span> SEO</span></a>
<nav class="links" aria-label="Main"><a href="/#websites">Websites</a><a href="/#b2b">B2B</a><a href="/#seo">SEO</a><a href="/#content">Patient content</a><a href="/#social">Social</a><a href="/#about">About</a><a href="/blog/" aria-current="page">Blog</a></nav>
<a href="#contact" class="navcta">Let's talk</a>
<details class="menu"><summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></summary><nav aria-label="Main"><a href="/#websites">Websites</a><a href="/#b2b">B2B</a><a href="/#seo">SEO</a><a href="/#content">Patient content</a><a href="/#social">Social</a><a href="/#about">About</a><a href="/blog/" aria-current="page">Blog</a></nav></details>
</div>
</header>

  <div class="max-w-[1140px] mx-auto w-full px-4 sm:px-6 pt-20 pb-12 sm:pt-24 flex-1">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">

      <aside class="hidden lg:block lg:col-span-4 sticky top-28 space-y-6">
        ${desktopToc ? `<div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div class="text-xs font-heading font-bold uppercase tracking-wider text-brandAmber mb-3">
            On This Page
          </div>
          <nav id="toc-nav" aria-label="Table of Contents" class="space-y-1 text-sm text-brandMuted">
            ${desktopToc}
          </nav>
        </div>` : ''}

        <div class="relative overflow-hidden bg-white rounded-xl border border-brandAmberBorder p-5 shadow-sm">
          <div class="relative z-10">
            <span class="inline-block text-[11px] font-heading font-bold uppercase tracking-wider text-brandAmber bg-brandAmberSoft px-2.5 py-1 rounded-md border border-brandAmberBorder mb-2.5">
              PharmD Medical Writing &amp; SEO
            </span>
            <h3 class="font-heading font-bold text-base text-brandNavy mb-2">
              Accurate Copy Built for Healthcare Brands
            </h3>
            <p class="text-xs text-brandMuted leading-relaxed mb-4">
              Clinical service pages, patient articles, and local search strategy written by a pharmacist who understands regulatory boundaries.
            </p>
            <a href="${serviceCta.href}" class="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-brandNavy hover:text-brandAmber transition-colors">
              <span>${serviceCta.explore}</span>
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6l6 6-6 6"/>
              </svg>
            </a>
          </div>
        </div>
      </aside>

      <main class="lg:col-span-8 max-w-[760px] w-full mx-auto">
        <article class="article-prose">

          <div class="flex flex-wrap items-center gap-3 mb-4">
            <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-brandAmberSoft text-brandAmber border border-brandAmberBorder">
              ${escHtml(post.category || 'Healthcare SEO')}
            </span>
            <span class="text-xs font-medium text-brandMuted">${post.readMinutes} min read</span>
            <span class="text-slate-300" aria-hidden="true">|</span>
            <span class="text-xs font-medium text-brandTeal bg-brandTealSoft px-2.5 py-0.5 rounded-full border border-brandTealBorder">
              PharmD Reviewed
            </span>
          </div>

          <h1 class="text-3xl sm:text-4xl font-heading font-extrabold text-brandNavy leading-tight tracking-tight mb-5">
            ${escHtml(post.title)}
          </h1>

          <div class="flex flex-wrap items-center justify-between gap-4 py-3.5 px-4 bg-white rounded-xl border border-slate-200 mb-6 text-xs sm:text-sm text-brandMuted">
            <div class="flex items-center gap-2.5">
              <img src="/icon-192.png" alt="Hagar Toto, PharmD Emblem" class="h-7 w-7 object-contain rounded">
              <span>
                Written &amp; Clinically Reviewed by
                <a href="/#about" class="font-semibold text-brandNavy hover:text-brandAmber transition-colors">Hagar Toto, PharmD</a>
              </span>
            </div>
            <div class="flex items-center gap-1.5 text-xs font-medium text-brandMuted">
              <svg class="w-4 h-4 text-brandAmber" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              <span>Last Updated: ${escHtml(formatMonthYear(post.date))}</span>
            </div>
          </div>

          ${imgSrc ? `<figure class="mb-8 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
            <img src="${escHtml(imgSrc)}" alt="${escHtml(post.image_alt || post.title)}" class="w-full h-auto rounded-xl object-cover aspect-[16/9]">
          </figure>` : ''}

          ${mobileToc}

          ${post.html}

          <section aria-label="Project Inquiry Call to Action" class="my-10 bg-gradient-to-br from-brandNavy to-brandNavyLight text-white rounded-2xl p-7 sm:p-9 shadow-md">
            <div class="max-w-2xl">
              <div role="heading" aria-level="2" class="text-white mb-3 text-2xl sm:text-[26px] font-heading font-extrabold leading-tight">
                Turn Your Website Into a Trusted Patient Channel
              </div>
              <p class="!text-slate-200 text-sm sm:text-base leading-relaxed !mb-6">
                Need clinically accurate service pages, patient guides, or an ongoing healthcare SEO strategy built for Google and AI search? Reach out directly to discuss your content goals.
              </p>
              <a href="${serviceCta.href}" class="inline-flex items-center gap-2 bg-brandAmber hover:bg-brandRedDark text-white font-heading font-bold text-sm sm:text-base px-6 py-3.5 rounded-xl transition-colors shadow-sm">
                <span>${serviceCta.label}</span>
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.3" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
                </svg>
              </a>
            </div>
          </section>

          <section aria-label="Author and Clinical Reviewer Credentials" class="my-10 bg-white rounded-2xl border border-brandAmberBorder p-6 sm:p-7 shadow-sm">
            <div class="flex flex-col sm:flex-row items-start gap-5">
              <div class="shrink-0 bg-brandAmberSoft border border-brandAmberBorder rounded-xl p-3 flex items-center justify-center">
                <img src="/icon-192.png" alt="Hagar Toto, PharmD Brand Emblem" class="h-[54px] w-[54px] object-contain">
              </div>
              <div class="flex-1">
                <div class="flex flex-wrap items-center gap-2 mb-1.5">
                  <span class="text-[11px] font-heading font-bold uppercase tracking-wider bg-brandTealSoft text-brandTeal border border-brandTealBorder px-2.5 py-0.5 rounded-md">
                    Clinically Written &amp; Reviewed by Hagar Toto, PharmD
                  </span>
                  <span class="text-xs text-brandMuted">Last Medically &amp; Strategically Reviewed: ${escHtml(formatMonthYear(post.date))}</span>
                </div>
                <h3 class="!mt-1 !mb-0.5 !text-lg font-heading font-bold text-brandNavy">
                  Hagar Toto, PharmD
                </h3>
                <p class="text-xs sm:text-sm font-semibold text-brandAmber !mb-2.5">
                  Pharmacist, Medical Writer &amp; Healthcare SEO Strategist
                </p>
                <p class="text-sm text-brandSlate leading-relaxed !mb-4">
                  Hagar Toto holds a Doctor of Pharmacy (PharmD) degree and specializes in search-optimized clinical content for independent pharmacies, dental practices, and healthcare brands. She combines frontline pharmacological training with modern local SEO and AEO strategy so healthcare providers can grow organic patient inquiries without compromising clinical accuracy or regulatory compliance.
                </p>
                <div class="flex flex-wrap items-center gap-4">
                  <a href="/#about" class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-heading font-bold text-brandNavy hover:text-brandAmber transition-colors">
                    <span>View Portfolio &amp; Services</span>
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M17 7H8M17 7V16"/>
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </section>

        </article>
      </main>
    </div>
  </div>
<section id="contact" style="background: #14213D; color: #FFFFFF; padding: 48px 5%">
<div style="max-width: 1180px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 24px 40px; align-items: center; justify-content: space-between">
<h2 style="margin: 0; color: #FFFFFF; max-width: 640px; font: 600 clamp(30px, 3.6vw, 42px)/1.12 'Cormorant Garamond', Georgia, serif">Whoever you're writing for, let's make sure <span style="color: #F3C77A">they find you.</span></h2>
<div style="display: flex; gap: 12px; flex-wrap: wrap">
<a href="https://wa.me/201128268746" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; min-height: 52px; padding: 0 24px; border-radius: 999px; background: #C8243A; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none">WhatsApp</a>
<a href="mailto:hagaryasser711@gmail.com?subject=Content%20project%20inquiry" style="display: inline-flex; align-items: center; min-height: 52px; padding: 0 24px; border-radius: 999px; border: 1.5px solid #FFFFFF; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none">Email</a>
<a href="https://www.linkedin.com/in/hagar-yasser/" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; min-height: 52px; padding: 0 24px; border-radius: 999px; border: 1.5px solid #FFFFFF; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none">LinkedIn</a>
</div>
</div>
</section>
<footer style="background: #0C1428; color: #FFFFFF; padding: 24px 5%; border-top: 3px solid #C8243A">
<div style="max-width: 1180px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px">
<span style="font-size: 15px; color: #FFFFFF">Hagar Yasser Toto, PharmD</span>
<span style="font-size: 15px; color: #C9D0E0">Medical Content Specialist and SEO Strategist</span>
</div>
</footer>
<script>document.querySelectorAll('.menu nav a').forEach(a=>a.addEventListener('click',()=>a.closest('details').removeAttribute('open')));</script>
<script>
  window.addEventListener('scroll', function () {
    var docElem = document.documentElement;
    var scrollTop = docElem.scrollTop || document.body.scrollTop;
    var scrollHeight = docElem.scrollHeight - docElem.clientHeight;
    var progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    var bar = document.getElementById('reading-progress');
    if (bar) bar.style.width = Math.min(100, Math.max(0, progress)) + '%';
  });
  (function initTocObserver() {
    var headings = document.querySelectorAll('article h2[id]');
    var tocLinks = document.querySelectorAll('#toc-nav .toc-link');
    if (!('IntersectionObserver' in window) || headings.length === 0) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var activeId = entry.target.getAttribute('id');
          tocLinks.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + activeId);
          });
        }
      });
    }, { rootMargin: '-100px 0px -68% 0px', threshold: 0.1 });
    headings.forEach(function (h) { observer.observe(h); });
  })();
</script>
</body>
</html>`;
}

function getGuideGroup(post) {
  const category = String(post.category || '').toLowerCase();
  if (category.includes('patient')) return 'patients';
  if (category.includes('professional')) return 'professionals';
  return 'seo';
}

function updateBlogIndex(allGuides) {
  if (!fs.existsSync(BLOG_INDEX_PATH)) return;
  let html = fs.readFileSync(BLOG_INDEX_PATH, 'utf8');
  const groups = {
    seo: allGuides.filter(p => getGuideGroup(p) === 'seo'),
    patients: allGuides.filter(p => getGuideGroup(p) === 'patients'),
    professionals: allGuides.filter(p => getGuideGroup(p) === 'professionals')
  };

  const chipCounts = [
    ['medical-writing-seo', groups.seo.length],
    ['for-patients', groups.patients.length],
    ['for-healthcare-professionals', groups.professionals.length]
  ];
  for (const [id, count] of chipCounts) {
    const chipPattern = new RegExp('(<a\\s+class="chip"\\s+href="#' + id + '">[\\s\\S]*?<b>)\\d+(<\\/b>\\s*<\\/a>)', 'i');
    html = html.replace(chipPattern, '$1' + count + '$2');
  }

  const configs = [
    { key: 'seo', id: 'medical-writing-seo', number: 'I', numberColor: '#C8243A', background: '#F4F6FA',
      heading: 'Medical Writing <span style="color: #C8243A">&amp; Healthcare SEO</span>',
      description: 'Articles on medical writing, healthcare content strategy, and search optimization.',
      empty: 'More guides on medical writing and SEO are on the way.' },
    { key: 'patients', id: 'for-patients', number: 'II', numberColor: '#14213D', background: '#FFFFFF',
      heading: 'For <span style="color: #C8243A">Patients</span>',
      description: 'Clear, evidence-based health information to help patients understand their health and make informed decisions.',
      empty: 'New patient-focused articles are coming soon.' },
    { key: 'professionals', id: 'for-healthcare-professionals', number: 'III', numberColor: '#C8243A', background: '#F4F6FA',
      heading: 'For <span style="color: #C8243A">Healthcare Professionals</span>',
      description: 'Clinical and professional content for pharmacists, clinicians, and other healthcare teams.',
      empty: 'Professional articles are coming soon.' }
  ];

  function renderSection(config) {
    const items = groups[config.key];
    let cards = '';
    if (items.length > 0) {
      const newest = items[0];
      const newestImg = newest.image
        ? (newest.image.startsWith('http') || newest.image.startsWith('/') ? newest.image : '/' + newest.image)
        : '/og-image.png';
      const newestMeta = (newest.category || 'HEALTHCARE SEO').toUpperCase() + ' · ' + formatDateShort(newest.date) + ' · ' + newest.readMinutes + ' MIN READ';
      const featuredHtml = '<a class="feat" href="/blog/' + escHtml(newest.slug) + '/">' +
        '<div class="feat-img"><img src="' + escHtml(newestImg) + '" width="1600" height="900" alt="' + escHtml(newest.image_alt || newest.title) + '"><span class="feat-badge">NEW GUIDE</span></div>' +
        '<div class="feat-body"><small class="meta">' + escHtml(newestMeta) + '</small>' +
        '<h3>' + escHtml(newest.title) + '</h3><p>' + escHtml(newest.description || '') + '</p>' +
        '<span class="pill">Read the guide <span aria-hidden="true">→</span></span></div></a>';
      const older = items.slice(1);
      const olderGridHtml = older.length > 0
        ? '\n<div class="grid3" style="margin-top: 22px">\n' + older.map(p => {
            const meta = (p.category || 'HEALTHCARE SEO').toUpperCase() + ' · ' + formatDateShort(p.date) + ' · ' + p.readMinutes + ' MIN READ';
            return '<article class="card"><small class="meta">' + escHtml(meta) + '</small><h3>' + escHtml(p.title) + '</h3><p>' + escHtml(p.description || '') + '</p><a href="/blog/' + escHtml(p.slug) + '/" style="margin-top: auto; padding-top: 10px">Read the guide →</a></article>';
          }).join('\n') + '\n</div>'
        : '';
      cards = featuredHtml + olderGridHtml;
    } else {
      cards = '<p style="margin: 0; padding: 28px; border: 1px dashed var(--rule); border-radius: 16px; color: var(--muted); text-align: center">' + escHtml(config.empty) + '</p>';
    }
    return '<section id="' + config.id + '" style="background: ' + config.background + '; padding: 54px 5%">' +
      '<div style="max-width: 1180px; margin: 0 auto"><div class="sec-head">' +
      '<span class="sec-num" style="background: ' + config.numberColor + '">' + config.number + '</span>' +
      '<div><h2>' + config.heading + '</h2><p>' + config.description + '</p></div></div>' +
      cards + '</div></section>';
  }

  for (const config of configs) {
    const sectionPattern = new RegExp('<section id="' + config.id + '"[\\s\\S]*?<\\/section>');
    html = html.replace(sectionPattern, renderSection(config));
  }

  html = html.replace(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    (full, jsonText) => {
      try {
        const parsed = JSON.parse(jsonText);
        if (parsed['@type'] === 'Blog') {
          parsed.blogPost = allGuides.map(p => {
            const pImg = p.image
              ? (p.image.startsWith('http') ? p.image : SITE_URL + (p.image.startsWith('/') ? '' : '/') + p.image)
              : SITE_URL + '/og-image.png';
            return {
              "@type": "BlogPosting",
              "headline": p.fullHeadline || p.title,
              "url": SITE_URL + '/blog/' + p.slug + '/',
              "image": pImg,
              "datePublished": p.date,
              "author": { "@type": "Person", "name": "Hagar Yasser Toto" }
            };
          });
          return '<script type="application/ld+json">' + JSON.stringify(parsed) + '</script>';
        }
      } catch (_) {}
      return full;
    }
  );
  fs.writeFileSync(BLOG_INDEX_PATH, html, 'utf8');
}

function updateSitemap(allGuides) {
  const existing = fs.existsSync(SITEMAP_PATH) ? fs.readFileSync(SITEMAP_PATH, 'utf8') : '';
  const urls = new Map();
  for (const match of existing.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?\s*<\/url>/gs)) {
    if (!match[1].includes('/blog/')) urls.set(match[1], match[2] || '');
  }
  const latestDate = allGuides.reduce((latest, post) => post.date > latest ? post.date : latest, '');
  urls.set(SITE_URL + '/', urls.get(SITE_URL + '/') || latestDate);
  urls.set(SITE_URL + '/blog/', latestDate);
  for (const post of allGuides) urls.set(SITE_URL + '/blog/' + post.slug + '/', post.date);
  const entries = [...urls.entries()].map(([url, date]) =>
    '  <url><loc>' + escHtml(url) + '</loc>' + (date ? '<lastmod>' + escHtml(date) + '</lastmod>' : '') + '</url>'
  );
  fs.writeFileSync(SITEMAP_PATH, '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>\n', 'utf8');
}

function main() {
  const cmsPosts = [];

  if (fs.existsSync(POSTS_DIR)) {
    const files = fs.readdirSync(POSTS_DIR).filter(f => f.endsWith('.md'));
    for (const file of files) {
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
      const { data, body } = parseFrontmatter(raw);
      if (data.published === false) continue;

      const slug = slugify(data.slug || path.basename(file, '.md'));
      if (!slug) continue;
      if (EXISTING_GUIDES.some(g => g.slug === slug)) continue;

      const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
      const readMinutes = Math.max(2, Math.round(wordCount / 200));
      const { html, headings } = markdownToHtml(body);

      const faqSection = body.match(/## Frequently Asked Questions\s*\n([\s\S]*?)(?=\n##\s|$)/i);
      const faqs = [];
      if (faqSection) {
        const faqPattern = /(?:^|\n)###\s+([^\n]+)\n+([\s\S]*?)(?=\n###\s+|$)/g;
        for (const match of faqSection[1].matchAll(faqPattern)) {
          const answer = match[2].trim().replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_\x60]/g, '').replace(/\s+/g, ' ');
          if (match[1].trim() && answer) faqs.push({ question: match[1].trim(), answer });
        }
      }

      const post = {
        slug,
        title: data.title || slug,
        meta_title: data.meta_title || data.title || slug,
        description: data.description || '',
        category: data.category || 'Healthcare SEO',
        date: String(data.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
        image: data.image || '',
        image_alt: data.image_alt || data.title || '',
        readMinutes,
        html,
        headings,
        faqs
      };

      const outDir = path.join(ROOT, 'blog', slug);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'index.html'), buildPostHtml(post), 'utf8');
      cmsPosts.push(post);
      console.log(`Built /blog/${slug}/index.html`);
    }
  }

  // Merge CMS posts with existing custom HTML guides (CMS overrides if same slug)
  const cmsSlugs = new Set(cmsPosts.map(p => p.slug));
  const combined = [
    ...cmsPosts,
    ...EXISTING_GUIDES.filter(g => !cmsSlugs.has(g.slug))
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  updateBlogIndex(combined);
  updateSitemap(combined);
  console.log(`Updated blog/index.html and sitemap.xml with ${combined.length} guide(s).`);
}

main();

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
    : `${SITE_URL}/blog/og-share.jpg?v=6`;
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
        : '/blog/og-share.jpg?v=6';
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
              : SITE_URL + '/blog/og-share.jpg?v=6';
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

// Social share card (1200x630 navy card with portrait). Embedded because the
// publishing connector is text-only; the build workflow commits blog/, so the
// decoded image lands at blog/og-share.jpg and og:image tags point there.
function writeShareCard() {
  const b64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwMDAgQDAwMEBAQFBgoGBgUFBgwICQcKDgwPDg4MDQ0PERYTDxAVEQ0NExoTFRcY' +
  'GRkZDxIbHRsYHRYYGRj/2wBDAQQEBAYFBgsGBgsYEA0QGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgY' +
  'GBgYGBgYGBj/wAARCAJ2BLADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUF' +
  'BAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVW' +
  'V1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi' +
  '4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAEC' +
  'AxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVm' +
  'Z2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq' +
  '8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD4/ooor6A80KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigA' +
  'ooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoooo' +
  'AKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKK' +
  'KACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK9n/aG/4mureFfGVv8ALYavpC+RHJxKu1vMO8DI' +
  'HE6dCeQ3tnxiva9WiTxN+xlpOopcR3N54evjDcy3AYyxxs7IIkYjkbZbY4B24UDqoFeFmr9jisLiOnM4P/t9afikengf3lCvS8lL' +
  '/wABf+TZ4pRRRXunmF7Rrz7Br9pdmTy1SUb2xnCHhuPoTTtctjZ+JL2AxLEBMxVFxgKTlcY6cEcVn1ueIf8AS4dO1r+K8g2yk8Fp' +
  'I/lZsdADxjHp0Fc8vdrRl3TX6r9T16LdbLqtLrTkp/J+7L8eT9ehh0UUV0HkBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUU' +
  'UUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAF' +
  'FFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFA' +
  'BRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRR' +
  'QAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFez/A7/iofDPjb4fP+9k1HTjcWiXPzW8Ui5TeRztbc8ByFJ/d56qK8Yrr/hbr' +
  'sHhz4w6Bq10IxAtz5MjyyiNY1lUxF2Y8AKH3HP8Ad6jrXlZ3h5V8FUjD4kuZesfeX4qx3ZbVVLEwctno/R6P8zkKK9A+NXh1/Dvx' +
  'n1ZQsggv3/tGF5HVi4lJLnjoBIJFAPOFHXqfP67MHiY4qhCvDaST+858RRlQqypS3TsFblr/AKf4Ku7U/NNYyi4j/iYxt8rgDqFB' +
  'wxPT19aw61fDt8thr8JlEZt5v3E6yY2lG4OcjoOD+FViYtw5o7rX7v8ANaHblFSEcQqdV2hNOL8ubRP/ALddpfIyqKs6hZvp+qXF' +
  'lJuJikKZZdu4Z4OPcYP41WraMlJKS2Z59WlKlN05qzTs/VBRRRTICiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKA' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooA9r+JU7+PfgR4X+IhWOTUrN207UzDGrtnOA8rKB5Y3IGCEYH2gY6jd4pXsXwS1WDWdN1/4' +
  'VapJGttrltJJZySQiUQ3ITltuOTtVXBLAAwjHLZrybULC70vVrrTL+Lyrq1meCaPcG2OrFWGQSDgg8jivByZfVp1cA9FB3j/AIJN' +
  'tW9HdfL0PUzD99Gnil9pWf8Aijo/vVmVqKKK948s3tZKahoWn6zGrGUD7JdMTnMigbSTjJJXJzz2HasGtjw9NG9zNpFy2231BREW' +
  'xnZIDmNuOThuMZA556VlTwyW9zJbzLtkjYo65zgg4I4rmoe43S7ar0f+W3pY9fM39ZhDHL7Wkv8AHFK7/wC3laV+rckthlFFFdJ5' +
  'AUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUU' +
  'UAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFF' +
  'FFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAB' +
  'RRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAGjoOt3/hvxNY67pkmy6s5' +
  'lmTJYBsdVbaQSrDKkZGQSO9ek/HDTINS1XS/iXozyT6T4hto2ZmIbyJ0QKY2Kjap2qBt3E7kl7CvJa9i+FlxB43+H2t/CXVJ4xPI' +
  'hv8ARJZ2H7qdeWRS24qCcNhFztac55rw82j9WqU8xivg0l/ge/8A4C7S9Lnp4F+2hLCP7Wsf8S2+9afceO0VJcW89pdy2t1BJBPC' +
  '5jkilUqyMDgqwPIIIwQajr2001dHmNWCt7WEfVNLt/EMaMzECC8IH3ZFAAY/7wK9BgdOprBrT0S+gtbuS3vi32G6jMM4A3bf7rge' +
  'qnnODjnArGvFq1SO6/FdV/XVI9TLasHzYWs7QqW16Rkvhl8rtP8AuyfUzKKuapps+lapLZTq2VPyORjeueGH1/8Ardqp1rGSmlKL' +
  '0ZwV6NShUlSqq0ouzXZhRRRVGQUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFA' +
  'BRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRR' +
  'QAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUU' +
  'UUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAF' +
  'aOg63f8AhvxNY67pkmy6s5lmTJYBsdVbaQSrDKkZGQSO9Z1FTOEakXCSunoyoycWpR3R7F8btA0m9tNH+J/hiGNNM11ALlU2jZck' +
  'FssAxG9gHDBRgNE2SS1eO1698FvEemXUGpfC7xKudK8QZEEpMYEFwUxn5x95tsew84dEwvzEjzbxL4d1Lwn4rvfD2rrGt5aOFcxP' +
  'uVgQGVlPoVIIzg88gHIrw8nnPDSlltZ3cNYt/ag9v/Afhfy7npY+Ma0Y4ymtJaNdpdfv3XzMqiiivePLN+22a7oH2BvLGo2Slrdj' +
  'uLzxjJMY9SOw/AAcmsCnwzSW9zHcQttkjYOjYzgg5B5rZ1aKPU9P/wCEhtjGsjMEvLeMf6pz0fp91sZ57nqe3Mv3M7fZf4Pt6P8A' +
  'P1R7M/8AhQoc6/i01r/eguvrFWT6uNn9mTMOiiiuk8YKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACit7SPBPjDXorabSPDGq3cFy+yK5jtX8lju2/wCs' +
  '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' +
  'xg+D8/gm7fXtBjkn8OzPyMlmsWJ4Rz1KEnCufZW5wW8Htrm5s72G8s55be4hdZIpoXKPGwOQykcggjIIr7H+Dnxj0/4j6O3hPxYt' +
  'sNfELRvHIi+VqcW07iF6b9ud8fQjLKMbgnyrhiMgqvFYO8qL+KHbzX+e663Vz2lOjmsPYYjSp0l/X5dfJnytRXrXxg+D8/gm7fXt' +
  'Bjkn8OzPyMlmsWJ4Rz1KEnCufZW5wW8lr9EwGPoY+gsRh3eL/DyfmfJ4rC1MLUdKqrNf1dBRRRXYc4UUUUAFFFFABRRRQAUUUUAF' +
  'FFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFA' +
  'BRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAElvcT2l3FdWs8kE8LiSO' +
  'WJirIwOQykcggjIIr17w58WdC1/S7fw18X9Gj1myhRYrbVVjJuofnGTI4YNjAXLJhiEwQ5YmvHaK4cdl1HGxSqqzW0lpJejWqOnD' +
  'Yuph3eGz3T1T9UeteIPgdqTaInib4falH4n0OdDNEI/kuVT5jjb0cqFCkDDliR5YxXktbXhzxb4k8I6g154c1i5sJG++sZDRyYBA' +
  '3o2VfG5sbgcE5GDXpv8AwsD4b/EX918TPDv9jaq3/Me0YEbv99cM33UjQbhL1ONleequPwLarR9tT/mivfXrHaXrHX+6dbp4XE/w' +
  '37OXZ/C/R9Pnp5njFFem+I/gl4k07T11jwrdW3i7Rn+5d6Vh5DghT+7Utn5iw+QvgKS22vNri3ntLuW1uoJIJ4XMckUqlWRgcFWB' +
  '5BBGCDXp4TH4fGR5qE1L816rdejRxV8LVw7tVjb+uj2fyI6KKK6zAKcjvFKskbsjqQyspwQR0INNooGm07o2LTxTrtngLqEkqhtx' +
  'WfEm72yeccdiKk/tzTrj/kIeG7F9v3PsrNb49c4zu7fTn1rDorneFpXuo2flp+Vj1IZ3jlFQlU5orpJKa+6SaNzzfCU372W11W1Y' +
  '9YYHR0X6FuT68+tH9neG3+dPEkkStyI5LNmZB6Eg4JHqOKw6KPq7Xwza+5/mmP8AtWEv4uHpy+Uo/wDpEo/dt2Ruf2DZT/PY+I9N' +
  'eMcE3JNu2fZSDkdOfr6Uf8I1/wBR/Q//AAK/+tWHRR7Kr0n+CD67gnq8Mr+UpW/Ft/iwoooroPJCiiigAooooAKKKKACiiigAooo' +
  'oAK90+CHwfg8QRQeNPE8cc2lhz9jsSQwuWVipeQf3AwI2H7xHPy8PznwZ+FyePtbm1HVzImh2DqJVUMpupDz5Sv0AAALEHcAygY3' +
  'bh6j8cPi/pngHwzJ4I8L+WNcmtvs4W1YxrpcLJhW+TG2TaRsUY28MeNof4jiPOqs6n9l5e/3j+Jr7K9e/d9Nlq9PpMoy+nCH13F/' +
  'Atl3f9f1YxPjz8eP7F+0+B/A97/xNOYtQ1OFv+PTsYoiP+WvZmH3Og+fJT5M/lTtvOcD6A0FcLwTWmW5bRy+j7Klv1fVv+tl0Mcb' +
  'jamLqc8/kuxGeeRVicEafbsDwSw+mKgwMYFSyFmtIlP3VJwK9G5xlftTCBUmB2phzigBh3A4zSjJjY+lL2OaRAdrru4oAaCCKQgE' +
  '5NOSN2IVEZiewGauw6NqM2D5IiQ/xSHH6UgKHOfalreTw2vHm3y++xM1di8NaYM77ieX8lo5rDsckQx7imnjrXaHw1ox6C4H/A6j' +
  'fwvpjLhJbhfxB/nRzILHH0V1UnhGLaPJv3BPZ0HH5VSn8KainMDRTj0DYP60c6Cxg5z0o5HFT3NncWjbZ4XQ+4quOtVcGhec0qH5' +
  '1+tAHU0g4dcetDA0wpFLg0vfmkLcn0rJFIjcHGeKfZnF5Gf9oUEgjmiDH2tR23L/ADolsHU7zxGP9An97iH/ANArjr3gIPxrtfEa' +
  '/wDEqmbt58H/AKAK4q+xmPB7D+tZQNHsUzg8Uwqc0/vQetaogv8Ahr5fF2nn/psorS8TjbIB9T/481Zfh448X6d7XC5/OtbxbxOB' +
  '/tEf+PNWcvjRcXoc2BxSjIOaBnjjFLWliBSR19aSiiqAKcec+9NxSjNJgOzmlzik7c0mRjgHp3oKVx+7J65qa2u7izvIbuzuJLe4' +
  'hdZYpomKPG6nIZWHIIIBBFVl64J59fWnjik1dalrTU+zPg58ZNP+JGkN4T8WLbDXxC0bxyovlanFt+Yhem7bnfH0IyyjG4J5Z8Zf' +
  'hP8A8IHqCa1o779AvJvLjjd8yWshBbyznllwrFW5OAQ3IBbwy2uLmzvYryznkt7iGQSRTROUaNwchlYcgggEEV9tfDr4ieGvjT4G' +
  'utE1yxtl1IQ7NR0pydsi5H76LnOzODkHcjY5+6zfKS9rkGJ+uYZN0ZfHHt5r9O22zPajyZpR+r1tKi+F/wBfj9+6PkKiu4+KPw8n' +
  '+HfjEaes0l1pt0hms7l0IJXOCjHAUuvGcdmU4G7A4ev0nC4qniqMa9F3jLVHx9ejOhUdKorNBRRRXQZBRRRQAUUUUAFFFFABRRRQ' +
  'AUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUU' +
  'UAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAG14c8W+JPCOoN' +
  'eeHNYubCRvvrGQ0cmAQN6NlXxubG4HBORg16jb/Fzwb43u4rf4teC7KUhwI9U00SI0S5wFcBvMKDfIxw57YQnmvFKK83GZThsXL2' +
  'k42n0lF8sl81r99zsw+PrUFyRd49nqvuZ7P/AMKW8N+K/wB/8MviFp2ob/nGn6kTHPFGvys7bRv+/jGYlGGHJ4Lef+Ivh3428KRN' +
  'Nrvhu9toFRXe5RRNCgLbRukQsqknjBOeRxyK5y3uJ7S7iurWeSCeFxJHLExVkYHIZSOQQRkEV6L4d+OvxF8PxLA2qx6vAqMqx6oh' +
  'mIJbduMgIkYjkDLEAHGOBjjdDNMK/wBzUVWPafuy/wDAoqz+cToVTBVv4kXB946r7nr9zPNqK9n/AOFl/CjxP/pHjv4Z+Vfr87XO' +
  'jPs+0yPzI7gNGeSARuZzyeepMjfDP4Oa5aJc+GvizHp6I7JMNY8sM5wpG1X8lgOTzhgexGDT/tz2OmLozp+duaP3xv8Ail+DF/Zv' +
  'tNcPUjLyvyv7pW/M8Uor1bVf2ePiRp/lfZLbTtW353fY7sL5eMY3eaE65OMZ6HOOM8pf/DL4hadqElnceDNaeSPGWtrVriM5APDx' +
  'hlPXsTg8dRXXQzjA1/4VaL+av925hVy/E0vjptfJnKUUUV6RxhRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABXReB/B9/458bWnh6wf' +
  'yfNy81yY2dYI1GWcgfgBkgFmUZGc1g29vPd3cVrawSTzzOI44olLM7E4CqBySScACvsP4f8AhrRvg/8ACSbUfEN5FZysi3mqXUwX' +
  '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' +
  'P5V+h3izwdonifRZ7XUrKKZXXBDrnP8A9evgr4x/C2++GPiaPUdNLvpNy58qTJPlt12k19NgcxWI92W587jssdD34bGXeXT3XhDU' +
  'fMwGhigiAHXarHBP51xmpn93CevLf+hGt0XbXGi3Lw8i5iCuD6qwP+NYWpAhIQf4cj9Sa9aKPFkUgBgU1uBThQw44rUysW9EbHiL' +
  'T2P/AD8xH/x8V0vj7/j/ACen76Yf+RnrmtGX/if2A/6eY/8A0MV1HxBGLx/+u83/AKOas5fEi47HGr0o7+9A6Uh61ogA0UUdutMa' +
  'QUUUf54oBijGKMe9A6UvXipuCY2ilwMUYFJvUG7je/WnjikwKWi4goBpDS0N6FIARmvf/wBlrxfLp/j298HXN1iz1SBp7eJg7f6T' +
  'GMnbj5V3R7yxI58tBngA+ADrVvTdRvNI1q01XT5vJvLSZLiCXaG2SIwZTggg4IHBGK4swwixmHnQfVfj0/E6MJiHh60aq6H0R+0n' +
  '4VksPG1n4rt7bFrqMIhnlXe3+kRjA3Z+Vcx7AoB58tzjgk+IV9oePLC3+I/7Ptxd6fbSlruwj1WxR7cSzBgolVFUE4dlzH8pP3z1' +
  '6H4vrfg3MHicB7GfxU3yv06f5fIniHCqjivaR+Gevz6/5/MKKKK+tPBCiiigAooooAKKKKACiiigAooooAKKKKACiiigD2v9l/4v' +
  '6P8AB34zvrHiKCR9H1GzbT7qaFN72wLo6yBRywBQAgc4JIyQAfqv4w/CT4a/tQXum+LvBfxT0iHWLa0FoPLkS4SWIMzqrxhleNgX' +
  'fkjPOCK/OmisJ0by54uzNI1LLlauj7Bh/YI1q2mEviD4o6DYWQOWmjtncgfR2QfrXqNn8TvgF+yr8KJvCvhDX08V60ztcSQWU6zy' +
  'XVwVC7ppU+SJRhRt6gdFY5J/O2ik6Ep6TldfcNVFH4UbnjLxZrHjrx7qvi7Xpll1HU7hriYqMKueAqjsqgBQPQCsOiiuhK2iMgoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAr034C+HLTx' +
  'D8Y7Z7xv3elwtqQjwf3joyKgyCMYZ1fuDswRg15lX1P+zV4dfTvh9f8AiGZZFfVbkLGC6lWihyoYAcg72lBz/dGB3PzvFWO+p5bU' +
  'knaUvdXz/wCBdnrZHhvrGMgmtFq/l/wbHG/tX+JpGvdC8GwtKsaxtqdypRdjkkxxEN97I2zZHA+Yde3zSBXoPxn1qDxF8adZ1a18' +
  'vyGk8mN4pRIsixgRBww4IYIGH16nrXn54OM1wZLhPquBp0ra2u/V6v8AyOnMa/t8TOfS9l6LQTb9aDTsmkr0ziG0UpGaXNJgIMk8' +
  'HntxVjIE0gHKooQf1qFAMg5I5HSnRvvSWQHgyHrQhNkaff604tgHpUcbDOWBz7GnMwJoYXAMO9IoPqB9aQ8GgnikMUcybad1wPSm' +
  'IRguTjIp4IA60rAL2OKMkim7sZpyH5smpY0PXGKWI7nx60nB4A5pygK+4emKQybO2nIeaYDu7YqWOKSe4jgtoneWRgiIvJZjwAPx' +
  'pN2VzRRvsdL4K8H6l418V2+k2H7tCQ9xcFcrDH3Y+/oO5r7g8F+HdI8KeG7fRdHt0jhhHJxgyHu7epJ5rz/4TeB4vBPg2GCSMG+u' +
  'QJbx/wDb7KPZc4r1C1Yrgg896+PzPGutLkXwo+xyvARow55fEzq7aVWAUHnFX1A8tR361z8E3y8cHt71rWsx2AHnivIR6c9C4PUq' +
  'cc9PapEwMnsegqPdkYHUUFx7A0yEyb5ScHgilGBz2quWPJxmned8o4HA6UrDuLIw+Y9ulef/ABH8Ead428EX2jXUKDzo2CP3V/4W' +
  '/A13LNuTBIGazrpzjaKSqOlJSj0G4KcXF9T814dPvNG1DUdC1CPy7mznaORD2YEg/hWPqqbCoJ5r3j9o/wALronxhsPEluhW31qA' +
  'iXaODMnyn8xtNeG64gWQA9Rx+tfe4Ssq1ONRdT4fHUPY1HAyACcUppwGBikI4612HAWNJyNatD6Tp/6EK674hAm7fIwTPLx/22au' +
  'Q0/I1S3I6iZP/QhXY/EQkXzf9d5v/RprOXxIqOxw4Hb1owB2pw6UHBFaDQwdM0opcUlFyrhRRRUtksTFGMetKOvJxRUsQc9zRRRT' +
  'QB36fkKXsRSfjQOKrYaEwc0tHU0uKla7jQlFKRzmjB9aGrAfXn7K/iaTU/hrqPhqd5XfR7oPESihFhm3MFBHJPmLMTkfxDBPQeI/' +
  'Erw5aeEvitrOg2DZtYJg8K4PyJIiyKnJJO0OFyTk4z3q9+zd4gt9C+Oltb3QiVNVtZNPEskojEbkrIvUfMWaJUC8ZLj6H0z9p7w6' +
  '4u9E8WRLIyMjadOxddqEEyRAL97JzNk8j5R07+DldT6hn0qT0jWV/K+/6S+89XGw+tZXGf2qb/D+rfcfPVFFFfop8kFFFFABRRRQ' +
  'AUV6N4A/5Fqf/r5b/wBAWuqrxMRnHsakqfJe3n/wD9Iynw9/tDB08X9Y5edXtyXt8+ZfkeH0V7hRWP8Ab3/Tv8f+Aej/AMQu/wCo' +
  'r/yT/wC3PD6K9woo/t7/AKd/j/wA/wCIXf8AUV/5J/8Abnh9Fe4UUf29/wBO/wAf+AH/ABC7/qK/8k/+3PD6K9woo/t7/p3+P/AD' +
  '/iF3/UV/5J/9ueH0V7hWH4w/5Eu9/wCAf+jFrSjnXtKkYcm7S3/4ByY/w4+qYWrifrN+SLlbkteybtfmPK6KKK90/MQooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACii' +
  'igAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK+0raRPhf+zn' +
  'DLJbx2dzpmlhmhlLTL9scZKsVJyGnfBwcDPBAHHyX4J0hNe+JGhaRNZyXcFzfQpPDGGy0W8GT7vIAQMSR0AJyMV9MftFa1/Z/wAJ' +
  'V0uOS38zU7uOJo5D85jT94WQZ7MkYJwQA2OpFfBcYS+s4rCYDo3d+m35c3T9T6jIF7GhXxXVKy/r1sfH+rgmWA+sZ/nWVtPJ5rY1' +
  'kYS0PfYwP/fVZY6V9AzxyPHHPWkpxpG4pDuNPFHUZpaKkYEgGEZwd+aIht08n1JP60yTAu4R6KWp/XTQM84/rVIlkMbYA4p4O49K' +
  'jXrntTlJBoGhzAZGaa/3CB1pzHpUefnx61Ix4IEYQ9acTzTmAKjjkd6hdsOD270APyC2PapQAEz0NQxKSxYjinu3BH4VDAeW3cgV' +
  'JHkqSWUY7dz9KhBAXv8AjT1akMmXNe7/AAJ+H5uJk8aarbAohIsY3XO7sZf6D8a85+GnguTxx41isJUkGnQYlvJF4wnZQfVv5Zr7' +
  'NtNOgsbSG0tI1jgjQJGqjAVR0FeJm2N9lH2cN2e7lGEdSXtJrRFi2RsYIIx0GK1reM4AbB+lVLeIKRurXt4cKDXyerPrkya2Rg24' +
  'txngVrwkl8gbfpVeKAsisBxmtCCIFDtB3DmmkRJ3ZIjNhTgtzg84pXc5+UKp75PH504YdQTHjHGOlJv+baflOcgY/rTsQRSNIpzu' +
  'DD27f40eYcDcpBok4OMdaNqqMhuTwNxqRpilgoywwKo3B656GrzbmGF6evc1RvAQjHFZTNYM8M/aW0JNX+CNzfRDNzo9xHeIR125' +
  '2v8Ao2fwr461l1nto51P3iD+lfoJ4r0yPW/C+p6RcJujvLWSBl/3lI/nivz2kST+x5YJcmW3cxsD2IOK+r4frc1FwfRny+f0eWam' +
  'upnqDilPHWnqMCkYfLmvoEfOEliVGpQZ/wCeqf8AoQrsfiLg6hJz0uZx/wCRTXG2P/H/AAkf89V/9CFdn8RMC9nOOlzOf/IhrOd+' +
  'ZFx2OHHSikX7tL2rUVwpvelJwetJ1qbA2HPfFFA6UcdzSaC4UUUfSkMKKKKcQCgjA5opcDFDdwEpc0HpSUgHUc+tNzz0pc079wL+' +
  'iatcaD4m07XLRInuLC6iu4klBKM8bhgGAIOMgZwRX2x8X7Kz8Z/s9XWq6VF9uRIYdXspdxixGMM0mGx/yxaT5WGeemcV8M/yr7o+' +
  'DuoWnjX9m/SbPUhazxizfSLu3t3I2omYgrYbKsYgjHkH58jAIr5fiOTw1TD46O8JL7t/079T3Mo/fRq4Z/aX/A/U+OaKkuLee0u5' +
  'bW6gkgnhcxyRSqVZGBwVYHkEEYINR1+nJpq6PjWrBRRRTAKKKKALNvqF/aRGO1vrmBCdxWKVlBPrgH2qX+2tY/6C19/3/f8AxqjR' +
  'UOlBu7SOmGNxEEoxqSSXmy9/bWsf9Ba+/wC/7/40f21rH/QWvv8Av+/+NUaKXsaf8q+4r6/iv+fsvvf+Ze/trWP+gtff9/3/AMaP' +
  '7a1j/oLX3/f9/wDGqNFHsaf8q+4Pr+K/5+y+9/5l7+2tY/6C19/3/f8Axo/trWP+gtff9/3/AMao0Uexp/yr7g+v4r/n7L73/mXv' +
  '7a1j/oLX3/f9/wDGj+2tY/6C19/3/f8AxqjRR7Gn/KvuD6/iv+fsvvf+Ze/trWP+gtff9/3/AMajm1PUriFobjULuWNuqSTMwPfo' +
  'TVWihUoLVRQpY3ESTjKpJp+bCiiitDlCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiig' +
  'AooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooo' +
  'oAKKKKACiiigAooooAKKKKACiiigD1b9njSv7Q+NkF35/l/2daTXW3bnzMgQ7c54/wBduzz93HfI6f8Aaa1TzvFmhaL5GPsto915' +
  '2773mvt24xxjyc5zzu7Y5f8Asu2FpJq3iXU3izdQQ28Ecm4/KkjOzjGcHJiTnrxx1OeU+PN9dXfxx1K3uJd8dnFBBAu0DYhiWQjI' +
  'HPzSOefX0xX57iZfWOJHf/l3D810/wDAuv8AkfV0l7LJ1/fl/X/pJ5NrXNta+oLj+VZHQGtbWG/0eAcD5m4/KsnqtfSM8QYxA7Zp' +
  'pOTmnFeOtJik2UJx6UDr0pcUY5FICKU/8TQIvQJgflUgwNOAHvVaQn+0yc88r+lWBtGnMPeqJK6Nx/SnZOQQcc1GvrTu1AD2OaiB' +
  'zMPrT2O1cgZpFQCcYqSiwSAmaqZLMF9amnICFM+/FRWylpd/pSYFoDZGAM1Hks2aexJ6UBcc0gFHSpraGW5uY7eCMySyMFRAOWY9' +
  'BUQ6evtXWeB7ldJ1g6yLL7XeQj/RYmHyq5/jbHp2FZVJcqbNaUHKVj6c+HHhnT/A/g6G1lliW6cCW7lJADSHqPoOg+lbV/8AFDwx' +
  'ppZZLtZWTgrCC2K+eTY+N/Fl4ZLq41AEtkKEKqAewUcVpWfwy8QwXQdbe7LHq4YZx7qRXzk8NCpJymz6anip04qMInuNt8XvC007' +
  'RyStGFHLMQoB+p/pXT6b8S/Bd5JFEmv2wdxwW3Bc+mSMV8zah4G8T2cTTnSpZVXltgzn6CuambU7CcNdadc2hibAJGP/AK340lgK' +
  'UtEyZZjWj8SPvzTdX0+aINb3UM8Y4JjkDD9K0vtsCyCWLhWGCSfyNfn7ZeONZ0yVZ9M1C6tWzkEScjPbjr+Oa9G8MfHLxUlwltc3' +
  'cN8pKqFmi5J7/MORnt78d6yqZY46pmtPM1L4j67F7CJAhdpAe69M1Is0bvtHJPSvHdC+JUc+mb9SmiW4WUq2CFQDjA+vIHvXpOla' +
  'jFe2UV1H8quoZcjBwfX0rzatN09GenSqxmtDcZAxB9Kb8i7vX1qtJdMpBP3cVRvNSSKDeHIA61g9dEaNpas12eNVODz/ACrPuZlk' +
  'UjnPSvPdc+L/AIY0ESJJqEM1ypx5KNu/XpXFat8f7FLWV7G0laQr8gXgZ9ya6qeX1aqvFHPPHUabs2etXafKWHWvgf4kaI3h74ue' +
  'LNK2bIvtLTxr22vhwR/31Xti/tBeJ47zdLpdhdRKMCEbssc92+npXlvxn1/TvFfxDtvE2nWz2pvtKRbm1kPzQyoSpB9QRtIPcGvX' +
  'ynC1MNUal1PJzbE069Jcr2PMB2pW6Ug6AUrfdr6RWPmEOswRexHI/wBYn/oQrs/iN81zcED/AJeZv/RtcbaHF0jE8Bl/9CFdl8Qw' +
  'ftMueMXExI9cyCon8SNFszhl6UtKRxSVZmkIfpSYNOx2o7YoHsNxScZp9Jj2oASiijsaBBRx2FFFJq5aClJ4pp6gE4zSfjRyjuO6' +
  'Uc+tNzjrQTxQlYaYo607NRd6dk4/wpNA7D8ivq79kzWPP8G+ItB+z7fsl7Heedvzv86PZt244x5Gc553dBjn5N3V7/8Asm6leR/E' +
  '3WtJSbFnPpZuJYtoO6SOVFQ5xkYEsgwDg7uegx4XEVH2mX1PKz+5r9D0snqcmLh56fgc18WtK/sf42eJLTz/ADt92brdt2484Cbb' +
  'jJ6eZtz3xnjOK4yvXv2kLC0s/jHFcW8WyS806KedtxO9wzxg8nj5Y0GBgcZ6k15DX1+SV/b5fQqPdxV/VKz/ABPDzKl7LFVILuwo' +
  'oor1DiCiiigAooooAKKK6PVvh94+0HQV1zXfBHiPTNLbbtvr3TJoYDu+7iRlC89ueaV0gOcooopgFFFFABRRRQAUUUUAFFFFABRR' +
  'RQAUUUUAFFFFABRRRQAUUUUAFFFFABRVzStI1bXtYg0nQ9LvNT1CckQ2llA00spAJIVFBJ4BPA6A1f1nwb4v8O6va6V4g8Ka3pN/' +
  'dgG2tL+xlglny20bEdQWyeOB14pXWwWMSit/xB4F8b+EraG48VeDtf0KGdikUmp6fNarIwGSFMigE47CsChNPYAooopgFFFW9M0v' +
  'U9a1eDStG0671G/uG2Q2lpC00srdcKigknjoBQBUorY8QeEvFfhK5ht/FXhnWNCmnUvFHqdlJatIoOCVEigkZ7isehO+wBRRRQAU' +
  'UUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUVpaH4e1/wAT6sNL8NaHqWs3xQyC1062e4lK' +
  'jq2xATgeuKAM2itHXPD+veGdWOl+JNE1HR75VDm11G2e3lCnodjgHB9cVnUAFFFdHpXw+8fa74fbXdE8EeI9S0pd26/s9MmmgG37' +
  '2ZFUrx354pNpbhY5yitnw94R8V+LbieDwp4Y1nXZYFDzR6XZSXTRqTgFhGpwCe5qhqWmalourT6XrGn3Wn31u2ya1u4milib0ZGA' +
  'Kn2IoutgKtFFFMAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAPqP9mOwtI/h5q+ppFi6n1HyJJNx+ZI4kZBjOBgyvz15' +
  '56DHiHxKvrvUfjB4kuLyXzJF1CaBW2gYSNjGg49FRRnqcZPNfQn7OmmT2HwYF1M8bJqF9NdRBCSVUBYsNxwd0THjPBH0HzN4m1OD' +
  'WfG2saxarIkF7fTXMaygBgryMwDAEjOCOhNfnOXv2udYypvbS/4W/D8D63GLky7Dw2vr/wAH8fxOa1jmCEdMMefwFY/bFbGsf8e8' +
  'Z7Bv6VjnFfTPc8NBSc9c0vFNoGLmlU/MM02lX74+tAFNyF1Hb1+fpU6EG3mU/Wq92THqWQOjc1ZCqLmWI98YqgKqtwKfjnNRgFXI' +
  'PBFPPSgTHHoOTSoP3wphzt609GO/OKTEiK7Y+acc5qxAPLg+vNVv9bflQOBVl2/hHaoZQuTg4p2TimLz3p/agaLunabNqeoRWVup' +
  'Mkhx/ujufwr6K8K+HtI0bS4FS0jL7RlyOT71578OPDjxaedXuY2Dz8RZHRO/5mvQJr1rQjJOMdzXhY7EOcuWB9Bl2F5VzyW53Vje' +
  'Q2zllK47cVswazCcfvAteK6l4yltokit4HaZicgnA+uaojxHcOFk1jxCLOLOHitVzIoPfJ7fSvPeHnI9OVWlB2Z9CC/tLj5WZSfU' +
  '1h6vo2lairApC7EEFW53fnXn2j+IPh7EUj1PxbqyYUFpftB2ng8gBfatizv/AAtqEuzQfG8yOIo5DHfFJRllLY6K3HAODxmodCrA' +
  'l1qUtEY+pfD7SJJN0cHkNnnacD8qzl8EW9jOJraTDjBBbtg5GPpXYPc3dvcpb6hF80g3JJG2+OQeqn19utO1FQtsrr9c0vb1F1HH' +
  'DQkr2KWhaE0+qxu8hAVyy9wCTktjuee/SvePD9xssooAOigZ7fhXj/hyVftSc4x3r1zw8jNIigd65K83LVnVRp8mxvySMSNzHGOn' +
  'avK/ixql8mifYbB5C0p27YjgsR2PtXsFzbx+RkLg98V414yvIl1qRHCoIc7m64/Guek7TTNK0eaNm7Hzte+BPEt1I0scO9m5+dvu' +
  '/jWpofwh1/UCputRS2BI6fOT+NemLNd3kJe1+wwKOQ99PsJ9MLgnmkW88R2xD2mo+Hr4htvkw3ZVsj0yMV7Dxtfl5YxseR9VoJ+8' +
  'w0P4HabDk3uvXTSkcGKNQM/jXi/xl8OxeFfHaaRFtePyDLHJtwWVvX8RXu+j/EQy3kllfW8lreQttkibnHoQe4PY96+d/jH4qTxT' +
  '8Yb2W3ffBZQiyVgeCV+8f++ifyrbLJV6lf8Ae7I58wpUKdG8N2efjtSnmhRwKD1r6S1j5xDrc4uAfcfzrtPiDgzTDv58v/oSmuKh' +
  '/wBb+X867Tx4Q19checTOf1Ws5fEjSOiaOIAzSd6UdO1IetaEoM80UUfyoEwpcjFJ60HpQAh60neikOCpBoACeKQ+pprOMdaaZAB' +
  'QFx2R1yaZuOT3+tIWBXpSBhjGKCh2Wx60u71pm8DrSedCPusKRQ7cc0/JI6YqAzx56ikN2mO/WnYTZYCnGAK9Z/Zuv72x/aI0m2t' +
  'pwkV9BcW1yu0HzIxC0oHI4+eJDkYPGOhIrxw3foM16B8DNfh0f8AaH8LXV3HK0Ut0bMCIAnfPG0KHkjgNIpPsDgE8VwZnT58HVil' +
  'f3ZfkdWCny4im/Nfme5/tRWFpHq3hrU0ixdTw3EEkm4/MkbIyDGcDBlfnrzz0GPn+vpb9qHTJ5fDvh7WVeMQW1zNaupJ3FpVVlIG' +
  'MYxC2ee4684+aa7ODqnPlNLW7XMv/Jn+ljHiCHLj6mm9vyQUUUV9OeMFFFFAH3l/wT5/5E3xx/1+2v8A6BJXT3X7Y2jw/tCXnwq1' +
  'z4fSraRa0+iHU0vxPuImMQkaAxD5ScEjcSAT178x/wAE+f8AkTfHH/X7a/8AoElb2teJv2K/B3xt1bxHqoi/4Tay1Saa7Z7bUrjZ' +
  'eCQl2VWBh3B8kFeAcEdq82ok6srpv0OuLagrOxwX7cHwd8I+GdB0f4keGNKtdJuLq/8A7Ov7e0jEcU7NG8iSbBwGHlOCR13DPIr1' +
  '79ojwxr3jL9jvQvDXhnTJtR1S8m02OC2hHLHZkkk8AAAkkkAAEmvlv8Aai/aQsvjPPpvh3wtY3Vr4c02ZrnzbsBZbufaVD7QTtVV' +
  'LAc5O8k46V9SftI+I9W8N/sKLNo15LaXF5bWFk00LFXWNwu8AjplQVPsxptTSpqW9xJxblY+U/E37GHxo8M+C5/EckGiamtvCZ5r' +
  'HTrt5LlFAy3ysiqxAzwrEntmvH/AXgLxL8SvG9v4T8JWcd1qdwryKksyxKFUbmJZiBwPxr7t/YJ1K+vPgNrtld3U08NprTLAkjlh' +
  'ErQxsVXPQZycDuSe5r5j+CPwd1/4pfHfX9K8PeI5/DFhpjTG81C0LCRYmkKCJArLktgjk4wDnPAO8a0lzKT2M3BaNdTqR+wf8Z/s' +
  'Pn/2p4QEmM/Z/t02/wCmfJ2/rXg/jz4feLvhp4uk8NeM9Ik06/VBIgLB0ljJIDo6khlODyD1BBwQRX2JoPwz/Zs+GH7QOjaWvxo8' +
  'Z/8ACdW2o28SWkDGRJp2ddsEpjtmG1iQrKXHDEEimf8ABQiytzpHgPUfLUXAmvIPMA5KFYmwfoR+p9amnXk5qL1T8rDlTXK2jxnW' +
  'P2OPi7pfhPTNctJdB1k6lJBHb2Om3EzTkyjcC2+JUVVGSxLYABNc78Rf2bvHvwvvfC1p4lvtCafxJdGztUtLiSTyXBQHzSYwAMyL' +
  '93d0P4/cvxx8fa78Of2Lote8NXH2XVZbSys4LoAEweYqhnAP8W0Ng9iQe1fAGj/ELxz4z+I/g6y8XeK9W1yG01qCW3/tG4a4aJnl' +
  'jDbWbJAO0cZxxTo1Kk1zPYU4xi7Hoev/ALFvxk0PWNI0yBtA1ifU5HRf7OuZStsqAFpJmkiQKnIHGSSQACSKxvHn7Jvxk8BR2Es2' +
  'kWmuxXtwlqkmiStPslc4RXVkVlyeN2NvqRkV9O/t669qmm/BjQNIsbyW3ttS1Mi6WJivmqkZIRsdVyQceqj0rqfCfijWtO/4Jpx+' +
  'Jbe/mGqWvhW4MF0XJeNkV0RgfVQFx9BWar1OWMu7sU6cbtHypqP7E3xv07wi+ti20O8mjjMraXa3pe6GBkqAUCM3srnPbNQfsXqy' +
  'fteaSjqVZbO8BUjBB8lq9v8A+Cf2p6jeeGvHdrd3s88Md3aTokjltryLLvbnu2xc+uK8/wDgLDFb/wDBTfxDbwoEij1PWkRQMBQH' +
  'lAFXKpJqcJdEJRS5ZI+hPj5+0/bfBT4iad4UvPAp16G909b5rkagICgaWSPb5ZiYN/q853DrjtWevg74HftbfB648QaDokOi6yjN' +
  'Ab2K2SG7srgLkLKE4lQ5B5JBBOCrZx4L+33/AMnA+H/+xej/APSm4r1T9gXwxrel/DfxT4k1C2mg0/VruBLLzAVEohWTfIueqkyB' +
  'c+qEdqwcFCkqkdGXzOU3F7Hwf4g0PUPDPizU/DmrRCK/026ks7hAcgSRsVbB7jIPNZ1eifHnVrDXP2l/G+p6ZIklrJq86xyIcq+1' +
  'thYHuCVJB9687r0ou6TZzNWYV+lH7D8iQ/spPLIcImr3TMfQBY6/Nev0h/Yr/wCTQLv/ALCV5/6Alc2M/hmtD4jxH9uPwBb2fjvR' +
  'firoapLpniO3WK4mh5Vp0QFHz/txbcf9c2Pevq39nbwLZ/Cv4HeHfCF5sg1/UbeTV72E8O0jeX5mR/0zEkMZ+g9a8v8A2X9V8PfG' +
  '/wDZksvA/jKFb678H6jbMqOcsY4n8y2b/dwrwkd1UjvWt4K+JP8Awnn/AAUd8S6XZXHmaV4c8M3OmQBTlWmF3bGd/rv+T3Ea1y1H' +
  'Jx9m/s/0jWNk+fufKf7ZP/J4fiT/AK4Wf/pLHU3gz9jf41eMtAh1g2Gl6BbzoJIV1q5aKV1PQ+WiOy/RgD7V6P8AELS9M1n/AIKz' +
  'aZp+sRxyWjXdhI0cgyrslojopB6gsqjHfNe4/tPeBdC+IUOhaL4j+OmjfD2xh8yf+z9QMQ+3PlQJPnuIshMEDg4LGt/bOKhFdiOR' +
  'Nts+E/ip8BPiT8HvIn8XaVE2nTv5cWp2MvnW7PjO0tgFWwCQGAzg4zg4zfhf8IPHPxf8RTaT4M0xJhbqHury4fyre2U5C7355ODh' +
  'QCTg4GAcfdev6t8LI/2MNW+GWu/G3wf4w1C10W4igvW1S2WW4ljDSW2I/Oc7lIiUcknb74qL9jW1t9J/Y6utX0iBJNSnu724lAGW' +
  'eVAFRT/wFU49/ej6zJQbtrewvZLmseR/Cn9mj4n/AAh/ak8Da74itLC/0k3cscl/pUzTRwsbaUKJAyqy5PAOMZwM5IFXf21Pt3/D' +
  'UHw6/sz7P9t+zQ/Z/tOfK8z7Wdu/bztzjOOcV5r+yb4w8WXH7ZekSy6vfXb62bpdU82Vm+0jyJJNz+pDKrA9sV6l+2L/AMnafDD/' +
  'AK523/pYaHzKsubsNW5HbuYX7YX/AAu3/hCPDX/C1f8AhAPsf26T7J/wjH2vzPM8vnzPP4246Y5zXi/wv/Z3+KPxcsW1Pwvo8UOk' +
  'q5j/ALT1GXyIGYcELwWfHcqpAxg819T/APBQP/km3g7/ALCc3/oqu2+OF/e/Dv8AYBRPAE0ljFDYWFml1Zna0UEhRWcMOhbOC3X5' +
  'yevNTCq1TiorVsJQTk2+h8c/E79lj4rfCrwrJ4l1q30vUtIh2/aLvSbhpRb7iAN6uiNjJAyAR6kVz/wp+BHxB+MgvZfB1rY/ZbF0' +
  'jubm9uhEkbMCQMcseAeimuKs/E/iLT9L1LTbPWr6Ky1NPLvrYSkx3I3BhvU8EgqCD1FfR/7On7N+ofEr4YX3ivxF481Lw54Tedx9' +
  'jsJNpuTEPmmcsdiqvIBKseG6Ac9E5ShC8n+BnFKT0RQ1f9hj42abpb3drN4Y1aRV3fZbG+cSN7DzY0XP/Aq4n9nfT77Sf2yvB+l6' +
  'naTWl7a6q0M9vMpR4nVHDKwPQgjFfXX7NejfADw98TtT0/4RfFLxT4i1J7B2u9NvQ/2QxrJGDMP9GjUsGKqCGPDt1zXmni6yt7P/' +
  'AIK5aS1vGsf2i6tJ3CjALmzAJ/HGfrWKrSlzQl27WLcErSXcp/8ABQP/AJKT4O/7Bk3/AKNr48r7D/4KB/8AJSfB3/YMm/8ARtfH' +
  'lbYb+EiKvxs+1v2R/wBnHwprngZfix8RbCDUbeaST+zdPuwDbrHGxV55VPD/ADKwCt8oCknORjc179uX4f8Ah/WptB8H/DNtU0OF' +
  'jELkXEdkkqg4ykIib5T2yVOOoFel/A8L41/4J82Wi6BMi3k+hXukjDYMVxiWPn0OSG+jA1+ZeoaffaVqtxpmp2k1peW0jQz28yFH' +
  'jdTgqwPIINYQgq05c/Q0lJwiuU9b/aF8f/Db4keJ9E8R/Dzw0ugSPZsmqWgtEgYz7zhiY/lfI/i6nuBW74N/Y1+NXjDQIdYax0rQ' +
  'IJ0EkSa1cvFK6noTGiOy/RgD7VyP7Peg22pftNeAoddsm/s651ISRmeMiOdowWUAnhhvVQR74r6L/wCCgOva5b3Xgzw/Dd3EOkzx' +
  '3N1JEjFUnlVkA3eu0Hj03mtZScZRpQISTTnI+ePil+zp8UfhHp66p4n0mC40kuIzqemy+fAjHgB8gMmexZQCTgHNWPg9+zj43+Nm' +
  'gajq/hXVfD9nBYXC20q6nPNGzMV3ZUJE4Ix6kV9mfBC5uPHP/BO94PG0z3sD6bqFo1xdHczQRtIqMWP9wKAD22D0rk/+Cfv/ACS3' +
  'xd/2FY//AESKzdeahLumWqauuzPA/Cn7Gnxm8V6RNqUcOjaVbrI6QnU7mSJrkKSN6KsbEKcZBcLkYPQ1wK/BLx3H8e7T4Q6pa2ul' +
  'eIbqURxNeSH7OwKllkDorZQhTggHng4IOPWPhL418Sa3/wAFJodVvdWu3kvdXvrWVDKdpgCTBYsZxsUKuB0G0HqK3P2/4Yl+Mnha' +
  '4CASPoxRmxyQJ3IH/jx/OrVSfOoPqiHGPLzI988Y/sxaLrH7K8Pgjw/4V8D2HjddPsLdtc+wpFmaJojO/npEZfnCSDOMtu5xk18J' +
  'fFb4JeMPhF450zwnrs+napqWp263FsmjtLNv3SNGqYaNGLllPAB6ivtL4x/8or7T/sXtC/8ARlpXzV+xZpemal+1fp0moxxyPZ2N' +
  'zdWquMjzgoUED1Cu5HoRntWdCUowlJvRXLqJNpWLWgfsRfG7W9Gj1C6j0DRGkXeLXU71hNg9MiKNwD7EgjvivKPiZ8IvHnwk12LT' +
  'PGujm1FwC1tdwuJYLgDrscdxkZU4YZGRyK+4f2j/AIb+HPiD8TbCbxF+0hofgb+zrZDa6HeNErxOWLG4+a5jO5uADt6IMGqf7R/i' +
  'X4ZeJf2OLnQX+KPhLxT4l0qGzlt7i21K3ae6uY2RJJViWRiC6NKSoJxuPJxThiJNq+t/LYJU1Zny78P/ANl/x/8AEf4Ry/ETQtV8' +
  'Ow6ZH5+YLuedbg+TndhVhZeccfN+Vbug/sVfG3XfCUeuNbaLpbyx+ZHp2o3bR3JBGRlVRlUn0ZgR3xX07+yPfy6V+w++pwgGS1l1' +
  'CdAehKksP5V4R+xL4n8Qap+1RrEupaxeXb6npNxPeGaVm8+QSxEO2erDLYPYMR3odWp79uglCPu36nG/AX4B+KfFP7Q7aPrNhpds' +
  'PCWo20+uaXrGW86ETfPGqhHWTcqnhiFYEckGvpr9ob9k4/EJvDh+E+jeB/CosRc/b/8AR/sP2jf5Xl/6iFt+3ZJ97GN3HU15P8Yo' +
  'Yov+CqXhl40CtLq2iu5H8RzEuT+CgfhXQf8ABQ3/AFnw5+mpf+2tJynKpBp2uhpJRkrHx14t8M3/AIM8d6v4T1SW3mvdKu5LOeS2' +
  'ZmjZ0YqSpYAkZHGQPpXUfA7wVpvxE/aD8L+DtYdl0++uibkI20vHHG0rID1G4IVyOea8+rb8Ial4k0bxxpmseEPtX9t2UwubT7LE' +
  'ZXDICxO0A7hgHIxjGc8ZrsknytX1MFa5+iXxh+OXhP8AZjutG8I+HvhbHcQ3dp56i0dLC3RAxTaGEb734JIx3UkndXzr8cv2gvhb' +
  '8Yfgk9rp/gr+wfF8d9DKJJbWKQtF828JcKA3cZDBc8da7jQv27NA1fR49K+KfwxW8AwJ5LAxzxSHuRBNjb9N5rpPjf8ABX4P+Of2' +
  'Ybv4v/D/AEC30C7i04avbSWcH2VJ4sBmjkhHyg7d2CADuA5I68EIqnJc8de50ybknyvQ+X/g9+zj43+Nmgajq/hXVfD9nBYXC20q' +
  '6nPNGzMV3ZUJE4Ix6kV0vhb9jP4zeKdGl1OOHRdLgDusH9pXLxtchSRvRVjYhTjIL7cjB6Gve/8Agn7/AMkt8Xf9hWP/ANEivnjR' +
  'fHPjV/8AgoDbay+p3x1OfxaLCWMyN/qGuvKa3x/cCErt7Ae1bOpNzlFPYz5YpJvqeU+N/A3ij4deMrnwt4v0qTT9SgAbYxDLIh+6' +
  '6MOGU4PI9COoIr0n4b/sq/F34meHodf0vTLHStKuF3W95rE5gWdf7yIqs5X0bbg9ia+lP22dA0HUvF3wpl1MRxvdaq9hcPnaXtme' +
  'Hdk+i5P03n1r1j9onwnpHin4T2PhLUPivpXw10qS5UPLd+WiXaIh2243TRDaOGwCfujjipeJbjG3Ur2Su/I+Cfih+zL8VfhNoh1z' +
  'X9Os7/SEYLLqOlTGaKEk4G8MquoJ43FcZIGckVxnw9+GXjb4peJG0TwTocuo3Eah55Nwjit1J+9JIxCqOuBnJwcA1+g/wtn+EfgX' +
  '4G3Xwx8UftAeCvF+nTGeJXn1O1g8u2lQKYNpnfIB3kHP8eMcVQ/Y902y0H9k2/1PQoobvUpr69kldPmM0kXyRrkdRtVSB/tE96Pr' +
  'MlF33D2SbR806z+xB8bdJ8OyapAvh/VZY13mwsL1zOR3wHjVSfYNk9s1zn7LcfxBi/aGSL4dJ4dTX1sbhdviMTi2CDbvB8n593TH' +
  'brmvNZPH3jZ/Hr+NG8UaqviBpjOdRW4ZZQ2c9QeB229McYxXt/7E00lx+1qk8zbpJNMu3ZsYyTtJNaz51TlzO5nGzkrHN/tN23xD' +
  'vP2kWtPH6eHH8RzWltGF8PGYWpUghADP827nnPFdVpv7C3xsv7IT3Vz4W0xyM+Rd38jOPbMUTr+tav7UHhXWPG/7fVh4U0CRYtS1' +
  'C3soYJmYqIjtJMhI5AUAtxzxxXYeNf2fPgX8OHsLv41fHLxedbvAZY54WJkkK4y4QRTuBk9SfxrP2rUYpOza7XL5Lttnzf8AFT4B' +
  '/En4PJBc+LtKhbTrh/Ki1Kxl86BnwTsJwGU4BIDAZwcZwa+zv2Wv+TA9Q/3dT/k1b3x4ttE1T/gnpqMmm6ne63pqaRY3FhqWogm4' +
  'uEWSExzOWVTvZcEkqCdxyOawf2Wv+TA9Q/3dT/k1ZVKrqUrvuXGCjPTsfPP7Hn/C1/8AhMPE/wDwqr/hDftX2OH7X/wk/wBp8vZv' +
  'O3y/I53ZznPGK8/+JHhj4heMv2sNe8M3Wm6fqPjK+1Fo5bbRN4tnl2gkxmUghAoyS5GACTxXuX/BPr/kf/Gn/YPt/wD0Y1c3qPxK' +
  '0z4T/wDBSrxJ4v1q0mudNj1Ce2uRAoaSNJIgu9QcZIODjuMituZqrKy1sZ2XIrlZf2FPjWdK+1m88KLNtz9jN/J5ufTPlbM/8CxX' +
  'AeGv2dfiTrPxyPwu1Cxs9C16O1a/KarKRDJCpA3K8SuGB5AIyOCM8V9MeL/DH7Pv7RHxUi8UeHfjtf6T4lvxFBb2bOYwrqoRViil' +
  'VGDHA+VW5Ykjk18//tH/AA4+IPw8+Jmh2/jrxdL4simtBDpurzbhI8MchJjkDEtuUyZ5ZuHHPYFOrKT5W9fQJQS1S0Pr/wCPv7MO' +
  'j+PfhxY6R8LfC3gfwxq8OpJczXn2FbLfAIpVaPfBCzHLPGdpGPlz1Ar8+/iZ8Otb+FXxJvfBPiG6sLnULRInklsHd4iJEDjBdVPR' +
  'hnjrX3P+31/ybjof/YyQf+ktzX51UYTmcbt6BWte1gooorrMQooooAKKKKACiiigAooooAKKKKACiiigD7O+BX/JANA/7eP/AEpl' +
  'r48JJ6nNfYfwK/5IBoH/AG8f+lMtfHfevzfIv+Rjj/8AH/7dM+vzT/dML/h/SJR1gf8AEvU+jgfpWHW9qvOlkHqHB/nWDX1D3PCF' +
  'xxSfrSEGjNAC0d6QHNKOaAKeogm8JxjcoNWQ2TDIp++uDntUeoqdkUv+yRTYW36cAfvI3WmhMJ1IlwB+NR9BUl1nejZ4xUR5GM0x' +
  'IcpyeadGcHmo42Ib8KevBwKTKHWwxLI5HVqAxdzTVOy2yOppsPEgyeKhgWVGK6nwB4Sn8Z+NINLVWFsn726kHGyMdR9T0Fcyq7nA' +
  'HUnFfWPwX8Fr4b8LRSXcQF9d4mn9R/dT8B+prix2JVGm2tz0sswjxFTyR0qeDNltHHaRJFGiBETsqjgD8q5HxV4L1SISTRMpX2zX' +
  'uUG1wRgA4zio7zSY72JklXcrDkV8lDFtyu0fYPDJK0T4j8T6VrqamkcssxTO3A+XAqlqfhia30u1vN0kPmcNNIxKknpz0FfTvjH4' +
  'fmeDMcW/HIcLg/jXGw6HNp8Zt02iMrh4Z4w8UnrlSMV7NHHRa0PErYGXM2eF6Pe6rpNzdfZboh7iFreTfCsgK8cLuBwTgcjmvpbw' +
  '38BdP1n4UaXd6xYLBrDW4mlnQbHjJGce5xisXSNG07S9WXU7XwRorXEYLLI8TOu/1CFto/KvQ4vGev3Ua296iojLjbGdgB9TjqPb' +
  'rV1sYraGMMBO+55G91qvgm9uNI1+R9Q0hJwiXDH54T2x3/Gu+ltJLvw0byIboyoKsBnI9a6mGOzu1eODQtPlll6yvFvI9cE5xUs2' +
  'liy0SWyhUKG52qMBfYV5FSopPRHtUabgrM8/0lpLabD9+9ey+Ebn90hJyTxXl5sWijXMZyOpFdl4WvjFJHHuxmueorxOynA9gvET' +
  '+ykkQZPevjP42eIdY07xFJpul/u5LiQs9wxz5eegA9cV9lWDG70tlBz8uce9eNeNvCGhXN1Pdaz4fj1GNmDeb0IYcAGjCTjTq801' +
  'dGGLpSnDlg7HyZZ6i8Ok6tpusaNZane3KKYr+eeQy2hXOSgHytuyOvTFew+IPgnptr8MdM122jlsdTazSeeNHJw23P4ZrdTRPhxa' +
  '61BqNt4SkeW1YOLVp28mRgeCy9CPauk1vxT4h8Rq9jpuhx2tsy482fBYDHXHTOO3avalioPWJ4awFVP3jwXwtofjqJJr1Y0mtrKJ' +
  '2SWYbtoAJHA+8emM8CvFbaR5Jpp5fmZ9zsx7k1+gHhDwlFa+FvsUsS5kUqzHqQ2Rz69a+DL2wm0rWtWsJl2SWs8kDAjoVciujLMU' +
  'q0prqjmzTDunGLK4Py0UKMgU4r717CdzxBkfDn6f1rtPF533V4o+8Xxg/Ra4h5FhDFjjPAp+oa1c395LdXD+ZJIcnaMDpj+lS1qU' +
  'tBcALycexpheNepqi13uONh5HWmGRscKPxq0hXL3nxZwDSG4jHTk1nmSU+n1ApB5vdnp2EXjOf7oxUfnn1FVfJduzGnrayY+5QBI' +
  '1wDxuxUZn96eLV++BQtm+7lgKLgR+cx4C00ytnG3H41Z+yAcswIpfsyY460gKjM46HFNLv8A3jV8W6KeeaNiD+EflRcdzPIdj0Y5' +
  'pfLk7Kav4HIAApc5XjincEUBC+eVNSG2f2FW80hO7j0NK47FT7K/979K6v4Z24X40+D2z01uyP8A5HSuex710/w2H/F5/CGP+g3Z' +
  'f+j0rnxUv3M/R/ka0F+9j6o+r/2mf+SS6d/2F4//AETNXypX1X+0z/ySXTv+wvH/AOiZq+VKz4H/AORWv8TNuJf99fogooor7A8A' +
  'KKKKAPpf9lv9ofwV8EdA8R2PivS9evJNTuIZYTpcEUgUIrA7vMlTB+YdM14f8R/Edj4v+L/ijxXpsVxFZ6rqtzfQR3ChZFSSVnUM' +
  'FJAbBGcEj3rmKKhU0pOS3ZTk2rBX1j8bf2nvAPxJ/ZptPh5oWkeI7fVITaFpr23hSA+UMNhlmZue3y/lXydRRKmpNN9AUmk0j6l/' +
  'Zg/aT8DfBT4e6zoXirSvEN5c3uo/a430yCGRAnlImGLyoc5U9Aa4X4JfH2X4PfGPWfEqaTJqWi6yzpd2e4RyhfMLo6nkb1yeDwQx' +
  'GRwR4pRUujF3v1HzvTyPrzxF+0v8CR8UrT4h+EPhHfDxRLeQyX2sakE3RRhlErwwLM0bTFAwVjtwSCTXM/tS/tDeC/jdonhuz8Ka' +
  'Zr1nJpk88sx1SCKMMHVANvlyvk/Kc5xXzTRSjQjFp9gdRtWPrH42/tPeAfiT+zTafDzQtI8R2+qQm0LTXtvCkB8oYbDLMzc9vl/K' +
  'vmPwzqcGi+NtH1i6SR4LK+guZFiALFUkViFBIGcDjJFZVFXCmoLlQpScndn07+1F+0Z4I+NvhHQNL8K6Xr9nNp95JcStqcEMasrJ' +
  'tAXy5XJOfUCtXTf2n/ANn+xQ/wAH5dI8SHXG0WbThcLbw/ZfMctg7vO3bfmHO3PtXybRUewjyqPYftHe59I/ss/tBeDPghp/iiDx' +
  'Xpmu3jarJbPAdLhikCiMSBt3mSpj74xjPfpWB8N/jN4X8H/tkav8WdTsNXl0W8vdRuY7e2ija5C3DOUBVpAuRvGfmPfGa8NopulF' +
  'tvuHO9F2PvbXv2wP2bPEepxarr3wo1fWdRgjEUNzqWiWE0kaglgqu0zEDJJwO5NcF8U/24NW8Q+FJvDPw08OyeGbaaLyH1GeVWuE' +
  'jIwViRBtiOON2WI7YODXyNRURw1NO43Vkz339jPTru+/bA0C6t03R2NteXM5/uobd4gf++pUH41p/tt+K9G8TftMLaaPci4Oi6ZH' +
  'pl26/dE6yyyMoPfaJVU+jBh2rxvwF8SvGvww1u61fwNrI0q+urc2s04toZmaIsGKjzEbbyqnIweBXLzzzXV1Jc3MzzTSuXkkkYsz' +
  'sTkkk9ST3qvZv2nO+wub3eUjr60/Z7/ah8AfCb4ET+CvEekeJLrUJLu4uBLp9vA8W2RVAGXmU5+U54r5Loq6lNTVpCjJxd0bHh/x' +
  'b4r8JXM1x4V8TazoU06hJZNMvZLVpFByAxjYEjPY16l+zT8YfD/we+Mep+L/ABfbavqFveaVLZf8S9ElmMrzQybm8x0GMRtk5zkj' +
  'ivFaKcoKSafUSk07nrHxp+LFp45/aWuvif4J/tPSwGtJrN7tEjnhlhjRQ2FZl+8mRyf6V7Vc/tXfCT4neD7HSvj18KLrVbyzB23W' +
  'kuCCxA3MmZI3i3YGVDkcD2x8e0VDoxaS7FKbVz6H8a/G34N2/wAPtW8I/CD4MW+inVIDbTazqsnmXUcZIyE+Z2Gcf89Mexqv+zj+' +
  '0tefBF73RNW0ubV/DN9KLh4IHCzW02Apkjzw24BQVJH3VIIwc+AUUexi48rDnd7n15pn7SvwG8HfGK18VfD74R32kpdyyNrOpSKj' +
  'XJjZWJjtoDMYo9z7CSGX5QRjmuL+Pfx58IfFP44+DvGXh/TdbtrDRUiW5jv4YklfZcGQ7AkjA8epHNfO9FJUIp83UHUbVj6d/ai/' +
  'aM8EfG3wjoGl+FdL1+zm0+8kuJW1OCGNWVk2gL5crknPqBVr4S/teW/h74XJ8Nfip4SbxT4fit/scU0RRpfs+MCGSN8LIAOAdykA' +
  'Ac9a+WKKPYQ5eToHtJXufQHxC+KvwE/4QPVfD/we+EE+kXurosVxq+ryl5bdA6uVhUyy7d23BIZRjPBre/Z4/ao0v4W/D65+H/jj' +
  'w3d6voLySSQSWIRpY1k/1kTRuVV0JyfvAjJHIIx8w0U3Ri48rBTad0fYPgL9p/4HfDb4j3Evgn4ValoPhu5tX+1Tw7bm/uZ9ymNc' +
  'STYjiUeYSquckrwMVwviP48eENX/AG5tM+M9tputpoNq8DPbSQxC6OyDyzhRIU69Pn6V88UUlQincHUex71+1F8bfCnxt8W6Bqnh' +
  'XT9Ys4dPs5LeVdTijjZmZ9wK+XI4Ix6kV4LRRWkIKC5UTJuTuz1/4G/tC+LfghqtxHp0Eeq6FeOJLvSbiQorOBjzI3APlvgAE4II' +
  'AyDgY+ir79r/APZ48Ryrq/iv4NXV/rCqMS3OlWN2QR0AlkcNj8K+FqKznQhJ8z3KjUklY9q+Nnx9k+JnxO8P+KfC2ht4WXw7Gsem' +
  '7Jg7qyyeYr4ChVwcYUZHHU163dftY/CX4n+CLHRvjz8K77VLqzbes+kSDaXxgumZYniDd1DsDgdeMfHVFN0INJdgVSV7n1L8Vf2t' +
  'dP1n4Sn4XfCXwjJ4X8Ovb/Y5Zp2US/Zz96JEQkLu5DMWYkMehOah/Ze/aO8EfBPwZrukeKtK8QXk9/epcxNpkEMiqojC4YvKhBz6' +
  'A18wUUvYQ5eToHtJXuem/Df4i6J4P/aksviTqdrqEulQalc3jQ2yI05SRZAoCswXPzjPzevNdT+1B8afC3xr8c6JrPhWw1izgsLF' +
  'rWVdTijjdmMhbKhJHGMHuRXhNFX7Ncyl1QuZ2sfYXgj9rP4b3P7PFl8K/i/4H1jVrO1sotOc6dsdLmGLb5RIaSNkZQicgnlc5GcD' +
  'xXxJ8RfBfhf486T46/Z+0TUvDNlp0KMttqjNKzzZcSbszSEo6MFI3DjPA615PRUxoxi211G5tn2Hrv7TP7PfxUs7O8+Mfwb1W61m' +
  '2iEQn0yYNxknAkEsL7ckkKc4yevU+XfFH4y/DfW/h7L4E+FnwlsfC2mTTxzT6lOwe8nCHKqSMkDP952/DrXhtFEaEY7fmDqNn1j8' +
  'GP2nvAPw6/ZhuvhzrekeI7jVZReBZrO3heAecDtyzTK3Gefl/OvLf2bvir4e+D3xmk8W+JrPU7uybTprQR6dGkku92Qg4d0GPlPf' +
  '0ryCij2MdfMOd6eR7N8YfjPp3jH9qW2+LPgu0vrZLKSyuLaLU40R/Nt9p+ZUdhtLL/e6V7l4v/ak/Zw+LOhaZF8Vfhd4pvbmx3PF' +
  'HauhWBnC7wkqXETEHavUDOBxXxPRSdCLt5Aqj18zQ16bSLjxVqc+gWstrpMl3K9lbzHLxQFyY1Y5bkLgHk9Op61vfDDx1L8NPi3o' +
  'njmHTk1F9LmaX7I8piEoZGQjcAccMecGuRorVpNWZN7O59xt+11+zx4imGp+NPglJcamfmaU6XY3x3f9dJGRj9cVw/x0/bBj+Ifw' +
  '5n8AeBfDM+iaPdKsVzc3bIJXhUgiJI0ysa/KMnccjjAr5UorGOGgnct1ZNWPv/8A4J+/8kt8Xf8AYVj/APRIrhNF/aG+CGgfFjVP' +
  'F/jX4R3L+O7K9niGsaQVeK5ZWZBM0LyqkchHVgpJOTkZwPGvg9+0d43+CegajpHhXSvD95Bf3C3MranBNIysF24UpKgAx6g15Vqe' +
  'oTatrd5qlwsazXc73EixghQzsWIGSTjJ9aj2F5yctmV7S0Ukel/Hj44az8bviFDrdzaf2ZplhGYNNsFk3mFScs7NgZdiBkgAAKo7' +
  'ZPsWh/tc+EPFnwwt/BHx/wDh9N4ohtwv+n2TKZJmUYEhRmQpJgnLo4zk8DPPyRRWrowaStsQpu9z6c1P46fs/eFdHvIfhF8CxFqd' +
  'zA8Kal4gl8x7XcpUugMkrZwezr9a5T9n79pLXvgfc3emyaaNa8N30omnsDL5TxS4CmWJsEAkAAgjB2jkda8Ooo9jGzT1uHO73PrH' +
  'Xfjv+y4dZm8Z6F8Bry78WO5nVdRZYrLzjzvaNZXQ88/6sZ9R1ry39n34r6F8LPjy3jrxRZahc2b2txE0WmRo8geQgjAd1GOD3ryC' +
  'ihUYpOPcHN3ue8fE/wCP1nrv7WunfGPwHY3sC6elv5VvqsaI0hjBV1YRuw2sCRkHOD2r1H4gftSfAH4k6PYap4u+Dmraz4j0+M/Z' +
  'Ybm4WO3RjglGljkDOmR0aMj25r42opOhHTyD2j1PsXx9+114J8cfsq3vw/k0HW7bxHe6dBbyPDaQR2McqsjMExMWEY2kL8ucY4rL' +
  '+DH7T3gH4dfsw3Xw51vSPEdxqsovAs1nbwvAPOB25ZplbjPPy/nXydRS+rw5eXpuP2sr3PfP2XPjf4U+CXijxBqXivT9ZvItRtYo' +
  'IV0uKORlZXLHd5kiYGD2zWNqHxm0iL9rPWvivYeFodb0fULiYto+txqBNDJHsZXALqDjOPvDpwa8coq/ZR5nLuTzuyR9beH/AI2/' +
  'sj6P4gs/F8HwN13T/EVpKtzCLaUS28MqnKsqtcKnBAIPl8YBAryr9oP48X3xy8bWGojSRpGlaXE8NjamTzJPnILyO2ANzbV4AwAo' +
  '68k+PUUo0YxfN1G5tqx9r3/7XPwZ+JXwusvDPxp+HWv6lLEY5pk04oYmnRSvmo4midM7m47BiMmvk34gXvgvUfiRql78PNIvNJ8M' +
  'yOpsbK9YtLEuxQwYl3PLBj948EfSuaopwpRh8ISm5bhRRRWhAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQB9nfAr/kgGgf9vH/AKUy' +
  '18ddDxyK+q/2b7+7vPg5Lb3Eu+Oz1GWCBdoGxCqSEcDn5pHOTk846AV82eL7G10v4ha7pljF5Vra6hcQQx7i2xFlZVGTknAA5Nfm' +
  '+Ufus0x1N7uV/wAZP9T67MXz4LDTWyVvwX+Rzep86ec9iDWEe5roNRA/smRu4K/zrnz1Oa+oPDE7ZpKQ9KD0pMBacOM+9MFPzzSA' +
  'LvDWKjuOcVRtiCzqDjcuMetXLjmOPnAIK1m/NHMD0INUhWLcnz23Paq+7j3qwHBJBxgjj3qtIu1yPSncYobDA9qnIIl4Hfiq2fkF' +
  'TschTjtSARztgCd8mnRLkA1HKMvj0qaPoFBqWB3Pw00JNW8Ywz3KZtrRhK3Gct/CP619b6LOFij7cdhXz18NbJbHRFccPKd5J6+1' +
  'e06ReMIlG7O3qPWvmczm6kj7TJ6MaVLzZ6TaSKGyTya1oWQkA1x1nf8Ayr61vWt8JDjkGvClHsfQRjc6D7LFOm2RFb2rMvfBmm35' +
  'w8A2nrVyyuc8NnOa04AzS72kZgf4QamKnHYJUU9zkf8AhW2jq+Uadc9kfirFt4A0iKQExSSH1kbNdwsadVz0706O3DfMoY/hWnNU' +
  'ZzulE5s6VBZRbbSBUwdvyqBXOahalJmLFsejV6NcW7KhGePeuK16P5nK4J6U031CNKJxV7HuiIP3hnnHWqemyeRcqScbelW7gkO2' +
  '5hWfER9qwPu+taI0UbHt/hS4EumIwP3uoqHU7RHv7m3ZVIbDcj1rK8FXbRxpE5wp9K39aKx6xG65wy4/rXNLQhxuzhb/AMDWM9wZ' +
  'PIdJCc74+Ks2PhCO3HzMzr6E816DboslshIzxQ1rEi528E96z5pPqHIrmDFZrFAECgY5r4L+PWjf2H8dvFaKoWO7ljvEA9JVDH9c' +
  '1+gVzIUuDGkQ8sISHz3/ALuP618Z/tZWKx/ErTtQUbftOlqCPeOVh/JhXrZHPlruPdHkZ5RvhubseAqBjNOpiqc0/r/Svr0z4hFe' +
  'eHzFwTg1ALQd2NX6OKoZU+yRY6H86UW0Q/hB+tTYxR7d6aAj8pOu0U4KOfpTvamnvSAMDbTcEU/FNP0oAacUHGKXg+tNI5oAQ9KQ' +
  '9CKdSGgBvO0Uh606m0ANH3jQPuGhzimZoGkKSfTNAbjnApvXsaOc9KTGO3cZxXUfDY/8Xo8IAf8AQbsv/R6VyuT6V6N8BtOs9U/a' +
  'J8MW1/D5sSTyXKruK4kiheWNsgjo6KcdDjByMiuPGyUMPUm+kW/wOjCRcq0I92vzPpP9pn/kkunf9heP/wBEzV8qV9JftRX93HpP' +
  'hrTElxazzXE8ke0fM8aoqHOMjAlfjpzz0GPm2teCqbhlUG+rk/xt+g+I5qWOkl0S/K/6hRRRX1h4QUUUUAFFFFABRRRQAUUUUAFF' +
  'FFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUVb07S9T1i9FnpOnXd/clS3k2sLSvgdTtUE4qZSUVz' +
  'SdkNJydkVKKt6jpep6RfGz1bTruwuQAxhuoWicA9DtYA4qpTjJSXNF3QNNOzCiiimIKKKKACiiigAooooAKKKKACiiigAooooAKK' +
  'KKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAC' +
  'iiigAooooA+nv2YdTgl8D63oypIJ7a+W6diBtKyxhVAOc5zC2eO46848W+KWmz6T8ZPElrcvGzvfSXIMZJG2U+ao5A52uM++evWv' +
  'R/2XtTgi8ReItGZJDPc20N0jADaFiZlYE5znMy447HpxnmP2gdNnsPjde3UzRsmoW0FzEFJJVQgiw3HB3RMeM8EfQfnUF7HiHEU+' +
  'kop+ukf+CfWTftMppS6xdvz/AOAeV3w/4lFwPRQf/HhXO9q6O5G7S7of9Mz/ADFc4R6fgK+lPFENB6UUVICAU4dRSUDrQBHdE+Sp' +
  '7BqrS/MN/tVyUbrdxjJxkVTyCrJkc00wEikKqB3p8yEru/E1XyynGcZqwCGTDHNMCAHgiplyUHtUB+U4NTRthSooAJOHz7Vd062N' +
  'zqMMODhm5qnJ8wjPvXSeEbc3Gqs5UEIMc+9ZVZcsWzWhDnmkeueHQIrVE4AVQOK9A0u6CqF3mvP9MUxjYOmMV02nzkKpPHavnq8b' +
  'n1+GnyaI9EtLwfLh8/Wt+xum3Fg3TjBrg7C62su7kA9K6awucMAc+1eVUhY9+jPQ7jTrtHcFzXQ20+0gL+dcRYT5beCM55z3rorW' +
  '62kZ6etY2N3JNHY2mHUcKeM5rSiCRKQXBJ965i2uh5Yy4A9qstflIywfJxxuFNM5ZQ5ma95NDHAXYk7fQV5z4hv7YNI27g+grT1j' +
  'VJBEWLDgdBXjnivXHm1FbKJ/nkOTg9BTiuZkq0C3eahC8hVCTzT7TY3I9OKzrLTzPHuMhLY5q/HayQEAHI71qo2LueheHLhFZGVs' +
  'HAxXbawPM023m2jctebeGvMMihBmvVbmBj4UjZkOQAee1cVSN2xTaTRHp0+62XBHTgHvVm4O+D5eO+K5uyvlgkMLKQMda1hdxvHn' +
  'd1HArO9lYq13cp3hG8/oa+S/2ttr6/4fjH3hYTMfp5q4r6supS2Sfwr49/agvftXxOhsQQTa6XGCO4LyFv5Yr0cn1xKPMz1/7I15' +
  'ngo+7R3qTadgyMUzAr7TofA2E47HNFLtAo4AzmmkIYw70zHNSEpj71NygGc1QAASKNpo3qOn60ecuBkc5pBYQjBxSGnGdew/HFRN' +
  'NznHFJKwxSM004IxTTN32kUnm+9MLDqQ598UzzM96N4HegLDj6fjTcnPQUm8YJB5oEgx1J+oxQCQYzSbOaUSqOxpfNU9jU7FaAI8' +
  '0eXzTvMAGcUnmj0pAxpTjpXrv7NGjXOoftA2F7C8SpptrcXcwckFkMZhAXjk7plPOOAfofJRMPSvoT9kzTLm58f6/riyRC3tNPW0' +
  'dCTvLzSB1IGMYAgfPPccHnHmZ3U9lgK0vK336fqehlkFPFU153+7U3v2odTgl8ReHtGVJBPbW0107EDaVlZVUA5znMLZ47jrzjwO' +
  'vWv2jNTgv/jObWFJFfT7GG1lLgAMxLS5XnkbZVHOOQfqfJa9zhij7HK6EbdL/e2/1POzqp7TG1X52+7T9Aooor3jywooooA674X6' +
  'Zo2s/FzRNM19VawmnIeNjgSMEYoh9iwUfjX0F8V/Hmt/DO60u00XwppMugTxYZ5IiF8wE5jAUgL8uCMg5yfQ1h/s4eHNLh8Ial4x' +
  'ktludRE720RxlokVFYhfRmLc+wHvWj4D+I2j/F7SdR8F+NbK2jvJy7xRJ8qyx5yNhPIkT8yBnsa/Nc7xP1nMZVpUnUo0LKav3v7y' +
  'Xl38um59jltH2OEjTU+WpVu4u3a2jfn+p89eNte0/wATeNrvW9L0mPSre4WM/ZIwoWNhGqtjaADlgTnAzmufr638P+G4Pgh8LvFG' +
  'oXmox3LNK81vIBtLgLthQj+8WJzjjmvkjvX1mR5nSxsZ08PH91TtGMrt82nmr6adXc8LM8FPDuMqr9+d21bbX9TqPh14etPFXxR0' +
  'bQb9iLW4mJlCnBZVUuVz2yFx+NfSPjz4jaJ8H5tP0PS/BqSpPB5qiBltolUErjIRtzcZP1HPNfK2hXeraf4itL/QvO/tC3kE0Hko' +
  'XbK89O4wDkema93039pHTL6wSy8Z+DxPjiR7YrIjH18qTp/30a8niTLcRicVTq+z9rSitYKXK766/wBdjuyfGUqNGcOfkm3pJq+n' +
  'b+u5znxG+KHgzx38PGhtfD39m66lxG4Z4UYlOdwWVRn0yCB+Ndj+y9/yAPEX/XxD/wCgtU/xE+H3gTxH8Hp/HXhjTItMmS1F9E8E' +
  'fkrInUq8Y4zjPIGc45IqD9l7/kAeIv8Ar4h/9BavGxlfC1OH68cLGUVGSTjLVp3Wnoejh6deOa05V2neLs11VmT+I/2j/wCwPF+q' +
  'aH/whv2j7DdSW3nf2js8zYxXdt8o4zjpk14x4s1+6+KnxWhu7LTBY3OoNDaRW5m80BuEBLbRx36cV7P4j/aP/sDxfqmh/wDCG/aP' +
  'sN1Jbed/aOzzNjFd23yjjOOmTXluk+MrfxF+05pvi66tBYRXWoQboWl8wRfKsYJbAzyAc4GK9DI8E8JCWJjg/ZyVNtS9pzczsnbl' +
  'vpffy2OTMsSq8o0ZYjnXMrrltb59bHtt1p/gD4E+AYNQl0pL/UHYRLMyKZ7mXGThj9xBgnjgDHU9afhH4q+Dvirq58La/wCE4Lee' +
  'dGMEdyVuElwMkBtqlWwCRx2POcVnftO6Ze3HhfQ9Uhjd7W0nljnKjIUyBdpPoPkIz6keteSfBXTL3UvjZorWkblbaRriZwOERVOS' +
  'fTJIX6kV5uAyyhjcpqZniJt1vefNzP3Wr2Xbt9+h2YnG1cNjo4OlFKnorWWqe5L8Yvh9B4B8bJFpxc6VfRma2DnJjwcNHnvjIIPo' +
  'w7153X0L+1HeW7XfhrT1YG4jS4mYd1VjGF/Mo35V89V9nw3iquKy2lWru8mnr3s2k/mkfO5xQhQxlSnT2X6pM+m/gf4U8PaX8JZf' +
  'Hl9paajfuJ5gTEJXjSIsNkanox2k+pyBVJP2k/D1/c/Zta8DyfYicFhMk7Y/3GRR+Ga8/wDh18WvEXw50tbSXSv7Q0W5dpYo5S0R' +
  'DdGMcmCMZHIweR25r1/wv4y+GXxe1aXRb7wbGmotE0xNzbo24DGdsq/MDz7V8fmeXyo4qvisfQlVpt3Uoytyrta/T7tD6DBYtVKN' +
  'KhhaihO2qcfifr5niMPhqP4lfGjU7LwabG1tJpJLq3WdGhjWMEcbVU4PPTGK99+JvwesPE3hS2sfBujeHdHvku1lkn+zrb7owjgr' +
  'ujQk8spx049q+fvin4OsfBHxUk0jTHdrKRI7mFZG3NGrE/KT3wQce2K9v/aZ/wCSUad/2Fo//RM1dOZVatXFZe8JWahNe7dXtZLW' +
  'Wq5vTS3zMcHCnChi1Xp3lF62fm9tNDxKL4SeJJfipN4AW90salDAJ2lMknkldobAOzdnDD+GtaP9n/x9N4luNIjGmlbdVZ74zOIM' +
  'sMhQSm4nHXC8ZHrUv7O3/Jao/wDrym/pXTfHz4geKdL+IcOg6LrN5plrb2ySt9klMTSOxJyzDkjGBjp1r0cTj8zWZLLqEot8ibbX' +
  'Xq7L8F5nJRwuD+pvF1Yv4rWT6dv+Cef6N8H/ABjr/iTV9H01LGRtKuTa3Nw0+2MOCRxkbiOD/DW9ffs4/EK0s2nhk0e+ZRnybe5Y' +
  'OfYb0UfrWl8OfhrqvxB0LUPFniTxZe2GnXVw8kqwNta5dfvSuT8oA5GSD36d+/8AhJYfDHS/GF5a+BvGWs6rdtbMZ7S4DeRtDr+8' +
  '/wBUoLAkAHP8RrlzPP8AFYd1PY1FJ07XSpyaT680r6a36eRvg8roVVD2kGlO9m5pO3S0banjPwr+Hmp+JfiSIbiCzji0a6il1Gz1' +
  'BWy6CTDR7NpBPykENgV7J8U/gn/wlJ0r/hCbDw7ov2fzvtP7r7N5u7Zs/wBXGd2NrdemeOprg/GtvFb/ALaWmmJAvm6jYSMB3Y+X' +
  'k/pWz+1L9/wp9Lv/ANo1z18Ri8XmeDqUqvJ7SDaVrpe627q65vLaxrSo0MPgsRCcObklZ62b1Vumh4yvgjxFP4/uvBunWf8AaGp2' +
  '0zwOLY5TKHBbc2ML7nFd437OHxCFiZxNozSYz9nFy2/6Z2bf1ruP2YLOzHh3XtQCqbxrlIWbuIwuQPoST+XtUkfhrQ7P4xHxrc/H' +
  'HRvtaXhkltHkiU+Xu5tyTPwNvy9OOuK6MfxFiYYurhac1H2aWvJKXNK1+nwr+vTHC5TRlQhXnFvnf8yXKr+e7PnLV9I1PQdZn0rW' +
  'LKWzvIG2yQyDkf0IPUEcGu88MfA3x14p0CPWLaGysbaZd8P26VkaVezBVViAexOM9eldz8cZ/B3iTxl4Ru9M1nS9QeWf7JetZ3SS' +
  'kRb0K7tpOPvSdfWuo/aQv77Tvhhp9jYO9vbXN4IphF8oKqjEIcdsjOP9mt58QYuvHCUqMVCpWve6bty6Oy033X9MzjlVClKvOo+a' +
  'NO1rPe/meU6R+z9491WW9ikOmafLaTeSyXkrjzPlDB0KIwZSD1z1BHaqPwgh8U23xaa38LHSDqkcEyE6n5nkbRgN9z5s+le2/s46' +
  'lqN/8J7iK+mkljtb94bdpCTtTYjbR7Asfzry/wCBf/Jw9z/1yuv/AEIVhPNcVVhmFDE8svZR000ej/PtfTa5pHA0ISwtSjdc7769' +
  'DC+Llt4tvfi8LPxDDps2szRQxpFo4kMb54QKH+Ysa1rT9nH4h3NiJ5ZNHtHIz5E1yxce3yoy5/GtP4s64nhr9qaw16SAzx2S20zx' +
  'jqyjOQPfGce9dT4quvhL8Wr6x1CTx/c6RexRCGOGU+SinJPKuAN2TjIbnj0p/wBp42jhcL7GPLTlBNyUHOz7WT0QfU8PUr1/aO81' +
  'LROSjfzu+p43P8LPGFn490/wlqVnFY3moMy2000mYZMDJIdA38sjIyK+ide+D+n3/wAGI/Dul6L4dtvEQtbaJtR+zKmZEKGRvMVN' +
  '/wAwVucZOeeprxr4weA/FXhDT9KOq+JZte0lXeG1lnBDwMwBKEEngheMHHyngd/VfHv/ACZhB/2C9N/9DgrkzXGYjF/Ua1Guveml' +
  'eKdr827Td+14v7zfA4elQ+s06lN6Rvq1e1ttFb5r7j578deAtY+H2t2+l6zc2M808H2hWs3ZlC7iuDuVTnKntXLUUV+gUIVIU1Gr' +
  'Lml1drX+V3b7z5WrKEptwVl2vf8AEKKKK2MwooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigA' +
  'ooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA9R/Z81Oew+ONlawpGyahbT2spcElVCG' +
  'XK88HdEo5zwT9R1v7T+mQReIfD2sq8hnubea2dSRtCxMrKQMZzmZs89h05z4t4X1ODRPHGjazdJI8FlfQXUixAFiqSKxCgkDOBxk' +
  'ivqn9oXS/wC0PgpPd+f5f9nXcN1t258zJMO3OeP9dnPP3cd8j8/z9fVc8w2I6TXL89V+q+4+qyt+2y2tS6xd/wBf0Z8g3BxYzj1Q' +
  'iueyTXQ3A3WcoH9wmuc59a957nji0mPWlpP50ALQOtJnnmnD1oAWs6VDFNjt1FaNQXUW+PeOq00wKkg3gHpQhx9O9A5QUwjY+7se' +
  'tMBZEJA5pYjhsGlzuUj0qPkPigCzwykenNdx4AtRI00px94CuFBzXonw5IaKRP8AbxXNifgZ1YT+Ij0a1iCjPc1q22VJx0qCBAEG' +
  'BV6CPPOBXi1XofSUdWaNtcMrqM9a6ewu/lAzntXH+WQcjrWhZ3TIwJPQ1wTimevRq8p6HaXJO0/pW7ZzncDuOO4zXCWN2Tjk810V' +
  'ndDbliR2yK5JKx1qsmdnBc+4+hp815iP5fujtmuaW/wdxc+xpHvWmyqHtnHvWVg50Lql68sLls5xmvBZNUlbx3ePcZ3qAYgR2zzi' +
  'veJkllsnEeASMEsOK8f8a+BLm8ulvrad4bqLO2RDjINdOHjd6mFaT3RpQeL9O06BWvry3tlPAaWQLmrK+LLW8jD2N3BcKDyYZA+P' +
  'rivEde0zVYpNutW4uFUYEoXnH0qjplmtrdq9lLJbSZyJIzgj/Ee1dyw8XG5y/WpR0Pqvwj4jRrxUbaOgFerS+JZbq3ELNGE4BCjA' +
  '7V8reCtR1DzWN0MvGQDIB8rg8g8d69W0O71nWdQCRW8yWvG+dwQgGORk9T9K8nENQdjspy57NnaXl0gnj2MQTknFX4Lx2iXBGK53' +
  'VFaIBlbBAxzS2V9hMF+a4GzrTOkkkMoC/wAROOa+A/i14kj8SfGfxBqNtIWgFwbWJs8NHHhBj2JUmvtLxFc6x/wiGpjQYHuNTkt3' +
  'jtQqltsjAqG49Mk181af+yv45vbBLq91TS7F5PmEMjs74zznA4bvivSyzMMJg3KpiKii+lz5/O/a1kqVNXR4cZiwwe1N3jGa+kG/' +
  'ZE1sQw/Z/Etq8pGXWWJk79AME5qLUv2QfGEVlNJpGvaZeXCEbLeUNDv4+YbiCAQfzr1I8WZTJ8qro+b/ALOr/wAp83s/B5wBUbOv' +
  '94V3fiv4Q/EjwfC82q+FpHt0yWubQ/aIwAeclc4/EV521xIXKgKCP9nBFe9h8TSrx5qUlJeTucVSnOm7TViXzVzijcd3TioN1zn7' +
  '6/lSn7R3f8hXRchk2TTTv7c1AVlb7xNN8h+uW/OgCdt/qB9TTfnx99fzqMW0h54/E0fZnwelAmKWGeZFH1NG8AcyCmi1fGTtNL9m' +
  'fuooEBlQDO6k89PWlNsT6Un2U+tADfPXPekM/pmpPswA5NJ5FMZH559KDOx6VL9nweRmjyFXqB+VAiEzyY4phmlxirHlLR5Q9KLj' +
  '1K29+7H86+wP2P8ASbeH4d+INfWSY3N3qK2ciMRsCQxK6kDGckzvnnsvA5z8kiDPQV98/CyC38DfsvaJdXUsl1Ba6S+rSeVGFbbI' +
  'GuSigtgkByoJIzjPGcD5jius1hFRjvOSX6/nY9vIad8Q6ktopv8Ar8T5m+Kmpz6v8Z/Et1cpGrpfSWoEYIG2E+Up5J5KoCffPTpX' +
  'IUUV+h4agqFGFGO0Ul9ysfK1qjq1JVH1bf3hRRRW5mFFFFAHoXww+K2o/Dm7ngNoL/Srpg81qX2MrgY3oecHHBB64HTrXcD4o/Ba' +
  '18R/8JRZfD7URrQfzg52pGJOu4ASFQc852Z714LRXi4rIMJiasq7vGUlaXLJrmXnbc9GhmlejBU1ZpbXSdvS59Ba58cPAfjnwPca' +
  'J4w8N6xA8jlozY+XMISM7JFZmQ7hnkYx17GvAJREJ3ELu8YY7GddrEdiQCcH2yfrTKK6Mtymhl0ZQw11Fu9r3S9LmWMx1XFtSrWb' +
  'XW1vvNzwf4jfwj440/xHHaLdtZyF/IZ9gfKlSM4OOvpXuB+Ofws1WQXfiD4ePLeHkubO2uTn/fcqf0r5zorLMMjwuPmqtZPmStdN' +
  'rTtoXhMyr4WLhTtZ62aT1PafiP8AHZfFPhSTwx4b0iTTrCYKk0s5XeyAghFVeFHAzyeOOKp/Br4p+H/h5pmrW2tWepzveSxvGbON' +
  'GACgg53OvrXkVFZ/6vYJYOWBjG0G7vXVvTW/yL/tbEvELEuV5LRaaW9D6OufjF8ELy8lu7v4dS3FxK5kkml0izd3YnJLEvkknua8' +
  'f+I2v+F/EXjMaj4Q0b+yNPFukf2f7PHb/OCcttjJHcc9eK5Ginl+Q4fA1Pa0nK9raybX3CxWaVsTDkml8lY938JftEtbeH00Xxvo' +
  'r6vEqeUbqIqzyr0xIj8MffIz3HetZv2gvA2hafKngzwNJbTSclTDDaRk9i3llia+cqK5avCeW1Jubg0m7tJtJ/K5vDPcZCKjzXts' +
  '2k395r+J/E2reLvE1xrutTiW6mOMKMLGo6Io7KP/AK/U1kUUV9DTpwpQVOCslokeTOcpycpO7Z7F8PPjNo/hjwLD4S8Q+Fv7Sson' +
  'dxIrI+7cxbBjcY4z1zXXwfHz4aaFBLL4Y8CXFrcyLhhHa29qr+zMhJx+FfN1FeBieFsBiKkqk4v3ndpSdm/S56lHO8VSgoRa00Wi' +
  'ujd8YeK9R8Z+MbrxDqQRJpiAscf3YkAwqj6Dv3OTXs9z8cvAHi3wbb6R8QfCmp3boVkkW1KlDIoI3q3mIy5yePcjJr57orsxeSYX' +
  'EwpwknH2fwuLaa9GvRGFDMq9GU5J3597q9z07wh458GeEPjddeJdM0rU4PD5haK3tFAeZNyqOd0h/iDH7x61j/FTxhpnjn4hya9p' +
  'MF3DbNBHEEulVXyo54VmGPxriaK0pZVQp4lYtXc1Hlu3fTz7vzInjqkqLoacrd9uv+R7D8LPjPZ+DfC83hjxFpM99pjO7xvb7S6h' +
  '/vIVYgMp5PUdT17a3hn4xfDrwl4slfw94Lu9M0maFvOkjxNczSZG0fPJhEA3cBjkkccV4RRXHX4bwVedSck17T4kpNJvvba/667n' +
  'RSzjE04wimvd2uldeVzvfHXj61134zp430CC4hWB7eaFLtVVt8QXqFYjGV9a9I134y/CfxtptmnjTwbrNxLb5ZEhZcRlgN211lQk' +
  'HA6jsK+eqKutw/hKsaS1Tpq0WpNNLbdE081rwc3o1N3aaTV/Q73wX8Sp/h/441DUNAszLo13KwOnzuVJiDEx/Nzh1BxnnqetdpqX' +
  'xD+Bus6hJrOp/DrUpNTlPmSbGCRu56k7ZQDk9SV5rw6irxGR4avV9v70Z2s3GTi2l3s9SaWZ1qcPZ6OO9mk0vS+x1vjrxjY+K9Rs' +
  '/wCyPDlnoNhZRmOC2tsZOTksxAAz+H4mvWz8WLC9+HFno/xY8D6nexzwxyQ3UCAx3Yx8sgYsu1sHnaTznpnFfO9ejeFPjd458JaN' +
  'FpNrNZX1nCuyGK+hL+UvoGVlOPYk4rkzTJo1KFOFCnzcjuvecZLzUtXe+9/zN8FmDjVnKrO3MtfdTXzWn4H0V8LNQjX4cXOpP4fj' +
  '8M6JFK72Vq+dy26qCZZGbkktvOT2A69T82fDXxvpXg74py+JtUt7yW1eOZdlqqs+XORwzKP1pPF3xh8b+MtOfTtRvobaxf8A1lrZ' +
  'R+WsnsxJLEe2cVwdcmU8OypwxDxdv32jSbdlr9p6tu+r+Zvj82U5UfYf8u+rSV36LZHo3jj4i6frnxotfG2i2ErQW4hIttQRRvKd' +
  'QwViMH610UHjz4G3sy6jrHwxura+B3GOycNBn/d8xFx7ba8Xor1p5Hh5U4U4uUeRcqak07dnZ6nDHMqynKbSfM7u6T1+Z6f8WPi4' +
  '3xEjtNNstNax0y1kMwErhpJXxgE44UAE8DPU811Hh343eE5vhZb+C/HXh2/vYIbdLVjabWWZExsJy6FSNq9D1Ga8IorOfDuBlh4Y' +
  'ZRajB3Vm00+99yo5tiVVlWbu5KzulZrtY6TxteeDb7xKs3gbSbzTNM8hVMF2xZzJk7myXfjG3v26VzdFFevQpKlTVNNu3Vu7+b6n' +
  'BUn7STk0lftogooorUgKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACvtLw0IPiP8As42VpdSyOdQ0s2clxeoJnE6AxGYgn5iJE3gk' +
  'g8A8Hp8W19NfszeJftXhnVfCtxNmSymF1brJPkmOThlRD0VWXJI4zL2J5+M44w0p4GOJp/FTkn8np+dj6LhutGOJdGe001/XyufM' +
  'bviCQEZBRh+Yrn/uj/GvWfjZof8AYfxm8QQJHcLDdSfbo3nGPM81d7lTgAqHLqMdNuCSQa8nxx0rqw9dV6UK0dpJP7zjrUnSqSpv' +
  'o7CcdqTtS03PNbmYvbpSgcetIOtOUc4oYASBjNb+g+EdV1+I3UflWmnqwV726O2Meyjq59hXc+G/hpZ2/gAeKvFNtJI1ziSys9+w' +
  'sgzyw7g9qpXuq33iXVLXSIcwxhwkUMS7UjHfC9hiuCrjUtIas6aeHcldnm2uaWNH1qazjnFxArkRTgYEg9f/AK1Zcik16F47Fqkc' +
  'WnWsYMNrwjHBYnuxPqa4a4t5IG2yoVOAcH3rpw9b2kbtGdWnyOxVHHekcHGR1pTwelJnPbFdBkOifKgEZNdt8OroR69LAzY3KCB6' +
  'muGT5HJ7Vs6DfDTfElpeMcIHCv8A7p4rGrHmi0bYefJNM+iImwgrStPnwOmKxYJAYVIOQRwa07KUB+D81fP1dUfUUGa/kZWlt4d0' +
  'uCKnjIeEcjpToMCcDjOa4XI7os1bZCANuePSr/2iSGLcC+B/dpbKNdgIAJJq5fWWLNmYnGO1ck5anQnoYb+ITLdtDCkj7TgsFwo/' +
  'GtrT76SQrkiuK8ValFoehwXaQXJhRiHeIcqD3I9Kr6D460m7VWknA/2mO01cabceYlVLPU9VS4IRhzgjpmqt3D9ot2QrndWNbeLN' +
  'DMZ33aE9gpqf/hLNIKY3Pn2q1Fo6LJo5fxB4WN65VYQ/auOT4bXwnGPkBPYdK9VXxfYhiV04vnoS4yav2vivw/Ld+TPbSwSryOQw' +
  'b/69X7aSVifqXMR+B/BEWi6ekjZ3HBJNehRr+7CZPHT2rlj45sYVWG2tHaH+J245rSsPE2lXbAC5RW6HPFedWbk7s6I0HTVyfxAU' +
  '+xb5G2lRkGue04tduSv3B1atHX521K1ltrc4iIC+Z/eOe3t/OrNlZJa2EaIu0sQoA7ntXnV58kWxcxveH7Dzpw0kbFONrD+Hnr9P' +
  'etW/urGzQFJUkYvtWMglm9x6Vkf2vNaWK2dpa5lwBIjkhxj+IjsvNaml6O8V6by4l23n390bAhV9BmvzDMZzxFaU5vRbGE97iNPq' +
  'skhdImt2ceYOckc9Pb8aRw6nF7IdwJyGYthvUjPf1rdlkc27jZvLPtBGA3I4796pXCLO0kUkaOUJYEn5h7fQV5DdnohxVjF+2W0A' +
  '3tCiruwzxkghfoTzXn/jP4H/AA48dxz3H2CPTNRmVm/tG1TDl+oLJ91s9D9a9OubC0myjxq+RkMeM/4Vmrpt5azbrHeSVIVJFyCP' +
  'Y16eX5riMHPnw9Rxf4Mmth4VlaaPhf4i/Bbxj8OJDcatZJcac77ItQsz5kLHqAe6HHY15wYiSSFJHqBX6ZzSi/sJLHVLGGeCcCOW' +
  'KaMPG6+hH9a+TPjT8Ab7w9fL4g8B2dxfaLO5EtnDmSW0c9F29WQ9j26Gv2LhjjanmD9hirRqd+jPl8wyl0Vzw1R89leOOaTafTNd' +
  'NqXgrxfpUdu2qeGNVtVmOIjLbONx9OnXmsS5s7i0fFxbywncyYdCvKnBHPoa+/hXhP4ZJniulKKu0U8fhRinnnmmgE5rW5A089qM' +
  'U4jmm8e9MBhXmkIx2px602gGGBSY9s0tJmgkDjHAzUfJNSZpKBobt4FGwU6io1KsafhrR/8AhIfGWkaB9o+zf2jew2fn7N/l+ZIE' +
  '3bcjOM5xkZ9a+1fjnqVt4a+A1xpthHJZrdtDptslmBGkSfeKYBGEMcbpgeoGME14H+y7oH9qfGp9YkiuvK0iykmSWNf3YlkxEqOc' +
  'HqjykDIJKZ6Aiu0/aZ8S/avE2leFbebMdlCbq4WOfIMknCq6DoyquQTziXsDz85Wg8dneHwy2p+8/wA/0X3ntUZfVstq1nvL3V+X' +
  '+f3Hg9FFFfpR8gFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAB' +
  'RRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQ' +
  'AUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABXonwR8Tf8Iz8Y9O3w+ZDqf8AxLJMLll81l2EcgD5' +
  '1TJ5+XdgE4rzuiubG4WGLoTw89pJo2w9eVCrGrHdO59HftPeFZJ9L0zxja224WwayvZF3sQjHdESPuhQxkBbg5kUc8Y+UM8V96us' +
  'Pxa/Z5Zf9GebV9Nx/wAtIoo7tfzYKkye+Qv8QPPwbdW1xZX01nd28tvcQuY5YZVKvG4OCrKeQQQQQa/P+GMRL2MsJV+Om2vl/wAB' +
  '3R9PndKPtY4iHwzV/wCvlYh5zRQc0fjX054go616B8IfBUXjX4hR2t9kWFmn2u5AHLop+6PqcCuABFfTP7Nel+X4G1/WzDCrTTpb' +
  'JOV+cAAFgD6D+tcWPreyoykb4eHPNJnSeNLWO9R9sZSFQESMDhFAwAPSvLfDXh8P4i1W+tiS8KFEyfuluuD9K921HTjKWhwWVicZ' +
  '+9x3NefabpY03VtXheJlLTBiD3GBg1+fUM1+Nt6n031ZOyseEeL7OW11BorhMHcD9axtdDPHHIQPlAXPtjivWviR4dW4s2vIIiHT' +
  'g89BXnOpWEraLFMFBDJ07ivr8txsK1OMkzx8XQcW0cYVB6VGeOgqVspIQexppUHBB+or3r3PKIhkg5qUPlAh5PrTGG0dKZ8wIOaY' +
  'HtngbXTq3hyOGZ83NsBG4PUgdDXYwzbSOce9fPvhzXJ9C1uO8i5Q/JKmeHX0r2+x1C3vrKK6tpRJFIu5SPSvExtFwlzLZn0WAxCq' +
  'Qs90dpY3S+Rgtj09qtBx5m4cfjXNWV2ASGJrTjucjljXkzjY9WnI7HS70qFLfpW5cajE1sEdDtyOa4nT7rZjDZroFlW7tGjzhuor' +
  'hktTpRtrptjqFjLA6BldfusOteM+J/hrpVlqjTW5nssn/li2EP1HavULK+ntZ0ikJx2q7q0EGoWRYhWz6jnNa0qkoPQtRT3PDbbw' +
  'TqbGRbPxKqbFyFnj+90wAR1PNWZvBPj3T3/d3ME5PYEjP0NdTd6dcWswMIJAPAHermn61fWu0ZYIjE7Mkjn6+/NdDrN7nbRpwa1O' +
  'Ni0nxzFLi4sw6jqok3Z/A1qW8HiOSRFk0yVSOQ7EDH416FY+KgsgwIWYtg+cmcDGP8n3rSfxCy7ttrZhTtzhc5x0/wA+1YSqo9Wn' +
  'h4W3PPo9D8ZXWWgghdQduZCS344Fdb4R8MXb6yP7UnilMY3GKMYUH39a0ZfEl5eoY1Cod3/LIY7Y7e1dL4e0+SwsJLmYZmm4A9B7' +
  '1w4ioraEV4QhGyZPIiM5VB8gOPrTprmabUbfTLFd10xVdxUlUz3b8Oaranfw6TprXM+AxYKif33PAArV8I6fLARNcwSPcSNl5Sco' +
  'pzgg49MjGK+azbFezptHlWNLTNO+zwsm92nkO6SUjewHIwc9RwD7V1dvcnzTE7RN5ZCAsNoIIzwehFUo3Nku3z1OGIkCEHzDz1ph' +
  '1CSZI/LXYqfLhuAMj7w/xr86rVpVJslx1Lsl5IsThQrqV3rtGMjPQnsahhuSwco7yKOAXXcSPc9vpVLZKLktPvZpMrhcLkdcnHX6' +
  'VbhSeNo324UNnB6t26d65ZOw7D5I7cxFbaLax4Xcoxn6+tZ97efZrQ+dOMKOQSAfoPQVZkH3gZMKMuQeAa5CSwm8Sa15UMwWGFum' +
  'Tj8f8KvD0vaavZBeyNaO+vNXcwWcUcESj5pc5zgD8M+9aqWMVlbxuG3l1G5zwSe/XtSs0fh7TzHKgZlbar5B3E+o71VWzlvX33DN' +
  'IZvuRBjj9OPwNbKm5u0NEuoua+jJZNQ0tEfzCWGQGDt0Irj/ABf4G+G3xAsxa65pMDyIp8q4ik8uSPdySrDv65znFdp9njijRjLG' +
  'iuGzHtHDfTH61SWyspoT9rWMrx92Pk56kEdO1dmGr4nCz9pSqyTXmZ1KUKkeWa0Phf4w/BrU/hjrMcsEz6hoV2SbW92cr/sPjgN/' +
  'OvLSvHHFfpbrHhmy8SeGbnw3qS77G+jKlJl5XggMD2I7V8gfEH9mvxr4PsJNW0g/8JDpkYzLJaRkSxf70fUj3Ga/ZuF+L6eOpKli' +
  '5WqLTtfzPlcyyuVKXPT1ieIbSaaV4q1LBPAwWeGSJiMhZFKkj1we1QNhevevuVO+qPGcbbkJ603g08ketMyM1oncloTvTakx3600' +
  'jA64PpTBIYDz1FLS4B/iAowB1x+dTcaQnejv1HFO+ToGH51peHdAv/FPi3T/AA7pCCS8vplhjyGKrk8u20EhVGWY4OACe1TOShFy' +
  'lokVFOTUVufXX7Mfg+Xw/wDCiXXb208m81ycTqW3hjbINsW5WwBkmVwR1WRTk8AfPfjzxN/wmPxG1bxGsPlR3U37pCu0iNVCJuGT' +
  '821Vzg4znHFfU3xY1Gw8Dfs/XemadHHBFJbJo1lBIHkGxl2Fc5zkRK5BY9VGc5wfjevK4NpPE1cRmc1rJ8q9Fq/0XyPR4hmqMKWC' +
  'j9lXfr/V/vCiiivvT5cKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKA' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD6A/Zm8VRwahqvg+7udv2nF7ZxtsALq' +
  'NsoB+8WKiMheRiNjxzngf2lfB8nh34ttr0EUSWGuJ9ojESKgWZAqyrgHJJJWQsQMmU9SCa47Qdbv/Dfiax13TJNl1ZzLMmSwDY6q' +
  '20glWGVIyMgkd6+vvif4Vtfip8EpYdJb7RNJCmp6TJgpvkCFkGGKgb0Zk+fhd+SMrX5znkP7KzeGN/5d1dJeTVtfyfnqfW5c/r+A' +
  'lhvtU9V/X3r7j4KzkUZ7Ud6OvbFfSHiDgeelfYXwNW2g+AWnbYyXnmmZscZO4gE/gMV8eL96vsr4Twyab8K9BguWECrG7spPDZY/' +
  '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' +
  'GdJ5sW6JEB/dqFEZx8p+97U2N7a6vTaYCBQJYXLZwB2Y9fypZt6Yj2RecnzIrR4ZtxwCMH6/pUTR2yxxLJOcglG3oC2P93sOnf1r' +
  'riijRicRPM0g/eyYdOemeowf51bl2PabdkyFWwm6PAB4zx3rJ4mvJIXlBMagRyISSMeo757Y9K07WUzKsjXEchmUhZI85b3I7H3r' +
  'nqUmtQJIZFkmaCaNjtONyLk49/brVYGSE7DKyRoDsGCcc9M+nvViTBljljYRNGvllXO0yH0OPaq0jp5huGiAG4ArvJK/Xvk1vhFq' +
  'RYlvLG3v9KNk2N0OXGD3HPA6/jiuXe3s9a8Nap4V12P7RaTwPbyQFQAQejKezA4IPtXXGWRLVnknSUIpY7eBz93kda4nxd4s0Xwj' +
  '4fuPEOuzLBAgCKiAGSZ8HbGg/iY8+w5JIAJHqZNha+JxS9kndNWtvfokKo4KEnU+Hrc5DxX4g0P4LfB61sNJS2M9vCtrptnNhTcO' +
  'MbpHCAZxkyOcKCTjILivj3UL+71TVrrU7+Xzbq6meeaTaF3uzFmOAABkk8Dit7x7421Lx/4xl13UYo4AEEFvbx8iGIElV3YyxyzE' +
  'sepJwAMAcxX9McN5H/ZlByq61Z6yf6fLr3fyPznOMy+uVbQ0hHRL9f66BRRRX0h44UUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUU' +
  'UAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFF' +
  'FFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAB' +
  'RRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAV618H/jBP4Ju00HXpJJ/Dsz8HBZrFieXQdShJyyD3ZechvJaK48fgKGPoPD4hXi' +
  '/wAPNeZ0YXFVMLUVWk7Nf1Zn2T8Q/h9aeNtITXvDs8H9otEsiSxMDHfR4yvzDjOMbX6EYB4wV8Mi8MawJnJjZHUlTFKpDKQcEEdj' +
  'ntUnwf8AjBP4Ju00HXpJJ/Dsz8HBZrFieXQdShJyyD3ZechvpDXdAsvEFlHq+lyRTSvGsiSRODHcoRlTuHB4xhuh4zxjH5Jj8Nic' +
  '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' +
  'q/DPw28a+MdJk1Pw5ov221jmMDyfaYo8OFViMO4PRl56c1s/8KK+Kn/Qrf8Ak9bf/HK4Kua4KlNwqV4KS3Tkk/zOqGBxM4qUKcmn' +
  '2TPO6K9E/wCFFfFT/oVv/J62/wDjlH/Civip/wBCt/5PW3/xys/7ay7/AKCIf+BR/wAyv7Oxf/PqX/gL/wAjzuivRP8AhRXxU/6F' +
  'b/yetv8A45R/wor4qf8AQrf+T1t/8co/trLv+giH/gUf8w/s7F/8+pf+Av8AyPO6K9E/4UV8VP8AoVv/ACetv/jlH/Civip/0K3/' +
  'AJPW3/xyj+2su/6CIf8AgUf8w/s7F/8APqX/AIC/8jzuiiivTOMKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKA' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACvVvhP8AGW78B7tH1qO5' +
  'v9Abc6RRYaW1c85j3EAqx6qSBk7hg7g3lNFcePwFDHUXQxEbxf8AV12Z0YXFVMNUVWk7NH3bPZ6B470Gx1rTruO5gdfMt7mJjtdS' +
  'fmVhwRyCMHBUg+4NrSbaOysRFPDJBMjK6ebICUXJx0JHygcEHvzXyB8PPij4h+Hd3KuniO8024dXnsLgnaSCMuhH3HKjbu5HTIba' +
  'MfV/hzxX4T+JHh6WfRrzzwiqk8TL5c9szLnBB/EZGVJUgE4NfinE3DGKy9NJt0uku3lLt+T6dj73L8yo49dqnVd/T+tDbGpW17ZL' +
  'EkKG4R9xMeFZyTnnPB69PSoZhPeTqwlDrJw4AHVeSDzzgVyGu3914Mula9tFm0p4SZtQaIuuQQAJDnEZyQF9eMZORXKy/FHw+88E' +
  'T3aEMFYmNBGUXGCoA4B789Tmvio5FXa5oK6O2VeMXyz0Z7VbWyLZ+fazLIpYNEQo2kkEk7epPYUscce9Iy7MI/llEmA3mk5HHQE8' +
  'fSvKI/ifo2oaqkcboJpPkEhbrg9cc4yMV0cfimC8LxxzGeWSPhUGWULzuGfQfjWFbLMRSfvRZpCtCWzO+MouP9HQqJSpaZ0X7m1v' +
  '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' +
  '72XndJJtBfk528KMLxkbj9xkHB+KzFqduWH8z2+S6/l5o83MM3w+C0k+afZfr2/PyPWviN+0HpulxTaR4GaPUb1kdG1P/ljbOG2/' +
  'ICMSnAYg/c5U5cZFfNV/qF/qmoSX+p3tze3UmN89zI0kj4AAyzEk4AA+gqtRX7TlGSYXK6fJQjq9293/AF2WnzPg8fmVfGy5qr06' +
  'Logooor1zgCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoooo' +
  'AKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKK' +
  'KACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACi' +
  'iigAooooAKKKKACiiigCzYahf6XqEd/pl7c2V1HnZPbSNHImQQcMpBGQSPoa988BftHvFFFpvj6CSclyP7WtkUEAsMeZEoAwoLZZ' +
  'OcADYTkn56ory8zyfCZlDkxMLvo9mvR/pt5Hbg8wr4OXNRlby6P5f0z7R1fw78LvjJo7O7adq0qwptvbKULd2oZX2BiPmXBZyI5B' +
  't3A5UkV4J4x/ZV8U6fPcXXg3UrbWbQfNFa3DiC65cjZk/u22qQSxZM4bCjgHzKw1C/0vUI7/AEy9ubK6jzsntpGjkTIIOGUgjIJH' +
  '0NezeFf2k/ElhPBb+K7C21a1HyyXMCiG45fO7A+RsLkBQq54yw5J+Nq8N5nlvvZdU9pD+WW/+X3Neh9DTzjB4zTFw5Zd1/X+ZwHg' +
  'XWZ/DutnQ/E9vcabeQMu63vYTFIuVDKSrAEcEHnsQa9j1LVvtlsHeWKOLO9PJPHTgH29K77TvH3wq+Itrb2NxeaTeSb4nTT9YhVX' +
  'WZwVVUWUYdxll+Qt1xnkZr33wZ0Mxqmi6jeacisu2GQ/aI0QDBVdxD8nnLOcZOBjGPlMwxEZ1P8AaabpT7Naflf8/U9ehhXy81Ca' +
  'mvIq+BtWuPFXh2XwPJqMNrdRyb7SeaMFd/ZGHYN6jnpWJY+JYhcz2d2iSSwyNDtUldjqcHGeevrUdt8NvGfhvxVb6za3Fs8UIeZ5' +
  'bcNcMhUZGYyFZie2zJyOnTPTfErwXP4g8N2fxD8P2TR6sif8TO3aA2/ngA/PsPRwOueSMV5FWhhuazkrS2fZ+Z0QdT7aaHW2sRC2' +
  'tp1lljmDSK7KxLRkjhifXJqC7vHFxFDLcOJA+WdsKVY/d+oxzn3rg9E1T7dYeVI0kc+7khugxjkd62rmSd0t1SQlxEAMeo61wPCq' +
  'lLlZshbqTM5lljEygcxhyOBx/gfxpbXU5BcRWk90/wBnkPyhSdqN1+WsW6uWW6WRpZFDfIzRjhcDp1/Oq0cpVJGkIKNgBN+SOe1d' +
  '0aKcdTOTsz3DRb4i9lillWYRsHRhIADkgYz69eK62y1OaQSTgozgFAeSckkg/lxXgWj6uIZVQXREan5I3Xkds56ZH0r0LTvEawm3' +
  'MbHhWQ7mBJGeCR245r5TM8tk5OUTenM9Hljtb1bdrqCG6ZhyzAADHH1zVC68KaYfMuClwkfGTG+R6YIPTtVTTtXiecxzEhmIQ+Y3' +
  'LZGd3PI4Fad3exNCHaRi25YlGMbj05HQCvDftqT5To5k0Y7aFbxWSx/b0LtEzhJM4U9y2O5GKBp80cduxhlubfbtdEkBjkHbPTr6' +
  'HkkCi+gkfUdizywrk7o1GMFQP4hnsevasB71o9Q+yPdTGK3cKuDvQDruLDvnuRXr4elKUOaRnc6KKFYtQMwilh8keU8b/MFLjk+/' +
  'YYqzat5F4IYjlkDkzqAdq4zkL60un3U1xpkn2qJ1cANIwIIXkAY98EHFaq6fHuklWRreNuApbGCR+o71M8RGPu2BRvqQIDNcXEjr' +
  'Jc26RKcsQAWOOR0I705LgOIwIvm8opmRcknbxwf5A0ot7W1Qj51Mu1trZ+dvX36VK7FIoSskYiDCSNZD8pXGeO/fpXFKcW/d1L5S' +
  'peMkukSXISSOZlGJG4Qp02/pWYVlnsywjIkWIS/JGjglu5zyOOK0Gu8fPEzI4yACAy4J6YNQNO7fMQm/G3eFAOMYxx2rsoYbET2j' +
  'b1/q5aiRRW72lqsYMdzExLBXwEVxgkjHT0/KnuIRbiCKPaAM+aAA5bOcnjoOmPxrzzxD8afhz4bhKnXYtSmCK62+lAXBYFscOD5Y' +
  'I5JBYHA6cjPhnir9ojxnrkE9no0NtoNrJwGgJkuApTay+acAZJJDKqsMDB4JP2uUcDY/G+9KLS7y91fJbv5aHl4vOcJhdJS5n2Wv' +
  '/AR9K+IPGnhLwjCTr+vWVgyosgt2fdMyltoZYly7DOeQD0Poa+e/H37RGq61AdN8Fw3OjWpyJLyUqbiVSmNoAyIsEt8ysW4UgryD' +
  '4pcXE93dy3V1PJPPM5kkllYszsTksxPJJJySajr9UyjgnBYFqdX95Jd1aK+X+d/Q+Ux3EWIxC5KXuR8t/v8A8iS4uJ7u7lurqeSe' +
  'eZzJJLKxZnYnJZieSSTkk1HRRX2SSSsj55u4UUUUwCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA' +
  'KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACii' +
  'igAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigArq/DnxK8c+EtPaw0HxFc21qekEipNGnJP' +
  'yLIrBMliTtxk9c1ylFY18PSxEOStBSj2aTX4mlKrOlLmpyafk7H0L4d/aenEqxeLPDcboXYtc6W5Uou3gCKQncd3U7xwenHPpGh/' +
  'G/4ba+sELa2NOnnDA2+pRGHYBn78nMYyBkfPzkDqcV8ZUV8tjOCMtxF3BOD8np9zv+Fj28PxJjKWkmpLzX+Vj7nh8KeBdct01bSr' +
  'SwkilQpHdaZKBGcEgkeWdjEHIyQemD0xUF18PbKSFI7S/mhAJLNKgcnPoRtx+tfEdvcT2l3FdWs8kE8LiSOWJirIwOQykcggjIIr' +
  'r9K+LXxI0fzfsni/UZPNxu+2MLvGM42+aG29TnGM8Z6CvncV4f196FdP/EmvxV/yPVpcUUZfxaTXo7/5H0Xe/C3U23RWl/ZPHv3K' +
  '0oZGPHOQAe/vWFd/DbxXDctFDp0Vwq9JYp0CtkdgxB46civPLD9pD4hWenx29xDot/Iuc3NzbMsj5JPIjdV4zjhRwO55rorD9qK/' +
  'j0+NNT8HW1zdDO+W2vWhjbk4wjI5HGB94888dB5dThDN6XwwUvRr79bf10OuOd5dU+KTj8n+lzSuvBfjHT4lmk0O5Ybto8hlmbOM' +
  '9EJIHHXp+daVnb+K4D50ujalJLJGRkWrqUxxj7vpVHTP2odJlu2XWfCV7aQbCVktLlbhi2RgFWWMAYzznsOOcjV/4aZ8B/8AQJ8R' +
  'f9+If/jtcdbh3Nfhnh38rP8AJs3hmWAavGr9/wDwx1VjPrkmlET2mopJKQuyW2ZiFGOuRx6D6VrO+qxSCPZeSsjDy5jGSMf7vbgn' +
  '8RXn/wDw0z4D/wCgT4i/78Q//HaP+GmfAf8A0CfEX/fiH/47XmT4PzCTu8OzVZngv+fqPSIhqzS/b4LUxytF5Y3t83BC8hsZyM9e' +
  'v5VLZ6S41ZppYzbxqh2tER857bl+vpXjN/8AtRWEeoSJpng65ubUY2S3N6sMjcDOUVHA5yPvHjnjoMnU/wBqHVpbRV0bwlZWk+8F' +
  'pLu5a4Urg5AVVjIOcc57HjnI66PA2aSSXsbJ95R/zv8AgZSzvL43/eX+T/yPpBIpTFsnl37n3SbRt346fQ/nU6yTfZVt3mdkHqT2' +
  'PB69a+RtT/aL+It/aLDatpWluHDGa0tSzMMEbT5rOuOc8DPA5655TU/ip8RdWu1ubrxjqsbqgQC0mNquMk8rFtUnnqRnpzwK7sP4' +
  'ZYib5qrivm2/yt+JzVOJ8JD4It/h+v6H29q3ia00i0jutb1y1063L+Wkt1cLAhYgkKCSATgHj2Neb638fPhvo5dYdTudWmSYxPFp' +
  '8BbGM5YO+1GXIxlWOcgjI5r46or6jBeHWCo/xZt+iUV+v5nmVuKq0tKUFH11/wAj3jxL+0zrN15tv4V0O20+M+YgurxvOlIPCOqD' +
  'Cow5JB3jOByBz5T4m8eeL/GPlr4j125vY48FIMLHECN2G8tAF3fMw3Yzg4ziudor67A5HgMDZ0KSTXXd/e7s8PE5lisTdVZtrtsv' +
  'uWgUUUV6pwhRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUU' +
  'AFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA' +
  'UUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUU' +
  'AFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA' +
  'UUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUU' +
  'AFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA' +
  'UUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUU' +
  'AFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA' +
  'UUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUU' +
  'AFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA' +
  'UUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUU' +
  'AFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA' +
  'UUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUU' +
  'AFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQB/9k=';
  fs.mkdirSync(path.join(ROOT, 'blog'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'blog', 'og-share.jpg'), Buffer.from(b64, 'base64'));
}
writeShareCard();

main();

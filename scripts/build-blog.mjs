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
    : `${SITE_URL}/blog/og-share.jpg?v=7`;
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
        : '/blog/og-share.jpg?v=7';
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
              : SITE_URL + '/blog/og-share.jpg?v=7';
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
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMU' +
  'FRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQU' +
  'FBQUFBQUFBT/wAARCAJ2BLADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUF' +
  'BAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVW' +
  'V1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi' +
  '4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAEC' +
  'AxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVm' +
  'Z2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq' +
  '8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8/wCiiivqzxwooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACii' +
  'igAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAo' +
  'oooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA' +
  'KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACii' +
  'igAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAo' +
  'oooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA' +
  'KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACii' +
  'igAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAo' +
  'oooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA' +
  'KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACii' +
  'igAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAo' +
  'oooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA' +
  'KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACii' +
  'igAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAo' +
  'oooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA' +
  'KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACirek6Pf69qEVhpllc6jfS58u2tImllfALHCqCTgAn6A13+hfs3fEvxFaPc2vhG9ijVzGVvmjtHyADwkzIx' +
  'HI5Ax1Gcg1x4jGYbC/7xVjD/ABNL8zopYetX/hQcvRN/kea0V9B2f7EHj+5tIJpL7QbSSRFdrea6lLxEjJVisTLkdDtJHHBI5rrr' +
  'P9gmd7SBrrxtHDdFFMscOmGREfHzBWMqlgDnBKjPoOleBV4qyWj8WIXyTf5JnqQyTMam1J/Oy/No+TqK+zdA/YQ0G28/+2/FGo6h' +
  'u2+T/Z8Edrs67t2/zd2eMY24weueNf8A4Ya8B/8AQW8Rf+BMH/xivNnxtk0ZWU2/NRf62f4HZHhvMJK7il81+h8N0V9yf8MNeA/+' +
  'gt4i/wDAmD/4xR/ww14D/wCgt4i/8CYP/jFR/rxk/wDNL/wEr/VrMOy+8+G6K+vLz9gmB7udrXxtJDal2MUc2mCR0TPyhmEqhiBj' +
  'JCjPoOlYev8A7CGvW3kf2J4o07UN27zv7QgktdnTbt2ebuzznO3GB1zx30+LskqNRWIs33jJfi1b8TlnkGZQTbpfc0/1ufL9Fe5a' +
  '/wDsafEjR/I+yW2na75m7d/Z96q+VjGN3nCPrk4256HOOM8B4i+DHjrwrLeLqXhPVYo7NPNnuYrZprdEC7i3nJuTAHUhuMHOCDXt' +
  'YfN8uxVlRrxb7cyv92551XAYuh/EpSXydvv2OMooor1zgCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAo' +
  'oooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA' +
  'KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKK1/C3hH' +
  'WfG2rR6ZoWmXOqXz4PlW6Ftilgu5z0RQWUFmIUZ5Ir6P+H37DmpXksVz4y1ePT7Uormx0pvMuMlTlWkZdiFW2/dEgb5gCOCfFzHO' +
  'cBlcb4qqk+27fyWv6Ho4TLsVjXahBtd+n3nyzXongj9n3x74+8mXTvD1zBYy+UwvtQH2aHy5PuyKXwZFxyTGGOMccjP07J4x+AX7' +
  'NUKwx3mmXGv2fnjNqo1DUzPGgjkRnUHyHb7u1jEmS+ABux4l8Qv+Ci2v6l59r4M8O2ujQHzo1v8AU3NzcFTxFKsY2pG4GWKt5q5I' +
  'HIB3fIT4kzHH6ZXhbR/nqaL7uvyb80e8sowmF1xte7/ljq/v/wCAj0jwZ+wlAsSy+LPEkkkjIwa00ZAoR93ykTSA7htHI8teT1wO' +
  'ej1XQ/2dfgNMI9el0dtUiRLOeDUJH1K5yyBw8lqN/llgobeI1A3ADAYA/CPj749/EH4nQvB4k8V6hfWckaxSWUbC3tpAr71LwxBY' +
  '2IbB3FSeF5+UY8+rhll2a453x+Nkk/sw91ffp+KfqdCxuBw2mFwyv3lq/u/yZ+iPir/goD8OfCVpNp3hTRtR137GkUVmIYVsbF0w' +
  'uVVm/eIEXIA8nquBwQ1eVeI/+CkHi26vkfQfCei6bZiMB4tRkmvJC+Tlg6NEAMbRt2k5BOecD5Doq6PDOWUdZU+Z95Nv/JfgRUzr' +
  'G1Np8q7JL/h/xPdr/wDbe+Md3fXE8XiiKyilkZ0toNMtTHCCchFLxsxA6DcxOBySea4i/wD2gPibqN9cXcvxA8SpLPI0rrBqk0MY' +
  'LHJCojBUHPCqAAOAAK8/BzS17NPLsHS/h0Yr0iv8jzp4zE1PjqSfzZv+IfHPiTxrLZ/8JD4i1XXvszN5H9p3slz5W7G7bvY7c7Vz' +
  'jrgelVlHHtWXHnzU+orTQ4rq5IwXLBWRhzOTvJ3Y/BPYYqBuOpwKm+vSonwT1zQij1D4d/FfxvApsYfGPiCKytrYRQWyapOscSKp' +
  'CqqhsKAAAAOmK6uP9ov4l+ENRuEsPGOous9vCzLfst4AQrcr5wfbnJztxnjOcDHlnw+XOpXK/wDTFv8A0E1c8RAtqAJzu+zRc57b' +
  'TXnTwmGqXU6cXfukdcK9aGsZtfNnq+hft0/FPw/PeLeXel+IFkKhP7TsFTycZzt8gxZzkZ3bvujGOc+ieGP+CjVzHFYw+IvBcU8v' +
  'mYu73S70xqEL/ejgdWyQuODLhiOqg8fG9yv+kOM/xVERzyPxrz62RZZW+Kil6aflY64ZpjKW1R/PX8z9Ex+1t8CfiJZRz+KIVglt' +
  'pHSC28QaIbqRQQpLoY1lVQ2APvA5TkYwTpt+yx8IfiDYwXvhq6khs4mZHuNB1UXMcrEKcM0nmgEDnC4+9znjH5ryAdO5FejW97ca' +
  'd4b0q9tJ5bS6gRJop4HKPG6yZDKw5DAgEEcivP8A7EqYNJ5dip0/K94/dp3e9zq/tOGIf+10Iz87Wf36/ofQ/jP9iDxXo0TTeHtU' +
  'svEcaopMDj7JcM5bBCqxZMAYbJkHcYyBnw3xX4F8Q+BrsW2v6Ne6TIzyRxtdQlUlKEBvLf7rgZHKkjkHOCK1PBv7YnxT8HPaxf8A' +
  'CQ/25Y2xfFrrMK3Hm7tx+ebiZsFsj95xgD7oxX0L4A/b18L+K4W0nx/oJ0WKeAQz3cIN5ZzZjbzfMi270RiAAoEv38MQASfSp5tn' +
  '+Xr/AGmlGvFdY6S+61vkov1OWWByrFv9zN0pdnqvv/zZ8k0V9wah8Cfg/wDHe3l1TwbqtpZXfkLI/wDwj80flxmRB5JntSP3eNh+' +
  'QCJid+75uR4X8Qf2RvHXgmKW6sbePxPYK7ANpQZrhU3BULQkbstuziPftw2TgZP0GA4qy3GyVKcvZVP5Z6a+u3prfyPKxWSYzDrn' +
  'iuePeOv/AATxOiiivsDwAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiig' +
  'AooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooo' +
  'oAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKK' +
  'KKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoor6P8AhJ+xrrviaWHUPGRk8P6O6FhaROv26TKqUOCGWMfMchvnBQqUGdw8' +
  'vMMzwmV0va4uaiund+i6/wBXO3C4OvjZ+zoRu/wXqzwfwt4R1nxtq0emaFplzql8+D5VuhbYpYLuc9EUFlBZiFGeSK+oPhd+xF/x' +
  '76h47v8A+7J/Y+nP/uNtlm/77RljHoVkrf8AHv7Rvwy/Zd0v/hFfCemR6xqKPJJJpumXQMcMvmBXFzcMXYScMAuHYeWqsEUqa+NP' +
  'i5+0p49+McLRa3q32TSHIH9jaYDBaHGw/MuS0nzRhx5jNtOdu0HFfAVc1zjO9MGvq9F/afxteS6f1aR9RHB5flv+8P2tRdF8K9X1' +
  '/rQ+w/GP7WXwp+A2k/2B4HsbbxDdRbT9l0R1S03bYxulusMJGKfxKJGJjKuVPNfI/wASf2sviT8UoLuyv9c/szSLnh9L0iP7PCV8' +
  'soyFuZHRgWLI7spLdMAAeQg5AoAArXBZHg8JL2klz1HvKWrv+n5+Zjic0xGIXInyx7R0X9fh5CDODmjBAAFAGKRiM8tivornkDD1' +
  '5opfl7Nk00c0XAWkpcU3PWi4ABzil203GO9LjnrTAWL76/WtZBwKyojiRPqK2dmO/wClZS3LiNYcVA42+lWdvvUMqkHPWpK2Oo+G' +
  '6+ZrjoejQv8A+gmrviRVXUo8nraRdPoap/DVseIVX1hk/wDQTV/xMmdUgH/TnD/I1g/iNYvS5xtyMTye5/KomGV61NOcyuevNRMo' +
  'YHtWqIb1IJO/pivRyP8AiiNN9TbH8vMrzp0969HHzeA9Ncf8+7Ae/wC9qKj2Kh1PPW++aUdaOGdj70oGKsh7l7Rta1Hw5qUOo6Tf' +
  '3Wl6hDnyruymaGWPKlTtdSCMgkHB6Eivpb4Yft6+LdAvRB40tovFGmySZe5gjS2u4QSgO0IBG4VQ5CFVJZuZABivl3PHv0pK4sXl' +
  '+Fx8eXE01Lz6r0e6OrD4uvhXejJr8vuP0jjsPg1+1nZNd2U0S6/5Ykma2ItdUhAEW7zEIIlCjZHvIkQZIRs814H8S/2RPGfgffda' +
  'TH/wlmljH7zT4iLlfuj5oMljlmONhfhSW218vWN7c6Ze295Z3Etpd28izQzwOUkjdTlWVhyCCAQR0Ir6Y+Ef7dHinwj9m0/xfB/w' +
  'lekrtj+1ZEd/Eg2Lnf8AdmwqucOAzM2TIK8WlQzbJNcuq+1pL/l3Pp/hfT8F5M9OdXA5j/vcOSf80f1X/D+qPFqK+6tR8B/C79rP' +
  'RT4k0W+Frr0kEZmubV1F1bttdUS7gyQcEEZ4LCIBZNoBr5U+KXwO8V/CGWJtctI5LCZ/Kh1Kzk8y3kfaGK5IDKeTw6rna2MgE19f' +
  'lXEeEzOXsJfu6y3hLe/l3/PrY8DHZRXwcfax9+m9pLb59vy8zgKKKK+sPDCiiigAooooAKKKKACiiigAooooAKKKKACiiigAoooo' +
  'AKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKK' +
  'KACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACi' +
  'iigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACui8AeANZ+Jfia20LQrbz7ub5nd8iKCMEbpJGw' +
  'dqjI56kkAAkgHufgX+zzrPxc1aC4uobnS/CyfvJ9TaMr56hipjgJGHYlWBblUwScnCt9AfEX4z+Bf2TPBUnhHwtFFqHiiBEZNPbL' +
  'HzZFz9ou5AAM4UMUBDEGMKEQhl+KzfiJYWp9RwEfa4h9OkfOT8u2nm0fRYDKXWh9ZxUuSkuvV+S/z/M0PBPww8A/ss+FLbxX4x1C' +
  '2XW0Pky6tKJHVJJcDybaIAk4Ab5gu8r5hO1SVX5f+P37Z3iL4qQ3WieHUl8M+Fpo5Le4i3q1zfIX4MjgfuwVABjQ4+ZwzOpAHkHx' +
  'L+JOu/FbxZdeIfEN19pvp/lSNAVit4gTtiiXJ2ouTxkkkkkliSeUVDI4Ucseg9TXz+EyZyrfXcxn7Ws++0fJLy6duiR6WIzK1P6t' +
  'g48lPy3fm35/8O2REcYxmiOFpIxGqFmzwoFbdl4ckm+a4byU7Acsa3LS2t7BAsEexh1bufxr6a54qRzVn4YvLuMOQkMfHMhwfy61' +
  'r2ng+1jP+kTy3B9E+UVriYk9c0rMQMknPtU3Y1Eht9B0mIt/oQl448xya0o7TTgoC2NtjHQxg4qmp+YsD14GaC5zycE96RVi2bDT' +
  'HbH2C2z7RimP4Y0iUMzWEY90JH9abHGw/eFyQKlju1UqrMWPUhelIdkZ03gPS50PlPNAcdVYMP1rD1HwDdW4JtZUvB1wODXbi7QD' +
  '7v5Uv2uNv4Av04pKTQ+U8jubG4sn2TwvE3+2MUwLXr7eTdRtHKgeNuobB/nWDqfgmwugWtJGtpmPCE7kz/SrVREcp56g/eL6ZFbW' +
  'QtVtQ0G+0icC5hITPEi8qfxqwe1N2YkrDd2RnrSM2DginfpSMNwOfSkUzpfhmpPieEYzmKT/ANBNanikbdWte+bKE/oaofC//kbr' +
  'Xjqkij/vk1f8T8ajYe9hD/I1zS0kXHY4ifAlbJxzTO1PuP8AXPio+nPb61siWRyMCuQfavR4iB8PdM9opP0krzh8nk4NejImfAGl' +
  'n/pjL/6OFRVWhUNzzxASvXg81JTU+77U7HOK1WxLEpaCtJTELxnGeaUA+tA4FG6gqysavhnxPqvgzXrLW9EvpdO1Wyk82C5hPKHG' +
  'CCDwQQSCpBBBIIIJFfbHwU/bU0Pxlp6+GviXFbaddSQLbNqkq7rPUCzbGE0e3bDlWUkn92fnJMYwp+ExzRnmvIzDKsNmUbVl7y2k' +
  'tGvn+j/M9HCY2rg3+7ej3T2Z9vfHT9jySw8/W/h/BvsYoN8+htI8kwZcAmAnJfIyxRjuyDt3bgo+VK9F/Z7/AGqdd+DAt9GvI/7Z' +
  '8INcb5LRsme1Vs7zbsSAMkhyjfKSDgoXZq+ofHfwn8C/tS6DJ4w8H6vENY2NbpfwqUimlTGEuo2XeCFGA2AwV1OHUIK58HnmLyWa' +
  'wub3nSekav6S3+/f/FutcRluHzGLrYD3Z9Yf/I/1b0PhmitfxT4R1nwTq0mma7plzpd8mT5VwhXeoYruQ9HUlWAZSVOOCayK/TYT' +
  'jUipwd09mtUfGSjKDcZKzQUUUVZIUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA' +
  'UUUUAFFFFABRRRQAV9B/AD9lnUvHd3Y674ptpNP8KMi3EURfbNqAJO1QAdyRnGSxwSpXZ97eu7+zH+zH/wAJF9k8YeMLT/iUcS6f' +
  'pcy/8ffcSyg/8su6qfv9T8mA+D+1n+1l/wAJP9s8EeCLz/iS8w6nq8Df8fvZoYmH/LHszj/WdB8mTJ+dZrnlfF4h5XlD95fHU6Q8' +
  'l/e/4Za3a+swWW0sPRWNx60+zHrL18v68n0/7TX7Wth4a0dfBPwyvbYymBYrjWdLdfIsodoCw2rJ8u/bgF14jHC/PzH8Y32oS6jD' +
  'ez3tw91qF1P9oknuHLyysSS7sx5JJOSTyTWcc4z6etW47VtSuIkhPSP5mI4X61WXZbQy2l7Okrt7t7t+f+RljMbVxs+ept0XRFKC' +
  '3e6kCxqSfXsK6SwsYNOUMMPNjlz/AE9KIoIbCIRQrgfxP3c+po3816pwol84n73NOD/McDcPSq+7v1p6HcfSpkaFmM7h708vyd2R' +
  'z0Paod2z3NJuPTgCkBMDjG5jjoMjpSecBk4HHYj/ADmoGkyuFJxTQT3PHfNAE/nFiMtyaWMjeD3FQI4btUqEg8Ee9FkBZWX5epzk' +
  'ipVfPeqyqWPXd3zVkIMg46Hj3pWLTLEYDcYIqYIRyMj6UyBcDluParJDbBjHPpWNkaFWZhKjI6h1IwQw4P4VzmpeGwwaW0btlom/' +
  'pXUeXu69aFgyQccikpWJaPONpBOQQc9DxTJTkkV2mveH/taNcW64nAyVH8f/ANeuLkVkchgVYcEEdK2TuYvQ6v4XMX8Y2SnniQD6' +
  'bDWn4sQC800jPzWMX9f8aofCkBfGunZA/j/9AatLxYM3GlDHP9nxc/8AAjWMleaNY6o4O4H75z1qEL3xU9xnzm4x/wDqqLqoHvXQ' +
  'loZtkbKcgV6VEv8Axb3Ssc/uph+Uw/xrzhuCtem26/8AFtdLfriK4/8AR61lU6DpvVnmcY6/Wn4z79qapCgZzT+o4rUpqw3p1zRS' +
  '8j3o+hH0oehAmeKKKKNwHDpRQOlGeKCkrjg3Fdb8Nfip4m+E+vRar4c1KW0cSI89ozsba7C7gEmjBAcYZgO67iVKnBrkDx1pyjrW' +
  'dSlCtB06iunumaQm4SUoOzR+j1rrXgD9sz4dRW32iLTfEcEbyras6te6ZKNodgvBlgJZASMKwK52OPk+QPiR8K/Enwp1ZLDxDY/Z' +
  '/O3m2uYnDw3Kq20sjD8DtOGAZcqMivNPDPifVPBviCy1rRL2XTtUspBLBcwnlD0IweCCCQVIIIJBBBIr9CPhp8S/CP7Xvw6uvD3i' +
  'G1itdfgjD3lhG214nHC3dqxyduWxzkqW2PuVgX+Wo18RwrK8L1MI3qusL9vL1/Bu79upSo52rS92ulo+kvXz/rVaHwpRXc/F74Q6' +
  'z8HvEzaZqa+faTbnsdRjUiK6jB6jrtYZAZM5UkdQVY8NX6th8RSxVKNehLmjLVNHw1WlOhN06itJboKKKK6DIKKKKACiiigAoooo' +
  'AKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKK' +
  'KACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACi' +
  'iigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACvon9lL4Bf8Jzqw8UeI9N87wxa5+yxTnCXtwGA' +
  '5THzxLht3IBYBfmAdRy/7N/wOn+LPiuO61G0kPhKwfN9OJDEJn25WBGAySSVLYxhCfmUsmfRv2vf2i9M0jQrv4X+D/LDhFtNSurN' +
  'jHFZxKQDaRbCAWIXY4+6q5TBJYJ+f59m1arW/sfLv4kl78l9iP8An/wLatW+pyvA06dP+0MX8C+FfzP/AC/rZHOftZftYf8ACT/b' +
  'PBPgm9/4kvMOpavA3/H72aGJh/yx7Mw/1nQfJkyfJO2ngfyoK4zV4DAUMtoKhQWnV9W+7MsXiquMqurVf/A8kMCl5FjUFmY4AFdE' +
  'sC6PZ/ZVYPM3zSuPX0qroMCxvJdyD7gIj/3qSVi8jOSSTzzXo2OMczEnnk0HII5qEPupTKMkd6TAlyRSq5B61Cj560/cMgetSykW' +
  'g5OOac7qqDqWPU5/SqzvsKgHGR0o37qkseSOuT9KcSCtQFgRQD1HtUrUCxH04qQELjPeoYicVKBk1QFqJ8DFWN24AVUTHrT0YjFS' +
  'yloaMRI/lU/nYIUjgcZqnBuf7oJPtU/ltnng+/FZbFk6tz9alAxWfJqVraNiaUJz2Gat213BeRb4LiKRR1Bbaw/A1kw9STdziue8' +
  'T6F9qiN3bpmZRlwOrj/GukVA4yGVj/skGo5CVx6D9acWxOzOd+FYL+NdLHTLsMH/AHDWx4qXddaK3QNYxj/x+n+DdLWx+I2jSRcR' +
  'TTHj0ODxTvFigXGhsegsowf+/lW3eQ7WR53cMBO1RfdOKfcsPtEhxgE8/Wm1tFnPJ6jHI6Yr0+0/5Jbp3oI7jP8A3/T/ABrzHqRm' +
  'vTrbj4WWR/2Ln9J46ip0Kp7s8yXnpTgOaVVApSMVoi2JR9KUCmscGqG1ZAw70LQDnrxSgYpMgKMYJpcUHAx79KSAQDFKRnbSUc5p' +
  'XZSdh2cN+FanhnxTqvg3X7HWtFvZdO1Syk8yC5hIyp6EYPBBBIKkEEEgggkVlHINO/Ck4KacZq6ZcW0+ZPU/Rr4Z/Evwl+178Orr' +
  'w/4htYrXX4Iw95YRtteJx8q3dqxyduTjuVLbH3KwL/G/j/wBrPw08TXOha7beRdw/MjpkxTxknbJG2BuU4PPUEEEAggcR4L8Xaj4' +
  'B8V6V4g0mTyr/Tp0uIsswV8HlG2kEowyrAEZViO9foH9v8IftmfCKaWyjjtfEVkhKQTSYm0y7K/KGYKS0LlfvBcOo6B0wny+Hry4' +
  'WxN0m8LUev8A07fdeT6/Lqlf26tJZ3Rs2lXgtP7y/wA/69PhGitHxF4d1Lwnrd5pGr2clhqVo/lzW8o5U9RyOCCCCCMggggkEGs6' +
  'v1mMozipwd09mfCSi4txkrNBRRRVkhRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAU' +
  'UUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUA' +
  'FFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFdR8' +
  'Nfh9qXxO8Y6foGmxSFp3BuLhI94tYMgPMwJAwoPQkZOFHLAVztnZz6jdwWtrBJc3U7rFFBChd5HY4VVUckkkAAda+5fBWgaH+yR8' +
  'FtR8Ra1KDr15Akt1BPMF8+6CMYbKLbvHBZxvAb+Nz8owvy2f5x/ZWHUaK5q1TSEfPv6L8XZea9vKsv8Ar1VyqO1OOsn5dvmUfjl8' +
  'T9N/ZX+FOleEvB8sR1+VDFZxXUnmy28TF2kvHXG0kyZ2g7VLMcKVjZK/PTv+GK6Hx9451T4k+MNU8S608TajqEgeQQR7I0AUIiqP' +
  'RVVVGSSQOSTknnq8HKcu/s+i3UfNVm7zl3b/AMr/AJvqehj8Z9bqLlVoR0iuy/r/ACF60oQuQo60qn2qeD5cvjpwPrXuHmF+5cW9' +
  'vFAowqDBPcnuapB9wovJ/Mmx19aYCF4znvQAq8E0u7LGmM25SOlMbPY4oAmJyuM96cGVSpJ4FVs4HXmnbux64qGBK77nDCnrIRx2' +
  'qNSNvSmBjt681Fiyyhz05p4PXJzUFucZqYAZyKCkTqPl9KkU/KBz+NV1Jz1qdTk5oGieNgDyKsRK0rgIrOSQoVQSST0A9z6VBbQz' +
  'Xl1Db20L3FxM4jiijGWdycBQO5Jr9Bf2YP2ULPwHbW/iLxRAl34mkUMkJIeKxGOi9mk55bt0HrXm4zGU8JHmlv2PSwuEnip2jsfP' +
  '3w5/Y/8AGfiO1t7jUbhNAWYBjb7d84B5+bsp9q9m079gPRrqEDUtc1WeUehVR/KvrOPS7e3fMcQTnNX4BtPIr4mtmuJqO6dj7Ojl' +
  'mGpqzjdnyY//AATz8Hyxbf7T1aNv7yzKT+WK5DxF/wAE4oBG0mkeJ7iNudq3durj8SuK+6fLRjycN2FPWML6H+lYLM8VF35jd5bh' +
  'pK3Ifkf8Tf2WPiH8K5vt6Ww1O2i63FjlgB6lcZH61x2ja8NTDQXsSw3K8c8Zr9mrzR7XUYWhuIUkjPUEV8pftI/sWaT4ttLjV/Di' +
  'Jp2rgFl8sYjkPowHf3r3cHnHtLQrqz7ng4vJuVOdH7j4x02SPSdWsL2XHkwXCSEjn5c8/pWP4u4m0PjhrMYz/wBdqzPN1Twvrl14' +
  'b12N4bi3k8srMMFCOn4Gp9bujcNoyOCXtojE7E5ziXI/nX08bOzR8xOPI7M4i4AN1KP9o0zGKfP/AMfUh77jRt966lscjWpFuG6v' +
  'UbDDfCyx9QLsf+Roq8uK/P0r1PSUz8LrT63Y/wDIsNZ1NUi4aM8vTkn2p38VNj6t9T/OlatEO4E5pKXqaMVQ0rsTHA96KO9Kfx/G' +
  'kxNWF2/LSHNKAKDz/XNJNbDVhtLk4Pfil2/lRtqE9RMaMmn0gGKWq5gDNd18GPi5qnwV8cQeItMiiulMZtruzm4FxbsysybsEocq' +
  'pDDoVGQwyp4QcnNBH51jXpwrwdKorxe6Nqc5UpKcHZo/Q39of4ZaX8d/ANn4/wDBs0ms6nb2im2Fl8631sHJaPYSCsiFpDgDdkMh' +
  'Utt2/Edev/sd/tBf8Kx8RL4V1q4tbbwnq9wZGurg7PsVyUCrIXA+4+xEbdgLw2VAbd2v7XfwL/4RXVpPGuiQXMul6lO8mpp99LS4' +
  'dgQ+c7gsjMeowrDGfnRR5OQY6eU4n+xsXK8HrSk+38r8+3np1ijvzTDRx9H+0aCtJfGv/bv8/wDgM+a6KKK/Tz4wKKKKACiiigAo' +
  'oooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA' +
  'KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiui+Hfgq7+IvjbR/Dlm3lzX84jaXAPlRgFpJMFl3bUVm25BO3' +
  'A5IrKrVhQpyq1HaMU232S1ZcISqSUIK7eiPfv2M/g5/bGrTeNta0/fp9nhNK+0R5SW4DfNMnPPl7cAlSNz5BDR8eW/tbfHV/iv43' +
  'fSdLuZf+EV0aRoYY1mV4bu4VmVrobOCCDtQkt8o3Db5jCvfP2o/iBpfwM+Dth8N/Dy4vtTsTZqVMW6G0GFmllULy02ZFyFGWMrBg' +
  'yYPwWTkV+WZcp5vjJ5ziF7vw012itL+r1+d+lj7bGOOAw8cupPXeb7vt8v8ALzGHrRTsdaQDGa+uZ88AqxH8ogB/iYsR7DioANx4' +
  '/OpUcNcAAglIfT1NCFsRuT559M04kLkEdKiLDznzxz2pzspoYXBW3d8UiliOOab92gvtGaQxQdzY7jmn9WyOOKZF91mJxu5p4IAq' +
  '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' +
  'Pjl4N8L/AAvn+H/wzguXs7wMt5qdypUurY343AMzMBtJIAC8AdMYnwt+JXhvw5+z/wCPPDeo6j9n1rU3kNpa+RI3m5iRR8yqVHIP' +
  'UivHq4DE4mhiK8qMlGtWg1FrXlTScmltfd/iehDFUaNWlSVRN06ck5X0u07JPrboej/Ef4WQeNP2mvBmq2kfnaJ4gt4tUmkx8rrA' +
  'oLg+zIIR9Xrq/H3jAeN/gX8WtQjffax6rJaW5ByPLi+zpkexKlv+BVxfw+/aT8NeH/gXBa3t7t8b6Vp9xYafGbeRmIJHlYcLtAws' +
  'eQWH+r+lcN4M+J/hrSv2YfFPhO81Py/EN9dPLBaGCVt6kw4O8KVH3G6ntXCsvx9R0lWpSf1ecKcdHrFTbc/TlUFfbRnV9bwsFP2c' +
  '1+9jKT1WjcbKPrdy0PBqKKK/Yz89CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiprOzn1G7gtbWCS5up3WKKCFC7' +
  'yOxwqqo5JJIAA60m0ldjSvoj68/YZ8ASWmn654wu7bZ9rxp9hK29WaNTumIGArKWEYDDJ3ROOMHPy5+0D48m+JHxb8Q6u1ybmyFw' +
  'bawxvCLap8se1XOV3D5yOPmdjgZxX2f8ZooPgZ+zLH4a0ySTzJ400hLhIwRI8u57h2Ds20SKJ+ATtLgDAGR+fOtvnVbg8/f7/QV+' +
  'T5RL+08bic3ltJ8sP8Ktr89Pnc+3zFfU8NRy9bpc0vV/5a/KxSeotx5GMCpWwTyajKjNfX3PnhtFO20baQyvqThLOPAwS/PvVm3I' +
  'DXAzzwapamMRRr1PJxVq0cbpSeSyZGKpE7FMP8x+v504t3HHNRA5Y08ECmBIzbhx0qFDmcVIxKrx1xREqmcY6e1QUTTyBY89Miq0' +
  'C+bJj+71pb2Qcr6HrT7BNsRkP8VJgTysVXimov60p+Y+1Ljaakdh3evef2XPhzBrmvSeJNWVRpmmtiAScLJceufRBz9TXhlpbveT' +
  'pDECzscAKMn8q9303wx4v8Q6FY6RZWz6foluoCWwby9/qznqzE/gK83GTtTcb2uelgqbdRTtdI+pdX+OfhbwpFtbUoZ3PASEhj+e' +
  'awv+GqNNjfZ/Zs4XdtG7HI/vZ9K8l0r9mG8ntlkkaNZDztlfcPpjjityb9m3VFtFWO5gTAwRuZlHuM5I/lXzP1fDfaZ9S8Vifso9' +
  'i0r9qfwftfz2uVIIJEUJZQO/Jxn8q9b8I/GDwprYjWy1iAyyAMscpMb/AEwf6V8DeIvhN4v0RyJLe2uLfkHY24sB0rjp9T1TTiYp' +
  'beS3kTCchsnH14P/ANatPqFCorxZg8wxEH76P1n/ALet5gksQUMp656jvThrERdSoaZSfmzxX5i+C/jL4p8PXESWurahEMH5TMSp' +
  '6c4OQcdeRzyK+kvCPx1u7SKeLVbh7q6eZQrAZOSudiAcHtx0HJrz62BdLVO56FDHRqOzR9YRXqSuFUdamZVLBj16Vx3hTxCdX0u3' +
  'upEMbyLu2Z+7W3cagY/mLAgjgV48tHqeundXNIOiDHGM8+9RzXaKnyc+9cL408e6d4W083t/dR2sK8bnb9AOpP0r5/8AE37bOm2k' +
  '4ttIheTBO+SbADD2rehhald+6jmq4qlQ+Nn0/qEguASFxg968V/aV8I/8Jd8GvF1hGoeUWL3MQP9+PDj/wBBNeCeKP2sfEGtRomm' +
  'zQ2WGJ85D5jH0AHSqnhX9pLxpZTbNXkj1zQbkPDeR3KKJGjcFSUYdGAJx2Pf1r0qeV1aFSNV9GcFTNKFWnKHc+SrtvMt7Js7sxdf' +
  'xqBelT3cIt1SIZxE8iDIwcBjjI9cVADmvvotWPz6fxsidct1xXp/h7/kmu30uLz+UFeYvjkdq9O8P/N8OZQeMXF2v5rDzSqbIqG5' +
  '5eBiSX/fb+dOpc4eT/fYfrTasy3EJz2oA4p239aCMAimVsNxim55p/ajaaQDaKDQRmgkKKKTcKGrlpig4NB5OaZnOe3PrRkc0rIq' +
  '4/GaQnHemiQd6aTTKT7koPHWnZGahU8dePSk39fapaETE19tf8E+/iPLe6br/gi8u/M+x7dS06F/MZliY7Z1BJKqiuYmCjB3Suec' +
  'nHw+X7V1nwk8ev8ADT4l+HPEyvKsWn3iPcCCNHke3PyzIofjLRs6jJGCc5B5Hi5vgVj8FOit916rb79vmehl+J+qYmNXps/R/wBX' +
  'PQvjZ4Ak+GvxM1zRvs32axE7T2AXeUNq5LRbWcZbaPkJ5+ZGGTjNcNX2R+3H8PkvNE0jxlbRSNdWbjT7spGzDyG3NG7HOECvuXOP' +
  'mMwBPAB+N6+p4ezH+1MtpV27ytaXqtH9+/zPIzbCfUsZOklpuvR/5bBRRRX0h5AUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUA' +
  'FFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFF' +
  'ABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRR' +
  'RQAUUUUAFew/sn+DE8YfGfS2nWOS10hH1SRHdlJMZAiK7epErxNgkAhTnPQ+PV9s/sWeGI/C3wz1rxXqEn2OHVJy3nTzIIRbW4Ye' +
  'Yf7mHacMWPRAcAcn5PinHPAZVVlF+9P3V6y0080rv5Hu5JhvrWOgntH3n8v+DZHmf7Z3jB9c+JsGho8gttEtVQxuigefKBI7KRyQ' +
  'UMI56FTgdz8sa382pzk9cjn8BXf+Ltf/AOEo8V61rXkfZjqN7PeeRv3+X5kjPt3YGcbsZwPpXA62dmpyg85AP6VwZfhVgsHSw6+y' +
  'lf16/jc1xdd4jETrd3+HT8Ch1pGo3CkJBxXoHKHTpRmkooArav8A6uI4zkGpLdys0ZP8SY/SmauubOI88kim27nyLR1wWGUOapAQ' +
  'Fj5jDvnipDx1pbqMLOxHQmmZ3CmSx5wVBPNPgXE2ew5qLgjFPhJ3ZBqWCK8+ZbkqDkbuavk+WgXoPSqlihlmklbpk4qZ23tmoZRI' +
  'O3NSJyeeajTGK6b4f+Drnxx4mttMt0YocyTOBwkY6k/yHuaznNQi5M1pwlUkoRR6Z8DPB0cUya1eIuXUiFWHRf73vk19EWWqxogX' +
  'AwPu7a5ODQv7G08KkYjhiUIMDsBgVyer+LX0tXcXEcWwE/vfun+tfH1ZyxNS6ejPuMLRjhqaTPdIPGkVv8rSKFUc5bpU0PxW0aBx' +
  'G+oWySDqrygV8ft8QbO4lebUJ7nU8H/j3iLImPqOa3/C/wAf7PQzHHa6FpoYyLErSIoLrnjcSDg+9T9QqSD6/SR9Vz+ONB1XMK3U' +
  'E5Ycqsik/wA65nXtA0zUi4aOOZW5w6gkfnXEXPxsvdSvLuxu/h9p+ppZSKLo6R5V1sVYyMqyg5yxzwei1f0LxNo3ihHfw28thcxk' +
  's+i3RO5VHXy93Kkc8ZIrlnh6tDVlwr0670C78C6VEm9LZYyP4lGDWr4U8N2kmoxMw3AfKM9hxnn8K0Zs3ekbwOSMnjFReErry7xc' +
  '9FJNYSqTta52qhBO6R9D+DZ2jgjgQYRRtHqfSuonDR5ZlI45yOa5fwEq3TRsGG3g16DqtuRaZYYGOD7V5M/iO6KaR8rfHzS7vxff' +
  'xWUMnlQqMtI4zt7YXPrXh837PEV3IudReKPOSirkfmTXrfxN8c2ej3t3d3V1FCokMaNPwAAcZ46n2FcTN8QdEm0a01G6sPFd/a3U' +
  '7W9vd2cRgtpZVPKRsByenGSRXs4WeJjT/dbHiYlYfn5p7m74O/Zy8IQlHv8AzbyUDktMVDfl0/CvTpfhD4Nj8NXkNrpNvZ3CwSBL' +
  'lHYOp2nBznmvnm6+KHh6zmKWGoeI/Dt8QBHFqY82JnyBhs/MBk84I4q94v8AjrqOlfCjWb0tGbyVDYxNEwK+a+V+U98LuPHHSr9j' +
  'jKlRc0t2ZqeFUHJLZHyjqs/2m4eTdu3SyEn1561TH3aSGMraw598Zp5HavvIxskfCzfNNsjbpXpXht8fD2f/AK+blf8AyHEf6V5q' +
  '4wK9F8PSH/hA5I16m9mGT7xR/wCFRPoOOjuedsMSyD/aJ/WkPWpLhNlxKPRyM596jIzWiYrWEopdpo20xMSjdgUYxk00sCKBCE5o' +
  'Jx+PSmNIq9TimNcLjg80ASMeetNY47ZzUTTc1G1xyOeKAJXIPAFJyce1Qm4XP3h+NIblQM7s0FomJIPXJ9KG3H2qsdQ28BdwprXz' +
  'HoM+1KxVy6uccninKMc5/Gs43kueAAKjN1Ke+PpTsTc1tinAJ4pyrCgO7HPqaxTK79WNCqzjuRS5UFz9JPgPcr8ev2SZ/DcxE99Z' +
  'Qy6Kslx+6iE0IWS0IMfJRFa3ySMko2Q3Vviivbv+Cc3jCDR/Hfijw1cLFHJrNnFcwTSThCz27NmJEI+clZnfg8CJjgjJGP8AtP8A' +
  'gx/Bnxn15QsgtdTf+1Ld5XVi4mJMh+XoBKJVAIzhR16nxeHaiwWa4vLn8M7VI/P4rL5/dE9XNY/WcBQxfWPuP9P68zymiiiv0s+P' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAr7t8eyJ8Fv2T7fRmt47HUbnTo9Ma1lLTA3NwpN0NykjODcODnaCABk' +
  'YU/HXwu8Op4s+JHhjSJrOS/tbvUYI7m3iDZaDeDLyvIAQMSRjABORjNfUP7c3ifytJ8M+HY5LdvOnkv5492Zo9i+XEcZ4VvMl5I5' +
  'KcHg1+b8TS+tZjgcB0u5v/t3b9enoz6/Jl7DCYnFdbKK+e/6HyIOtc14jXbqfsY1rpByT+R9q53xGS16p9Ix/WvekeQZPSjIPT9a' +
  'M00/rUgO/Gim04c0wItRQvp5OfuuKr2TbrKZBglGDe4rQeMS21wvtxWVpzeTcMp+7ICp/pTTEyzeMpjjbPB7VWJAU1PMN9rgDlDV' +
  'YPwD6iqJS1HxHJOPrzUkbbAfzqvHw2PWpv7w9jUssfAwgtWPTOaLb58+1Ryn9xHjof1p9qSjZrJgWgp5A6190fsu/BtfDHhL7Zfw' +
  '41XUQs05brFH1SL8M5Pufavmf9n/AMBL408bQS3kYbTbErNIG6SPn5F/Pk/T3r9B/Du2C2CrxjnAPWvmc3xbhH2UNz7LJMEpr281' +
  '6Fe/+Hmm3VtIrwg7lx1NeFfEz4IwTGZYIiAwymR976Gvqq1USRrkc4wadd+HbfVLdo5EUqR0Ir5aji50ndn1NXCqpGyR+dPh34eR' +
  '6Ve3Ntd+bGuGRpQu4Lz3HpWbf/A/xA8ytpOlx6nA2cXFhKkgYdiVJBQ/UfjX214k+CLebJPaLw3XjPvXFT/Cq/ErGbSpnQsMtAPv' +
  'Y7mvdp5ipK9zwJ5Y1oaX7LvwesfhhoWqXniaazh1XVNmbSCZJTDGo+VRtJ+Y85Aqj8UvgufFniY6p4StDY3McbeXdCVIQWH94nqB' +
  '3GM1esfh5qMcjeRp96ruwYsw2gH1z+HWu/0XwHqckSm7xbxZyfmLMfUmuati3N6GlDL40nc8/wDCXh3Un0K5g8QeUNUiQiVoG3Ru' +
  'f7wPvXPWOntZzeZH03EGvcNR0qGwjNvEmFxjOMZ/GuHv9AjgjYo3AY9OMV53Ndnswhc7z4a6iqxRAtg8V7Jqz/bdDDIfmRT/ACr5' +
  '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' +
  '7e1m5W7tv8woooqzAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKK' +
  'KACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACi' +
  'iigAooooAKKKKAPbP2O9dn0j446dawpG0eqWtzaTFwSVQRmYFcEYO6FRzngnjOCGftvaFBo3xua7hklaTVdNt7yZXIIVwXgAXAGB' +
  'tgQ855J5xgDzPwJrsHhfxx4d1m6SSS107Ube7lSEAuyRyq7BQSATgHGSPrX1J/wUB8Pmfwd4U137Rt+xX8tj9n2Z3+fHv3bs8bfs' +
  '+MYOd/UY5/M84X1TiHD19lVg4v1Wv/yKPscA/b5TWp9YSUvk9P8AM+J91X7bWhp3h/XLYRJKb6OKHc/JjxIHyPyx+NZe/wB6R/Kf' +
  'T7zfMkciqrIjKSZDuHAP0yefSvoGeMZRxj3pMn1xQo4Hf3pwXNSA2vqD9jHw5c/adf1pgVtjGtiC2PmckNtHrwMn0xXzRYafNqd7' +
  'BaWyGS4ndY40HVmJwB+Zr720HQbf4d6N4c8Mae0Uaaeim5lPAkuHH7xzjqcnA+grx8wrRp0nF9TtwlKVSd10PWLC+t5Z1Uh49iFA' +
  'Gb7oHH45q4Lf7VE+1syPwOcBR2Hp+dcdp1/DDOI2fysyb8yN8zDu59siu40NkurK2VrnMcYPMa+ZucNwueOuf0r8FzqjKnW50fdY' +
  'OScLHF3Ph99O1N1DfuJ2yuBjy/UGuL+IenPoN3aausfm24OyeZBwATw34Gvd9Qs7C9QZusY6hgeR0z7+nFcfrmn2upWd3YTEfZyr' +
  'p5bZJkU9Pxx/KvKwuIlCqpy26nZKzR8/fFHwFbeKtHllUES7c5Ayckdff1r428SaFP4b1eeznUjaxCvjhh6ivvHQYptBv5fD2oSb' +
  'pI+beR+RKmeD7n+E/QVxHxn+Dlp4isTNAoWZsyI+3Bz71+oZJnH1Kr9WrP3Hsz5rHYL2ydSO58bFSSD6U1jzWlq+j3ehalNY3kTR' +
  'TRNj5h1HY1RZCOgr9TUlJJxZ8o7rRkTKSKRSY8EEg+tPBz1oZcgYqgPU/h58UCTFpmry4bhYbk9/RW/xr2qw1LaoDHJGOlfH3lkG' +
  'vRPAvxPudE8uz1JnnsAQFkzl4v8AEe1eFjsBz/vKW/Y97A4/k/d1WfTdvqCvEpHPP5V2nh++XydjHOT0rxzRddh1OJJrOdZYnGQy' +
  '8g12fh7VsThJDjjivk6kXF2ejPqqc07NHsfhuYTxqrsCQ3Wu2sbRbtmVgpUcZNeV6BqaQsuWCrnqDmvTNH16NrdAMN2D/wBK456H' +
  'pw1NweAIbv8AehQWxwo4pX+HbZOFkVfQ1saVrymNfmxgc+tbsGsJcKRnGBnca5nLQ6VE5Wz+HUNsyySMcnqDW7Bo0NlD8ozzxV5r' +
  '+M43OD6GsvxH4jh0TRrq8kO+KJCwRfvMccKPcnA/GuSo76mlrHmfji9/4S7xzYeGIwJdN0/be6jgZDSH/UxEd8cuR9K9k0fSfsFl' +
  'HcEZlVGla4Xn92FxjngH0PXGa82+GPg64037Rq+qNs1G8uTfXDk564wpI9BgfSvX7nWItNQxPIuCm1nY5UqcZJ/u5J49q/L8/wAx' +
  '9rUVKnsjnbdzj9SmvLJ3uPPLeW+GKMhcKUwOCOQc5OD0FYEmvySEi1mX5FC7Av3+eecZI78+2an8X641zI0aNE5bgIgIYEfKDwOe' +
  'Pwq/4L8PPM4mCfvG/dursAwB5II/z1rwqatTUpFXsa3h2yk0q2kU26veXBWI4G5QT0Y+rDrkV0FtolpHBNPOd+yTPmjnuQTz9c03' +
  'TruNrtSsP2eC1AZFPUyc/L6nsKoT6jN4l1AactwEsVd1nkKhQ4GNyA9/T8K861SrUtAxbRQuPD0OueKoL9ot+n6NbGK2kbCq5LZZ' +
  'iR9SB9K5vxj44m8a69L4V0eVDpcTLJqU6jAjX/nkCCPmYZ70z4nePLtIh4R8LOklzOuGlXhLcZALvzwAcnHc8VZ+HngO08N6e1vZ' +
  'Au+/zHuZD811Lt+ds9M+x6dBX0tOKw1BYjEatfCv1ZhZtnWaHptlYQrBG6C2gxb+SqY55IDZ6cdxxW3axOrwwkghSpDsOvXjHeoF' +
  'ika42ZSHI2btgyF4HQflVpFjuNzxbldQMK/HI4zXxmKxLrz5mdqjYWX5Egctif8AvKMEe2KzpZiGgliX7PHMGjIdiduDk4I56n9K' +
  '0rkvIZWbYwxkbjtGfyrHjuGtUygJkQBWO75dxbIOD0yAcn86ypvmQ0aEUqSYgJACH5mZCQ3GePT1z7USKdpZiJAMnB6MTwWHoMVT' +
  't2MxHlyxzcFgqOcg9enTIq80olVmVt8h2jLcZUnHH+HtVWHYzryJl2SwfuZoyEGWySPftg1zmtXNrqcF7pWsQRXenTq0clvdqGV1' +
  'Prx79vwrtJGVbk7EimTksclenfPf0rG8QaGl/ErL804UgSbeQeoH5V0UKroVFNOzXUiUedWZ+an7Uv7I+o/CC9HiHw0s2teBrx2Z' +
  'LmNTI9i3Xy5cfw4+6/Qgc4NfN5t3PTAHpX7SaZqcUd3PpmrxpLpt3EbeW1K4jZSMMPbv+dfm7+1b+zdP8BvEVtdWU73/AIZ1aSV7' +
  'G58vHl4IPlMRwSAevfFf01wlxZ/aiWCxbtVS0f8AMv8AM+HzPLPq/wC9pr3X+B89NbPnqKZ9kfPJFW2BYHsaTb71+o3PmSkbRgOo' +
  'pDbP6irxXimMvvVXJsU/sz+1N+zP7VbIOetM2nJ5o5gsVWtXPcCk+yP/AHhVplPrSbT60+YLFX7JJ6iv0W/ZQtx8Of2Qb3xJp5M9' +
  '/PFqestHdfNEJot8SqAuDsK20ZIznJbkZAH55lMnOa/SP9o2C3+G37LVj4VmmkvpBDp+iw3KRBA7whHLspY7QVt24BbBIHTJr5PP' +
  'f9qqYXAf8/Kiv6Lf8779D3sq/cxr4r+SL+97fkfDNFFFfrx8KFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFF' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABX3H4q' +
  'ht/jH+xkb64lka6tNG+2fbL+ITTfabMESuCWyDIYZV35ztlJI5K18OV9m/sM+N/t/hnXPCtxNmbT5xeWqy3G5jDIMOqRn7qo67iR' +
  'xun5AJ5+A4yozWCp46kveozUvls/xsfU8PVIvETw09qkWvn/AMNc+DfN+Y0ssQktpXzygz9ecV1njvwBc+HPiX4l8K2VjfTDT7+a' +
  'CBbiM+a0Ic+U7HAHzJsbOACGBHBFbXhb4N6ne+Z/aC7IpQFZBIUUY55bGT+A/GuyNWNSCnHZq/3nHKlKMnB7o8oV8jnj61Ip3HAG' +
  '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' +
  'I/DK38K+EtZ+JGryR2v26OS1tZ5pAiQ2cTZmkZt+0BpEwd6gr5GQcPXgHxg+Is/xT+IOq6/IZFtZX8qygkyDDbrxGu3cwUkfMwU4' +
  '3s5HWvpn9rL4iwfDbwPpXw28Ox/ZRd2KRSbZZd9tYxkJHGrfxeZsZDlj8qMGB3gj4zrLhXCTxE6uc4hWdTSC7QX+dvwv1Nc7rxox' +
  'hl1J6Q1l5yf+X626BRRRX6MfJBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUA' +
  'FFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFF' +
  'ABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQB9B/se/FtPBXjG' +
  'TwzqU0g0rXnjjtwFZxFeZCpwDhQ4O1iFJyIskKpI9z+MngxdD1P+2bZdtlfSHzcvkrOdzHg84YAnvyD0GBXwTX3d+zp8Wbb43eA7' +
  'zwrry51nTrRIJpHlDveQ42rcDeSxkUhd5IIDFGz821fy7iXAzy7FLOsOrxdlUXlspfp93dn22T4mOLovLqr1WsH+a/r/ACPO7iPe' +
  'M9qfp161jMpVsYNaPizwrN4Q164024DybCGjnVWVZUPIIz+IOM4IIycVhskLMPmkBB9cVtTqQrQVSDunqjOcHCThLRod418HWHjm' +
  '3M0Wy3v/AOIPwsnvnsa8J8VfCW90+ZklhdSfu5GP1r6ChtYRC4jnlV1ZWBY5yCCCKleF3iKm5Zwc8SIDitYyaMZU1I+P7rwHeoxU' +
  'qRg96t6JrtxoF0LHU2aONhtjl9BnufSvpTUtDWUgSQwzKOhQba818Z+ArbVbWaPy8OeUOOU/xFaSUa0eWZnZ03eBBplhDqG5pCZR' +
  't3RENuU89vwreXwXp995skMr7yVQAnlwTjg+teDQ6lrvgC/NssjRoh3Kj/MjD1FdTo/xquIJI11C13wK27bbHGD2Iz6V4lfL60da' +
  'OqO6nioPSR6nZeAdR0u9S4sJ5FJ3LkOSTg7SMf56V6B4Vu/EuihLUStdW9xjeBhZJACBkZ7g+9eY2X7QOjSGG5W6ltrpCcB4z8oI' +
  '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' +
  'tcEEPuz5gQ+itlcHkY5r6h+EHgnTf2Xvg7qXiHxKkkOqzRpcaqLd/PIIYrBBGBhcjzApOcb3bL7ACPZPE/gzRfFGq6FqN/Zx3Nzp' +
  'Fyb2zMiAiKQqyngg9yrgjBDIrdRXw1+1L8cP+Fn+Jl0XTDt8PaNPIkcqTb1vZs7TN8pKFQARGeTtZjn59q/0tkNbEcWUaGEacYJJ' +
  '1H3S2S9beeuttD47Fqlkqnit5vSC8+r/AK9Op5J4u8U3/jbxNqeu6nJ5l9fztPJhmKpk8Iu4khVGFUZOFUDtWRRRX9DwhGnFQgrJ' +
  'aJeSPy+UnOTlJ3bCiiirJCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKK' +
  'ACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACii' +
  'igAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigArX8I+Kb/wT4m0zXdM' +
  'k8u+sJ1njyzBXweUbaQSrDKsMjKsR3rIoqJwjUi4TV09GvJlRk4SUouzR+iMN1p/7S3wpsNX0uZtJ1BXZlUTBntrhcq8MjLzsbhu' +
  'gJBjcr/DXzhcpeWtzLBPNewzRuUkjllcMrA4IIPIIPrXA/Av4vXfwe8bQaluuZ9Gn/dalYwMB58eDtYBuCyE7l6E8ruAZq+w/iV4' +
  'N0f4qeE4fGXhV11C6khWVJLMZ+2xg4IZTgiRMEYxu+UoRkAL+OVsPLhrF/V564eo/cl/K39l/wCfz72+/hVWcYf20P40F7y/mXdf' +
  '15dr/PguZlO7z5s8f8tW/wAasJqVyijFzJ9Gbd/Oqnl5oCNnHavdTueQmbFtqc0xCyhJVHOT8pP4inXVlHeAKyuJPuhZFGR9GHX9' +
  'Ko2v7ts1s210pQxuokjYYZG6Gou7mlkzzPxp4Djv4mUp9oh5+bHzqT3rya+8BPbzOEw8Q4B/xr6ouNLJ+e3lEi4B8qRvmB9m/oc1' +
  'ymp6LFLNidDDI3G/aM/l0aumE7GDhc+TNR0+XTp2SRcehplrN5TA9RnkV7r45+Hseq2pKqsM5/1bj7mR2Pp+NeJ3umzadcyQTRmK' +
  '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' +
  'FABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABR' +
  'RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFez/s0fHT/h' +
  'UniaS01ee5bwtqPy3EUfzLbTZAW4CYJOANrBcEqQcMUVa8Yorgx2Co5jh54XEK8Zf1dea6HThsTUwlWNak7NH6CfFb4UW/ie0/4S' +
  'jwx5dzJOguJYbVgyXaMMiWIjgsQc8ff6j5vveGwwAkZHFYv7N/7SE/wuu49B16SS58JTvwwBd9Pdjkug6mMk5ZB7svO4P9K/Ez4Y' +
  '2/iS1Hibw0Y7h50FxJFasGS7RhkSxkcEkHPH3s5HP3vyT/aMhxCwGPd6b+CfRrs+1vw9LM+7tSzSk8VhVaS+KP6r+tfU8HaHaxxj' +
  'HaiKQqwHf0q0yBmY9jzUf2MuNwPIr32jy7FlWJUUnmEq0cqLNC3DRyDII/p9aSMMDyKllUFOBzSTAxNZ0RJ4QLKRgrEAwyckHthj' +
  'z/OvC/ifpAS5SXyhDKGaOaPHIYV79c8Rp6hxXA/F3RW1EiVf9aUPOOpAGP51vGRi0eH+Cr9bHxDGJsKjgoSa7jWYIFQsuc9cDniv' +
  'ONVtHsrhJMFWz19xXdnUhqGi28yHGVAIHYjitZt9DExtM0hZNeeZeY4Yy7E+p4ArC8QWiQX+QvyPlsV6LounbPDs94qjfO5w2f4R' +
  'wB/OuP8AE+nFo1l67QRmlGTvqBs/DL4w6z8PdZtbq3uWUxZjWdgHKIRggg9RX6ERX+g/tKfDXTpwiWvia1izaO67FlI/uPxuVsc+' +
  '9floGwK9X+E/x513wGthpUmpXLaHbTCWK2aQlIW3hiQPrn9a+WzzJFjUsRh9Ksevddj2cvxvsZ8s9j6mtBeaOTaXaSQSRboHTHOR' +
  '2/8Ar0rwQzNIsknDx7QU/vYzg/411+k/Ebw98bCn2qGLTtbnMZgnjfEUxJxkHsSSPWn6n4Cm0yW4tJ02PHNuEo43DHTH9elfktSb' +
  'w9Rxqx5ZI+yhJVY3ieX3FhLuYRruRcn8qyZfMhcAjCnoR0rvNR0d7WZVuE3uz4ypO0epqpe6TA6TKSJmVtqtngDtzXZTxCZk6djH' +
  '03WJLWBPKlYtIpWUsdwzxgjPSvRfDfiyK5sUilQsyPvuBGxBCg+g5xyfpmvL5dFkiG4OVbdjygMD2+uaksNYbTL951Msc4UqJYxg' +
  'jPBPv3qquHpYhEqTie5ReIYZTN9lkDw2zBkwPm+fO0Y/jHHPXpz1q5a+J7K68qVbuZ3kky8HlfMW2MDjBAIyBznnI4rxu21+ezuY' +
  'JLWVVnKBA4PDHnBPbnoa63TtfutS1eym+xyxW8Z8ofZvnWNwMs6t/F6lT2Nec8BFLmsae0Z69p1skem3knkNdPt+1fbVO2RlHGGA' +
  'GeCR16ity3CTRPKilpAIpgwb5cD7yj+6a4nwz4gaOHbbbXkQmMrKceZDnOCDxx6n1rorXUfLvbl4Wb+z7gAiF9rMvoMn06cV8ZjF' +
  'zNtnXTdztrJo7yPyraE20xOH+TJZWydv1B/SrcV+tsyOxcQHMTn+F2IGcemDkfj3rl7Fx9tBt0czLEdkbfKQwHzY/HGAOtbFhfeS' +
  'ryeY7skZYSIwYbu2QBwevWvnasXudBd1CzQPIGdrbbh1lT5sSAHBwfUfzrLYSRSyuFZC4EscAxlXxgL9OeMVqtqKyz+fOrsEO1Xy' +
  'e+MZH5802YytqXmJJBIrSeazswOEUEAe3bHvWUW1uCuZVpGYXM203UMKOqrJGASx5Yfhn0pLS8k8+1dY3ckmNhbyljkdAwxkccZz' +
  '2q4xSCeIJLIkg3CRW6ktnaTjvg1YtDJFDJG9v5ZLbyuSpDj+6w649Pc10Kz3LGWGsrFPsSeOT5nRIpFAc7ScDd3/ABq27CSS3eV3' +
  'V5FEsZkwNsgyMfTFZjW7Si5QETQzHzFYn5cnksOM+oGKSyd7UW0eWhih+YlzhicncW7f44rKUFfQEXVllvJHhMn+ko/Clt0Yi4J5' +
  'xySO3vSGKONTIuZGeYMSh3BABnAHUY/WoZUd/Nla2DNDkI8S5DrjqeePXIqP7U8Vrhk8kpi34Qgb24wcd/c+tSl2A0ExDc3VxMEk' +
  'jOE2JgM/cNjPY5FVpilrIoCJ5y4fKICGBXqxGTwc8CqLywvcW0MCLDLCpR2Yggnod3OPp61Dea2iXE32d43bCxKgQrnHGfQdT+dW' +
  'oNhsa9zqcdmwWARMX2spA+5x2P0GapTalaiaaNTsgY7lVGJjkPfcB1B54zxWY17iYtL83lKy7VyMEHjB6YGAPxqkl5JP5UuBJcLh' +
  'nUJkH1BI9uoxWip9RXNtpZWt4iXjjWJzC7q24ZJ3AnHqKZbzxhZirSGLbsUS/KCMZ5HXOfTgZHNUibQNKLW1lWIbVV92Mt1+b0xz' +
  'XHfGj4zaP8KNAk1jVD513OSljpsb4kuZABwCc7VHBZ8YGehJVT72V5RWzSvGjRi3d203fkv1eyWrIq1YUabqVXaK3Y34yfGTR/hL' +
  '4bOqaoVmu5AYrDTYWCyXLjnA67VGQWcggAjqSqn82PEXiLUvFmt3mr6veSX+pXb+ZNcSnlj0HA4AAAAAwAAAAAAK0fH/AI/1n4l+' +
  'JrnXddufPu5vlREyIoIwTtjjXJ2qMnjqSSSSSSedr+xuGOG6PD+Gto6klq+i8l5d31er6W/Is4zaWZVEo6U47L9X5/l94UUUV9qf' +
  'PBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRR' +
  'RQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAU' +
  'UUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFet/Av8AaG1n4R6t' +
  'Bb3U1zqnhZ/3c+mNIW8hSxYyQAnCMCzErwr5IODhl8korixmDoY+jLD4mPNF/wBXXZ9mdGHxFXC1FVoytJH6N+LPCGj/ABa0C18U' +
  'eGbqG5muIhJFPCcJdoONrZxtcEFecEEFWxj5fHL3RLjSNQlsrm3njuISRLGy5Kj14znPGD0wRXgHwh+L2s/B7xMup6Y3n2k21L7T' +
  'pGIiuoweh67WGSVfGVJPUFlP2v4R8beDv2jfCyPbzpp+vCI+fZCYLeWpXAPQgyQ5cc/dO4fdcYX8lxOExnDbUal6mG6S6x8pLsu+' +
  '3a3wn3dGvh84XND3K3VdJea83/Xc8nksJdxH2KWA+khC9OvBNUWVlDMygDrgMCQPXjtXbeJvhTbaDeMl3azzQkgLdiWQJIDnAzu4' +
  'PB+U88dxzXOXPgDRCPltXA24OLiX/wCKr0qNanWgqlN3TOGdOVOThNWaMKeNPlaWNvLBzkNjNYfjaNJ4LSWFf3T7gQeecKK6mT4e' +
  '6J5smw6hauzD57e/mUrx2G7Fc94k0Uaaot455J4dm5ZZsbmOSOcewrpUjGS0ueDeKNLhuJLi2ZRuIJQj+FuxrmPDVyxsbu2ckSQA' +
  'vtPYf5/nXd+KYtmpqduAwHPrXCXyjSvEsbp/q7tSjAdiRj/CuuGsWjkkj1rTrUxeFrNcjaIkHT/ZB/rXL+OvD7WGjaZdLc20yX8M' +
  'swigcs8BSQxlJOMBujAAn5WBOM16FpKxzeD9PnZCQVRT/wB+17fnVXULW08R6ba6Dq+oyaZp0dw81rqIge4FgXA8wNCpy0cm1C23' +
  '5gVDAHkVnsy0ro+cpk8rJxiog+4Vu6xoksU7xoPMiVtvmAEA89eecGsVoPKbaOa6lJNE2sz2j9n7xxc+HLfW5GhW9aOBI7RpjuFq' +
  '5cfOoPGcAivqv4W/Hq38QwW+keJJPtEMb7Y53AE0QJ+7u/iXI6fX1r5e/Z98HS65oWqzLIEElykIG3OCEJyfzrofEXgzVPDGoZ2l' +
  'WRt0cqnGfcV+bZ5hMLjcROjPSWmp9PgKtSlBS6H2j4h8GlVLxGOe3IV42Vtxweef5c1xFzon2K5YxR5Of9UU+6fp3xXl3w2/aI1f' +
  'wtBDpl9cZiB2eZPGGyvoT1x7V9I+GNT0Xx1ZxXFgscNwoDywq24OT3Ujt/KvyzF4PFZVJ86vHufUQrQq2tueUajorSLKjlIm25zy' +
  'SeMggdhWJqPh9kceUM5QbmK4ycda9e1zw29rJ5kZGXDsSozt68D1GMVz15p63EZLqVlIXDscLk9sUUMdzpNMJUzyLWIbhLO3gWOT' +
  'ZAzABP4nY54/AU/S/E863llIGWQLGRuA2M/PIb3AJGfSu01PRwbi4fytgGLguDuaMghWbb6dBXNv4RnuTmCM7iGkRACXRRyWGOvv' +
  '7V9PCvCpTs+pwSi0z0PTNaMxDW7+VJFErAMRuCjpn1xXc2WswSoDI+GlZRHsYZUc4AHQgnPNfPmmavJpF8vmsWmBPmAjJkXHY133' +
  'hfxC4tTkRJMv76PK5ypP3P5Gvn8Zl8eVtHRSm1oe56Re213fsqCNo1JiZ2UgsQuOOyknGK27G5Wd2iid7YDa3lzKN5wBlSw6j1z6' +
  '15t4Y1NCJJTC89tkOWjc7kxy2R2yeQT6V2mm61KmJLhmaBiGliYEOoyQpHtjHTrXw2JoOLsj0IyTN+BLieMTRsmTEBJHJ9zA4O7P' +
  'J7fMPalWSad7YxxRjLlHeQllDgE7j3xgcfSqsDOZlZCZTPH5zfPhlUHqCc8jvng1Na31rez3hhneNVG5ogoUsRwW3dxgnIFeZyWN' +
  'EMTUDaKwBZZGfyisgLFFyD8h64PvU1ndRWkYX7SZEiJPlNLkq4J5xjJ7cdKq3l7BJZATB4pUVizNHtUyYGCD3yBT7q1tLueOa2Rp' +
  'SBsEIYhgAM7+epPPFXYLli2UzafbxM3ltL8i7T8rKzeo6eu081DeWU8ogtlvFljUN8snUkEqQRjOD6+xNULZxbMypOZY3AH2cfe3' +
  'EcEA9xjtTIi81yq+VOLkAYkSX5AzAgK2R3P8zTjBthcsrIyQW8EU7W3GX3ZI8zGAPrx0NQX99MttK52Q7Qr7UIfB3c5PUEH9Kj8+' +
  '5nup080xzsjfLMBIC6bWIBABJ44FUBdrbGIRxyW7NIskglA2SZOGHIyMCt401cLot31+9wbxRFb3jOY3XyflKsRnK5xkZ7GqqX7T' +
  'l2WUSB1WNhKdpYHjZz05/QVnXLF0kRrdYAWKx7SenJAP0PQn1qVLfzoljnIhk27jcSjK54wV4z7fjXQoxS1Fce7Y85TKHltWBLA5' +
  'R8ngZHbPerGnxQSXF08bGZQwwxBVSf41ODk/ypbXTnSUys4QnAKouAQB6f8A1q+evjj+1xp3hJZ9C8ENa6tqTwHdq8MiyWtozYI2' +
  'AArM+0k9dqnbnd8yj6vJOG8XnNZU6MP0su7fRfi+iOPFYujgqftcRKy/F+SO++PHx40z4LaEsUQjvvEl1GTZaeTwo5HnS45EYIOB' +
  'wXIIGMMy/AHinxdrPjbVpNT13U7nVL58jzbhy2xSxbag6IoLMQqgKM8AVnXl5PqN3PdXU8lzdTu0ss8zl3kdjlmZjySSSST1qGv6' +
  'xyDhzC5DR5Ye9N7yt+C7L8+vS35PmmbVsynr7sFsv1fdhRRRX1p4YUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQ' +
  'AUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUU' +
  'UAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFF' +
  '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' +
  'KK9I5AooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAms7yfTruC6tZ5La6gdZYp4XKPG6nKsrDkEEAgjpX0H8Lv2zPEnhb7PYeKYf8AhJtLXan2nIS9iUbFzu+7LhQx' +
  'w+GZm5kr52ory8flmDzOn7PF01JfivR7o7cLjcRgpc9CbX5P1Wx+jnhnxR8PPjtatcaTeRNqRj3zwA+RexjCbt6H74G5U3/MmSQr' +
  'V87/ABd/ZI8U6W+pal4djt9c04kyLa25K3SjaWY+WeGwQQFVmY5GF9PnGzvJ9Ou4Lq1nktrqB1linhco8bqcqysOQQQCCOle5fD7' +
  '9sXxt4Tlih1po/FWmoixiK6xFcKFUgbZlXJJJUsZA5O3qCSa/P63DeZZbeWVVeeH8k9/RPb/ANJXqfVU84weM0x1Pll/NH9V/wAO' +
  'cN8GorjT7/xBol3DJa3sDyLJBMhV42AXcpU8hgUIINeg39s4sZVc54/KvdPDX7Rvws+KttaQ6/8AZ9H1Qo8Qg1mMAQ7owZDHc42q' +
  'pwVDFkYlR8oJWrniH9njSvEWmm88Na00cV1EZoPNYTwSKwBj2SLyEx/F85IIPPfyp5w8PU9nmNGVGXmm0/R21+WnmdscvVaPPhKi' +
  'qLy3+aPiHWFAv5F9zXP34w+O2K918ffswfEDw3LNdx6YmuWoQO0ukyecQS23aIyFkYjgnapABzng48U8R6Nf6Fqc9hqVlcafexge' +
  'ZbXcTRSJlQRlWAIyCD9CK9ijiqGJjejNS9GefVoVKTtUi16n3d+zrDPp3w/0aG5tJNPltrZCW8zzFJzksQOnHXGa9Zn01hCwkAdl' +
  'IKN/C3qSe2a8t/Z5tDD8NtNgWJbq3jtUkdX+QFM5BA7n27161b24+ztDvd9hyJEG0beuCCfXtX8zZ/L/AIUKrXdn6Dg1ahH0G3Nn' +
  'D9rlW5YSZZQduGVuMkcdeMAelc7renwm3eRssN28hR3x3/DAFdQVnmtFuEMFv8pthHHGAFVmALe/vnmq7RSwhVULmPn5Pu8cFycd' +
  '/wDD0rwaVRwknc7GrniPjP4aRarbzrbhTMScrgbie/5V4NrXgvUfDNyssQeKSNsqy8MCD1FfZ8+lR3TIkEe12RnG/wDvDPAPf6Vx' +
  '3ibwVBfRebOpUvkZPXPfI9K+2yzO5ULQm9Dgq4aMveW583fD34ya/wDDPUZyrm/sZ+J7SdzjHdkP8J619ifDH4seG/i3p87aYslp' +
  'fQR4ubOZh5itgfMB/EpP4V8s+OvhW9i25ULn+B0BwRXm2maprnw+1+HUdPmksLyBhh1PYHoR3FfUYzLMFnlJyp2jUtuv1OGFWeGl' +
  'yz2PvXX9GWZbWRpzAz798h+XHX/9VcdJo7aWjhGHySmIt/AwOGIJPQYPJ9q5jwn+07onivyBrwS11SXELBwTEuB8rBsfKueTn3r0' +
  'S7FteeGDewSQ3Ng8jRISAyuSeqODk4zyOuMV8LLBYrAPkrRaXfoen7SFRe6ZFtYeaLmSWJoJGc4liIVVY84xnpgg1s2lp59nbvcb' +
  'ri3unKr5KhHBHCtyfw9OlJc6ZNZSC1lXz42lxM2fM8wgfLIBjIIXjt+lTxW80Rkn8qUweXtPJAZu5A/75yRx0rkqVE3oOMbm5aSP' +
  'bfZYvIkEb2vlXLBNxO3gqF6dcHtzVh4YbC3iim/0h1iMqsGWTAbnBz0554981HYeVK0Xk3dw6rE95skQkh+O54IJ4rRW2SWGOcbV' +
  '+Xa0OQNvHG0d1P5jmvHqJylaKuboz7kLHfSCN1lXcNjnoCe+R+PSmz2U1pIsZkjZBmQHJxIxHy5Hf61oG2iKNgGPdklFA69vm64H' +
  'PFZHizx94e8D2QuNf1ew0hSjSIbmRUlmWMAkRp95yo24VATyOpIruw2WYvEyUKcHd/f9y1CTUE5Tdl5jpNCMe8xsZBIhXzAcBuRm' +
  'rVrpixQw7ziZeWeMkHPTAOemMDpn3r5z+IP7b+h6TLLa+EtLk1+TYwGoXZa3t1cqChVCN8gBJDA+X93gnOR81/EH47eNviZFLba1' +
  'rUh013Zxp1qohtwCwYKyrzIFKrt8wsRjOckk/q+T+HOPxPLPFe5H+9v/AOArX5SaPmsXxDgsNeNN88vLb7/8rn118R/2t/BXgJXt' +
  'NGI8VakuP3WnSBbVfun5p8FTlWJGwPypDba+SviX8ffGfxU3w6tqX2bS2x/xK9PBhtv4T8wyWk+ZAw3s2DnbjpXndFfumUcL5bk6' +
  'UqUOaa+1LV/JbL5K/ds+Cx2c4vHXjKXLHstF8+r+enkFFFFfXHhBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAB' +
  'RRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQ' +
  'AUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUU' +
  'UAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFbvhTx14h8DXZudA1m' +
  '90mRnjkkW1mKpKUJK+Yn3XAyeGBHJGME1hUVnUpwqxcKkU0+j1RcJypyUoOzXY+j/Bn7b/ivRolh8Q6XZeI41RgJ0P2S4Zy2QWZQ' +
  'yYAyuBGOxzkHPp9p+1f8K/iHZw2Hi7R5LWJI1uGj1fT0vbVZwMFU2h2JG5sMUXgHoTg/ENFfH4rhDKMTLnjTdOXeDt9y1S+49+hn' +
  '+Porlc+ZdpK/47/ifpv4Q8afD/WYbWw8M63oZa8hTyLCxniSbYq7woh4ZdoBJXaCMHIGDXZtHiMrFtiZhtZtucr6da/JWt3QvHfi' +
  'XwvaPa6N4i1XSbV3MrQWN7LCjOQAWKqwBOABn2HpXwuO8M6GIlz0693/AHl+qa/I96jxVZWq0fuf6W/U/UpbcR7AERxtAYtnjnJw' +
  'KW3iaKLYXYpv+aIn5WAB549zX522f7U3xRsbSC2j8VyNHCixq01nbyuQBgbnaMsx45LEk9SSa62z/bf8f21pBDJY6DdyRoqNcTWs' +
  'oeUgYLMFlVcnqdoA54AHFfI1vC7Gx/hyi/ST/WJ61PijAy+JSXyX6M+35bMxQTRptd0TckuCdx/ujoRyf0qrdQSPEYxDvWIgruQE' +
  'n+8M9+vBr5H0D9u/Xrbz/wC2/C+nahu2+T/Z88lrs67t2/zd2eMY24weueNf/hvj/qRf/Kv/APaK8qfhvnEJ2hTuu/ND9WvyOuPE' +
  'GWyV3Ut8pfoj37VfCr3NtNEsbAK5ZH2Ek5HIx6V474s+EF5eOR/Y9xcHaTvjiYgZ7cDt/WsP/hvj/qRf/Kv/APaKP+G+P+pF/wDK' +
  'v/8AaK9PCcGZ/g3eFJ/+BQ/+SMamc5VVVpVf/JZf5GNefsx+LLiFHs9JYIwDLvuIkYA+oZgR9DW/4D+Bnxb8NXEsml6tbaEI8FBf' +
  'XAkRyeuEQOOMDqB1GM81yN5+3R40e7na10TQYbUuxijmimkdEz8oZhKoYgYyQoz6DpWFr/7ZfxI1jyPslzp2heXu3f2fZK3m5xjd' +
  '5xk6YONuOpznjH1sOGs/qpQqKCXm72+6/wCR57znLKesXJ+i/wA7H1j4T8M/ENzO/inW9FluCRiext5GaUd84MQUjA5AbOTnGOe/' +
  'vntrO1kvL64SC2tl8+WWZwsUYXLM5LHCjGc5OMda/OHX/wBof4keJfI+1+L9Rh8ndt/s91s85xnd5ITd0GN2cc4xk1w2raxf69qE' +
  't/qd7c6jfS48y5u5WllfACjLMSTgAD6AU4+HdXES5sVVhH/DG/8A8j/XQwnxPQpq1Gk36u3+Z+jOufH34Y+Fnge58VaU7TFih07N' +
  '5twQTnyQ+zqMZxnnHQ15Rr/7d+g23kf2J4X1HUN27zv7QnjtdnTbt2ebuzznO3GB1zx8ZUV9Rg+Aspw2tXmn6uy/8ls/xPIr8TY2' +
  'ppSSh6K7/G6/A9h8Z/tYfEXxhE0C6rHoFq6Kjw6NGYSSG3bhKS0ik8A7XAIGMcnPkl5eT6jdz3V1PJc3U7tLLPM5d5HY5ZmY8kkk' +
  'kk9ahor7nC4HC4GPJhaagvJJff3+Z83XxVfEvmrTcn5sKKKK7zmCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAC' +
  'iiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiig' +
  'AooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooo' +
  'oAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKK' +
  'KKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAC' +
  'iiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiig' +
  'AooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooo' +
  'oAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigDovh74Gv/iV4wsPDmmTW0F9e+Z5cl2zLENkbSHJVWPRD2POK9n/4Ya8e' +
  'f9Bbw7/4Ez//ABivJPhP4+/4Vf4/0rxN9g/tP7D5v+i+d5W/fE8f3trYxvz0PSvon/hvj/qRf/Kv/wDaK+HzyrxDDExWU01Knyq9' +
  '+X4ru+7T2sfSZbDKpUW8dJqd9LX2suyfW5yP/DDXjz/oLeHf/Amf/wCMUf8ADDXjz/oLeHf/AAJn/wDjFdd/w3x/1Iv/AJV//tFH' +
  '/DfH/Ui/+Vf/AO0V897fjT/nzH74f/JHrey4d/5+P/yb/I5H/hhrx5/0FvDv/gTP/wDGKP8Ahhrx5/0FvDv/AIEz/wDxiuu/4b4/' +
  '6kX/AMq//wBoo/4b4/6kX/yr/wD2ij2/Gn/PmP3w/wDkg9lw7/z8f/k3+RyP/DDXjz/oLeHf/Amf/wCMUf8ADDXjz/oLeHf/AAJn' +
  '/wDjFdd/w3x/1Iv/AJV//tFH/DfH/Ui/+Vf/AO0Ue340/wCfMfvh/wDJB7Lh3/n4/wDyb/I5H/hhrx5/0FvDv/gTP/8AGKP+GGvH' +
  'n/QW8O/+BM//AMYrrv8Ahvj/AKkX/wAq/wD9oo/4b4/6kX/yr/8A2ij2/Gn/AD5j98P/AJIPZcO/8/H/AOTf5HAeJP2NvGnhfw7q' +
  'ms3Wp6DJa6day3cqQ3ExdkjQuwUGEAnAOMkfWvB6+oPGH7bP/CV+Etb0T/hDPsv9pWM9n5/9qb/L8yNk3bfJGcbs4yM4618v19lk' +
  'U83nTm83goyvpa23ybPn8zjgIzj9Qk2ra3vv80gooor6c8UKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKA' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKA' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKA' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKA' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK' +
  'KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKA' +
  'CiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiii' +
  'gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoo' +
  'ooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAP//Z';
  fs.mkdirSync(path.join(ROOT, 'blog'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'blog', 'og-share.jpg'), Buffer.from(b64, 'base64'));
}
writeShareCard();

main();

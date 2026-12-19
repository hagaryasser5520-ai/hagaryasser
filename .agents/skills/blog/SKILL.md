---
name: blog
description: Publish a blog post that Hagar wrote in the Gemini app. Use for any message that starts with "/blog publish" or asks to publish/upload a post.
---

# /blog publish

Publish the post exactly as Hagar downloaded it. No review, no checker, no edits to the post, no questions. Do every step, then report.

The message gives: `slug`, `title`, `excerpt`, `category`, `date` (display | ISO), `read time`, `image alt`, `type` (new post or update), and maybe `html parts: 2`.

## Steps

1. **Sync:** `git pull --rebase`. If it fails, stop and tell Hagar.

2. **Find the files** in `$env:USERPROFILE\Downloads` (normally `C:\Users\WORK UEFI\Downloads`). Use the newest ones from the last 6 hours, no questions:
   - HTML: the newest `gemini-code-*.html` (also accept `.htm`, `.txt`, or names with ` (1)`). If the message says `html parts: 2`, take the 2 newest and join them oldest first.
   - Image: the newest `Gemini_Generated_Image_*` (png/jpg/webp). If there is none and `type` is "update to existing post", keep the existing `featured.jpg`.
   - If the HTML file is missing, stop and tell Hagar: "مش لاقي ملف الكود في Downloads، حمّليه من Gemini تاني".

3. **Save the post:** create `blog/<slug>/` if needed and write the HTML as `blog/<slug>/index.html`, byte for byte (just strip any ``` fences if Gemini left them). Don't change anything else in it.

4. **Save the image** as `blog/<slug>/featured.jpg` (max 1600px wide, JPEG quality 85):
   ```powershell
   Add-Type -AssemblyName System.Drawing
   $src = [System.Drawing.Image]::FromFile("<full path to image>")
   $w = [Math]::Min(1600, $src.Width); $h = [int]($src.Height * $w / $src.Width)
   $bmp = New-Object System.Drawing.Bitmap $w, $h
   $g = [System.Drawing.Graphics]::FromImage($bmp); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($src, 0, 0, $w, $h)
   $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
   $p = New-Object System.Drawing.Imaging.EncoderParameters 1
   $p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 85L
   $bmp.Save("$PWD\blog\<slug>\featured.jpg", $codec, $p); $g.Dispose(); $bmp.Dispose(); $src.Dispose()
   ```

5. **Blog page card** (`blog/index.html`), only when `type` is "new post" and the page has no link to `/blog/<slug>/` yet:
   - Remove `<span class="feat-badge">NEW GUIDE</span>` from any existing card.
   - Insert this card right before the first `<a class="feat"` in the `<section id="guides">` (or, if there is none, right after that section's `</div>` that closes `class="sec-head"`):
     ```html
     <a class="feat" href="/blog/SLUG/">
     <div class="feat-img"><img src="/blog/SLUG/featured.jpg" width="1600" height="900" alt="IMAGE ALT"><span class="feat-badge">NEW GUIDE</span></div>
     <div class="feat-body">
     <small class="meta">CATEGORY · MON DD, YYYY · N MIN READ</small>
     <h3>TITLE</h3>
     <p>EXCERPT</p>
     <span class="pill">Read the guide <span aria-hidden="true">→</span></span>
     </div>
     </a>
     ```
     (date in the meta line in capitals, e.g. `DEC 19, 2026`; escape `&` as `&amp;`).
   - If the page's `<style>` has no `.feat+.feat` rule, add `.feat+.feat{margin-top:18px}` just before `</style>`.
   - In the chip `<a class="chip" href="#guides">SEO guides <b>N</b></a>`, add 1 to N.
   - In the page's JSON-LD `"blogPost"` array, add `{"@type": "BlogPosting", "headline": "TITLE", "url": "https://www.hagaryasser.com/blog/SLUG/", "image": "https://www.hagaryasser.com/blog/SLUG/featured.jpg", "datePublished": "YYYY-MM-DD", "author": {"@type": "Person", "name": "Hagar Yasser Toto"}}` as the first item. Keep the JSON valid.

6. **Sitemap:** if `sitemap.xml` exists and has no `/blog/<slug>/`, add
   `<url><loc>https://www.hagaryasser.com/blog/<slug>/</loc><lastmod>YYYY-MM-DD</lastmod></url>` before `</urlset>`. For an update, change that URL's `<lastmod>` to today.

7. **Publish:**
   ```
   git add blog/<slug>/index.html blog/<slug>/featured.jpg blog/index.html sitemap.xml
   git commit -m "Publish: <title>"
   git push
   ```
   (Only add the files that exist and changed.)

8. **Report** in Arabic, short: "اتنشر ✅" + `https://www.hagaryasser.com/blog/<slug>/` + "استني دقيقة وافتحيه". If anything failed, say what in one or two lines.

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Node.js (Express) app serving a server-rendered public site (for SEO), a `/admin` CMS, JSON-file content store and an uploads folder. Runs on localhost only for now; the user asked not to host it yet. Chosen so one folder holds site + admin + data and can later move to any Node host.

## Users

- **Primary:** owners and marketing leads of businesses, startups, local brands and creators — first in Chandigarh and the surrounding region, later international — deciding which agency to trust with their video, ads, website and design. They arrive from Instagram, Google or a referral, usually on a phone, and judge the agency by how its own site looks and feels.
- **Secondary:** the WebAries owner, who edits every video, work sample, website sample, text and SEO field from `/admin`.

## Product Purpose

WebAries is a creative digital growth agency: video production & editing, digital marketing (social media management, Meta/Google/YouTube ads, SEO, Google Business Profile), web development (business, portfolio, landing, e-commerce, animated/3D sites) and creative design (posts, ad creatives, branding visuals). The site must make a visitor want to contact WebAries (WhatsApp/phone) after seeing the work. Success = enquiries.

## Positioning

Creative, marketing and technology under one roof: the same team that shoots and edits the reel also runs the ads and builds the site, so a brand can create, grow and scale with one partner. The site itself is the proof of the web and motion craft.

## Operating Context

Visitors mostly on mobile in India; must load reasonably on mobile networks. The owner manages content alone through `/admin`: uploads videos/images, edits work samples, website samples, services, testimonials, results, contact details and SEO (titles, descriptions, keywords, OG images, sitemap, schema).

## Capabilities and Constraints

- Public site: cinematic scrollytelling, scroll-scrubbed hero video (to be generated with Google Flow; ≤15 credits per scene, prompts and cost shown to the user before generating), 3D/interactive moments, work showcase, reels, website showcase, contact.
- `/admin`: password login (random password in `.env`, changeable), CRUD for all content, media upload, SEO editor.
- SEO: server-rendered HTML, per-page meta, Open Graph/Twitter, JSON-LD (LocalBusiness/ProfessionalService), sitemap.xml, robots.txt, canonical URL, alt text fields.
- Undecided: production domain, hosting, email address (user will give later).

## Brand Commitments

- Name: **WebAries**. Logo: faceted blue triangle "W" + orange growth arrow; wordmark "Web" navy, "aries" orange; tagline "Grow your business online". The real logo artwork (cut from the owner's file into `public/img/logo-*`) is shown in the nav, on the studio wall at the end of the hero film, and in the footer; never redrawn. **Site look (owner, 2026-12-14):** light and rich, not the logo's loud colours and not all-dark: warm porcelain ground with a two-tone light (apricot from the logo's orange, sky from its blue), night panels for contrast, clean Mona Sans type, frosted glass where it helps; references Krowtt (screen recording in `reference webstie/`) and the GoFundMe hero.
- Phone/WhatsApp: +91 79860 49301. Location: Chandigarh, India (no street given).
- Must feel premium, futuristic, cinematic, original; never a generic agency template. References studied for motion only (not to copy): KTM showroom scrollytelling reel, 21st.dev Cloud Ledge / Orbit / Halo Ring / Lightwell heroes.

## Evidence on Hand

- Real work clips: `assets/work/*.mp4` cut from the owner's own reels (Bitronix AI 3D & 2D reels and shots; Vaxu Anatomy shorts and YouTube explainer).
- Real results and testimonials: **the owner will supply them** (confirmed they exist). Until then those sections stay hidden; nothing is invented.
- No real client website screenshots yet; no client logos supplied.

## Product Principles

1. Show the work first; every claim is backed by a real clip, number or quote.
2. The site is the portfolio piece: motion and finish must match what WebAries sells.
3. Everything visible is editable from `/admin` without touching code.
4. Fast enough on a phone in India; heavy media is lazy and compressed.
5. Contact is one tap away (WhatsApp).

## Accessibility & Inclusion

Respect `prefers-reduced-motion` (scroll scenes rest, content stays visible); keyboard-reachable controls; alt text editable for every image.

#!/usr/bin/env node
/**
 * Build le doc HTML self-contained audit mobile (ordre 2026-05-14-1500) avec
 * inline base64 PNG (autonome, distribuable, no external deps).
 *
 * Usage: node scripts/audit-mobile-build-html.mjs
 *
 * Reads screenshots from tests/audit-mobile/screenshots/<viewport>/<name>.png
 * Outputs docs/audit-mobile-2026-05-14.html
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, "..")
const SHOTS_DIR = join(ROOT, "tests/audit-mobile/screenshots")
const OUT_FILE = join(ROOT, "docs/audit-mobile-2026-05-14.html")

function img(viewport, name) {
  const path = join(SHOTS_DIR, viewport, `${name}.png`)
  if (!existsSync(path)) {
    console.warn(`Missing screenshot: ${path}`)
    return `<span class="missing">[missing: ${viewport}/${name}.png]</span>`
  }
  const buf = readFileSync(path)
  const b64 = buf.toString("base64")
  return `<img src="data:image/png;base64,${b64}" alt="${viewport} ${name}" loading="lazy" />`
}

const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>OrientAI — Audit mobile UX/UI (2026-05-14)</title>
<style>
:root {
  --background: #F7F2E9;
  --paper: #FFFFFF;
  --soft: #EAE3D3;
  --ink: #15151A;
  --muted: #6B665C;
  --border: #E3DDD0;
  --primary: #1F3FB5;
  --primary-fg: #FFFFFF;
  --accent: #E55A3C;
  --high: #B0331E;
  --high-soft: rgba(176,51,30,0.08);
  --high-border: rgba(176,51,30,0.30);
  --medium: #B7791F;
  --medium-soft: #FEF9E7;
  --medium-border: #F4D984;
  --low: #047857;
  --low-soft: #ECFDF5;
  --low-border: rgba(4,120,87,0.30);
  --positive: #047857;
  --radius: 12px;
  --shadow-card: 0 1px 0 rgba(0,0,0,.02), 0 8px 24px rgba(20,15,5,.04);
  --font-sans: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-heading: "Instrument Serif", "Georgia", serif;
  --font-mono: "Geist Mono", ui-monospace, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  font-family: var(--font-sans);
  color: var(--ink);
  background-color: var(--background);
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .035 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>");
  line-height: 1.5;
  font-size: 15px;
}
.wrap { max-width: 1400px; margin: 0 auto; padding: 32px 24px 64px; }

/* Hero */
.hero { text-align: center; margin-bottom: 48px; }
.hero .eyebrow {
  display: inline-block; font-size: 11px; font-weight: 600;
  letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted);
  margin-bottom: 12px;
}
.hero h1 {
  font-family: var(--font-heading); font-size: 44px; line-height: 1.05;
  letter-spacing: -0.02em; margin: 0 0 12px; font-weight: 700;
}
.hero h1 em { font-style: italic; color: var(--accent); font-weight: 400; }
.hero .lede { max-width: 760px; margin: 0 auto; color: var(--muted); font-size: 16px; }
.hero .meta {
  margin-top: 16px; font-size: 12.5px; color: var(--muted);
  font-family: var(--font-mono);
}

/* TOC */
.toc {
  background: var(--paper); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 20px 24px; margin-bottom: 40px;
  box-shadow: var(--shadow-card);
}
.toc h2 {
  font-family: var(--font-heading); font-size: 22px; margin: 0 0 12px;
  letter-spacing: -0.01em;
}
.toc ul { margin: 0; padding-left: 20px; columns: 2; gap: 24px; }
@media (max-width: 720px) { .toc ul { columns: 1; } }
.toc li { margin-bottom: 4px; font-size: 13.5px; }
.toc a { color: var(--primary); text-decoration: none; }
.toc a:hover { text-decoration: underline; }

/* Section blocks */
section { margin-bottom: 56px; }
section > h2 {
  font-family: var(--font-heading); font-size: 32px; line-height: 1.1;
  letter-spacing: -0.01em; margin: 0 0 16px;
  border-bottom: 2px solid var(--accent); padding-bottom: 8px;
  display: inline-block;
}
section > h2 .count {
  font-family: var(--font-mono); font-size: 14px; color: var(--muted);
  margin-left: 8px; font-weight: 400; vertical-align: middle;
}
section .intro {
  color: var(--muted); font-size: 14px; margin-bottom: 24px;
  max-width: 760px;
}

/* Finding cards */
.finding {
  background: var(--paper); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 24px; margin-bottom: 24px;
  box-shadow: var(--shadow-card);
  position: relative;
}
.finding.high { border-left: 4px solid var(--high); background: linear-gradient(to right, var(--high-soft), var(--paper) 40%); }
.finding.medium { border-left: 4px solid var(--medium); background: linear-gradient(to right, var(--medium-soft), var(--paper) 40%); }
.finding.low { border-left: 4px solid var(--low); background: linear-gradient(to right, var(--low-soft), var(--paper) 40%); }

.finding .row {
  display: flex; align-items: baseline; gap: 12px; margin-bottom: 10px;
  flex-wrap: wrap;
}
.finding .severity {
  font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px;
  letter-spacing: 0.04em; text-transform: uppercase;
}
.finding.high .severity { background: var(--high); color: white; }
.finding.medium .severity { background: var(--medium); color: white; }
.finding.low .severity { background: var(--low); color: white; }
.finding .category {
  font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px;
  background: var(--soft); color: var(--ink); letter-spacing: 0.03em;
  text-transform: uppercase;
}
.finding h3 {
  font-family: var(--font-heading); font-size: 22px; line-height: 1.2;
  margin: 0; flex: 1; min-width: 200px;
}
.finding .body {
  display: grid; grid-template-columns: 1fr 1fr; gap: 24px;
  margin-top: 12px;
}
@media (max-width: 900px) { .finding .body { grid-template-columns: 1fr; } }
.finding .body .text p { margin: 0 0 8px; font-size: 13.5px; }
.finding .body .text strong { color: var(--ink); font-weight: 600; }
.finding .body .text code {
  background: var(--soft); padding: 1px 5px; border-radius: 4px;
  font-family: var(--font-mono); font-size: 12px;
}
.finding .body .text ul { margin: 6px 0 8px; padding-left: 18px; font-size: 13px; }
.finding .body .visual {
  background: var(--soft); border-radius: 8px; padding: 8px;
  display: flex; flex-direction: column; gap: 8px;
}
.finding .body .visual img {
  max-width: 100%; border-radius: 4px;
  border: 1px solid var(--border);
  display: block;
}
.finding .body .visual .caption {
  font-size: 11px; color: var(--muted); font-family: var(--font-mono);
  text-align: center;
}
.finding .fix {
  margin-top: 12px; padding: 10px 14px; background: rgba(31,63,181,0.05);
  border-radius: 8px; font-size: 13px; border-left: 3px solid var(--primary);
}
.finding .fix strong { color: var(--primary); }

/* Screenshots gallery */
.gallery {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;
  margin-bottom: 32px;
}
@media (max-width: 1100px) { .gallery { grid-template-columns: 1fr 1fr; } }
@media (max-width: 720px) { .gallery { grid-template-columns: 1fr; } }
.gallery .card {
  background: var(--paper); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 12px;
  box-shadow: var(--shadow-card);
}
.gallery .card img {
  width: 100%; border-radius: 6px; display: block;
  border: 1px solid var(--border);
}
.gallery .card .caption {
  margin-top: 8px; font-size: 12px; color: var(--muted);
  font-family: var(--font-mono); text-align: center;
}
.gallery .card .vp { font-weight: 600; color: var(--primary); }

/* Strengths */
.strengths {
  background: var(--low-soft); border: 1px solid var(--low-border);
  border-radius: var(--radius); padding: 20px 24px;
  margin-bottom: 32px;
}
.strengths h2 {
  font-family: var(--font-heading); font-size: 22px; margin: 0 0 12px;
  color: var(--low);
}
.strengths ul { margin: 0; padding-left: 20px; columns: 2; gap: 24px; }
@media (max-width: 720px) { .strengths ul { columns: 1; } }
.strengths li { margin-bottom: 4px; font-size: 13.5px; color: var(--ink); }

/* Methodology */
.method {
  background: var(--paper); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 20px 24px; margin-bottom: 32px;
  box-shadow: var(--shadow-card);
}
.method h2 {
  font-family: var(--font-heading); font-size: 22px; margin: 0 0 12px;
}
.method dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; margin: 0; font-size: 13.5px; }
.method dt { font-weight: 600; color: var(--muted); }
.method dd { margin: 0; }
.method code { background: var(--soft); padding: 1px 5px; border-radius: 4px; font-family: var(--font-mono); font-size: 12px; }

/* Footer */
footer {
  margin-top: 64px; padding-top: 24px;
  border-top: 1px solid var(--border);
  text-align: center; font-size: 12px; color: var(--muted);
  font-family: var(--font-mono);
}
footer p { margin: 4px 0; }

.missing { color: var(--high); font-family: var(--font-mono); font-size: 11px; }
</style>
</head>

<body>
<div class="wrap">

  <header class="hero">
    <span class="eyebrow">Ordre Jarvis 2026-05-14-1500</span>
    <h1>Audit <em>mobile UX/UI</em> bundle</h1>
    <p class="lede">
      Capture systématique 3 viewports mobile/tablette (iPhone SE 375×667, iPhone 16 393×852, iPad mini 768×1024) sur 5 pages publiques + 4 états interactifs.
      11 findings classés HIGH/MEDIUM/LOW × 5 catégories (Navigation/Sidebar/Conversation/Typo+Spacing/Perf+UX).
      Audience cible : lycéens 17-25 mobile-first (75% du traffic attendu).
    </p>
    <p class="meta">
      Frontia · branche <code style="background: rgba(255,255,255,0.4); padding: 1px 5px; border-radius: 3px;">feat/docs-audit-mobile-2026-05-14</code> · post-bundle P2 SHA <code style="background: rgba(255,255,255,0.4); padding: 1px 5px; border-radius: 3px;">7a310df</code>
    </p>
  </header>

  <!-- ====================================================================
       TOC
       ==================================================================== -->
  <nav class="toc">
    <h2>Sommaire</h2>
    <ul>
      <li><a href="#methodology">Méthodologie</a></li>
      <li><a href="#strengths">Points positifs (à préserver)</a></li>
      <li><a href="#findings-high">🔴 Findings HIGH (3)</a></li>
      <li><a href="#findings-medium">🟡 Findings MEDIUM (4)</a></li>
      <li><a href="#findings-low">🟢 Findings LOW (4)</a></li>
      <li><a href="#gallery">Galerie screenshots complète</a></li>
      <li><a href="#priority-fixes">Priorisation suggérée fixes</a></li>
    </ul>
  </nav>

  <!-- ====================================================================
       METHODOLOGY
       ==================================================================== -->
  <section id="methodology" class="method">
    <h2>Méthodologie</h2>
    <dl>
      <dt>Tooling</dt><dd>Playwright Chromium <code>headless</code> + script standalone <code>scripts/audit-mobile-screenshots.mjs</code></dd>
      <dt>3 viewports</dt><dd>iPhone SE (375×667), iPhone 16 (393×852), iPad mini (768×1024)</dd>
      <dt>5 pages</dt><dd><code>/</code>, <code>/onboarding</code>, <code>/rendez-vous</code>, <code>/calendrier</code>, <code>/accessibilite</code></dd>
      <dt>4 états interactifs</dt><dd>sidebar drawer open, a11y settings drawer open, textarea focused, booking counselor sélectionné</dd>
      <dt>Pattern resize</dt><dd><code>deviceScaleFactor: 1</code> garantit screenshots sous 1920×1080 (anti-récidive plantage 13/05 matin retina 2x desktop)</dd>
      <dt>Profile seed</dt><dd>Profile <code>{firstName: "Audit", audience: "lyceen"}</code> seedé via <code>addInitScript</code> pour bypass OnboardingGate sur toutes pages sauf <code>/onboarding</code></dd>
      <dt>Reduced motion</dt><dd>Contexte Playwright <code>reducedMotion: "reduce"</code> pour capturer états finaux post-anim. La problématique "flash of empty state" pendant animations est documentée séparément en HIGH-1.</dd>
      <dt>Quand</dt><dd>2026-05-14 ~15h00 CEST · post-merge bundle P2 v2 SHA <code>7a310df</code></dd>
      <dt>Coverage</dt><dd>19 screenshots (15 static + 4 interactive)</dd>
    </dl>
  </section>

  <!-- ====================================================================
       STRENGTHS — à préserver
       ==================================================================== -->
  <section id="strengths" class="strengths">
    <h2>✅ Points positifs (à préserver)</h2>
    <ul>
      <li>Sidebar drawer mobile rendu impeccable (navy gradient + content lisible)</li>
      <li>Booking page mobile UX bien designée (stepper visible, sections claires, DemoBanner intégré)</li>
      <li>A11ySettings drawer Sheet animation fluide</li>
      <li>Onboarding form mobile compact et clair (2 questions + 3 radio cards)</li>
      <li>Skip link &quot;Aller au contenu principal&quot; présent (RGAA)</li>
      <li>Persona pills <code>role="radiogroup"</code> compact (3 pills + icônes)</li>
      <li>Footer profile avatar dans sidebar (initials + audience)</li>
      <li>Typographie Inter / Instrument Serif fluide sur mobile (lisibilité bonne)</li>
      <li>DemoBanner /rendez-vous accent corail bien visible (anti-piège user)</li>
      <li>Markdown render dans Message bubbles (prose styles cohérents)</li>
      <li>Heading shift <code>h1→h3</code> RGAA 9.1 dans réponses OrientAI</li>
      <li>Streaming SSE bundle P2 live + AbortController + Stop button (validé prod)</li>
    </ul>
  </section>

  <!-- ====================================================================
       FINDINGS HIGH
       ==================================================================== -->
  <section id="findings-high">
    <h2>🔴 Findings HIGH <span class="count">(3 critiques)</span></h2>
    <p class="intro">Items qui dégradent l'expérience UX dès la première frame mobile ou qui produisent une mauvaise impression auprès du jury INRIA / public. À traiter avant nouvelle démo.</p>

    <article class="finding high">
      <div class="row">
        <span class="severity">HIGH</span>
        <span class="category">Conversation</span>
        <h3>HIGH-1 · &quot;Flash of empty state&quot; 600ms+ sur home <code>/</code> mobile (framer-motion <code>initial: opacity 0 + blur 4px</code>)</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : sur 3 viewports mobile/tablette, la home <code>/</code> affiche <strong>uniquement la TopBar</strong> (burger + persona pills + settings) pendant ~600ms-1.2s post-DOMContentLoaded. Le body central est <em>crème vide</em>. User mobile lent / connexion 4G perçoit la page comme &quot;ne charge pas&quot;.</p>
          <p><strong>Cause</strong> : <code>EmptyStateHero</code>, <code>MessageInput</code> mode impact, <code>EmptyStatePrompts</code> grid sont tous des <code>motion.*</code> framer-motion avec <code>initial=&#123;opacity: 0, y: 8, filter: &quot;blur(4px)&quot;&#125;</code>. Pendant la transition (600ms easeOutExpo), le contenu reste invisible. Sur écran lent, cumul avec hydration React = perceived load &gt; 1s.</p>
          <ul>
            <li>Reproduce : <code>BASE_URL=http://localhost:3001 node scripts/audit-mobile-screenshots.mjs</code> avec <strong>sans</strong> <code>reducedMotion: "reduce"</code> → vide</li>
            <li>Avec <code>reducedMotion: "reduce"</code> → content visible (capture utilisée pour le finding)</li>
            <li>Impact lycéen 17-25 anxieux + mobile 4G = perception &quot;site cassé&quot;</li>
          </ul>
          <div class="fix"><strong>Fix proposé</strong> : changer <code>initial</code> à <code>opacity: 0.4</code> (ou <code>0.7</code>) au lieu de <code>0</code> + retirer <code>blur(4px)</code> pour le premier render. Garder l'animation y → 0 pour le rythme. <strong>Alternative</strong> : render visible par défaut + animer seulement post-mount via <code>useEffect</code> (skip SSR-flash). <strong>ETA fix</strong> : 30-45 min sur 3 composants (<code>EmptyState.tsx</code>, <code>home-chat.tsx</code> animation constants, <code>PromptCard.tsx</code>).</div>
        </div>
        <div class="visual">
          ${img("iphone-se", "home-empty")}
          <span class="caption">iPhone SE 375×667 — état final (post-anim) avec <code>reducedMotion=reduce</code>. <br/>Pendant les 600ms d'anim, le body est totalement vide.</span>
        </div>
      </div>
    </article>

    <article class="finding high">
      <div class="row">
        <span class="severity">HIGH</span>
        <span class="category">Perf+UX</span>
        <h3>HIGH-2 · Badge floating &quot;N&quot; bas-gauche présent sur TOUTES les pages (Vercel toolbar / Sonner Toaster mal positionné ?)</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : un bouton rond noir avec lettre blanche &quot;N&quot; flotte en bas-gauche sur les 19 screenshots capturés (toutes pages × tous viewports). Élément <strong>non-OrientAI</strong> (pas dans le design system).</p>
          <p><strong>Hypothèses cause</strong> :</p>
          <ul>
            <li>Vercel toolbar dev / preview indicator (devmode only)</li>
            <li>Next.js 16 build activity indicator</li>
            <li>Sonner <code>Toaster</code> mis en <code>position="bottom-right"</code> mais inversé sur mobile RTL ou misconfigured</li>
            <li>React DevTools widget</li>
          </ul>
          <p><strong>Impact</strong> : pollution visuelle constante. Mauvaise impression si reste en prod / démo INRIA jurys. Cible aussi peut-être un user-id widget mal placé qui ressemble à un avatar.</p>
          <div class="fix"><strong>Fix proposé</strong> : (1) tester en <code>pnpm build &amp;&amp; pnpm start</code> pour vérifier si présent en prod. (2) si <code>Sonner Toaster</code> mal placé, vérifier <code>src/app/layout.tsx</code> <code>&lt;Toaster position="bottom-right"&gt;</code>. (3) si Vercel toolbar dev-only, OK ignore (ne sera pas en prod). (4) si autre widget, traquer + retirer. <strong>ETA</strong> : 15-30 min investigation.</div>
        </div>
        <div class="visual">
          ${img("iphone-16", "home-empty")}
          <span class="caption">Badge &quot;N&quot; visible bas-gauche — iPhone 16 393×852. Présent sur tous les screenshots.</span>
        </div>
      </div>
    </article>

    <article class="finding high">
      <div class="row">
        <span class="severity">HIGH</span>
        <span class="category">Navigation</span>
        <h3>HIGH-3 · Burger menu (<code>☰</code>) sans label visible mobile = discoverability faible</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : burger icon <code>☰</code> sur TopBar top-left iPhone SE/16 a juste <code>aria-label="Ouvrir la navigation"</code> mais aucun texte adjoint visible. Un lycéen 17 ans qui découvre la plateforme peut ne pas comprendre que ce 3-lignes ouvre un menu (codes UI variables selon plateformes).</p>
          <p><strong>Impact</strong> : user mobile rate la sidebar (Prendre rendez-vous, Calendrier, Récents). Sentiment &quot;plateforme limitée&quot;. Le sidebar drawer contient des features critiques.</p>
          <p><strong>Référence design</strong> : pattern WhatsApp / Telegram = burger sans label (codes acceptés), MAIS pattern Apple Mail / Gmail = burger + label (&quot;Mailboxes&quot;). Pour une cible lycéens 17-25 (TikTok / Discord) le burger pure est OK, MAIS pour audience anxieuse découvrant Parcoursup, un label réduit la friction.</p>
          <div class="fix"><strong>Fix proposé</strong> : sur <code>sm</code> breakpoint, ajouter <code>&lt;span&gt;Menu&lt;/span&gt;</code> à droite du burger ICON dans <code>TopBar.tsx</code>. ARIA stays unchanged. <strong>Alternative</strong> : tooltip "Menu" au tap (mais moins découvrable). <strong>ETA</strong> : 10-15 min.</div>
        </div>
        <div class="visual">
          ${img("iphone-se", "home-empty--sidebar-open")}
          <span class="caption">Sidebar drawer once opened — riche en features. Faut juste y arriver.</span>
        </div>
      </div>
    </article>
  </section>

  <!-- ====================================================================
       FINDINGS MEDIUM
       ==================================================================== -->
  <section id="findings-medium">
    <h2>🟡 Findings MEDIUM <span class="count">(4 à corriger sous 1-2 sprints)</span></h2>
    <p class="intro">Items qui dégradent l'expérience sans bloquer. À traiter dans un sprint dédié polish mobile post-INRIA.</p>

    <article class="finding medium">
      <div class="row">
        <span class="severity">MEDIUM</span>
        <span class="category">Typo+Spacing</span>
        <h3>MEDIUM-1 · Hero text <code>text-[42px]</code> wrap aggressif iPhone SE</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : sur iPhone SE 375px, le hero <code>&quot;Bonjour Audit. Quelle est votre question d'orientation ?&quot;</code> à <code>text-[42px]</code> wrap en 4 lignes : &quot;Bonjour Audit.&quot; / &quot;Quelle est votre&quot; / &quot;question&quot; / &quot;d'orientation ?&quot;. Effet &quot;mots isolés&quot; peu fluide.</p>
          <p><strong>Cause</strong> : <code>EmptyStateHero</code> + <code>BookingClient</code> et <code>OnboardingClient</code> utilisent tous <code>text-[42px] sm:text-[52px]</code> sans escalier intermédiaire. Sur très petits écrans (sub-375), wrap rend texte hachuré.</p>
          <div class="fix"><strong>Fix proposé</strong> : adopter pattern <code>text-[28px] sm:text-[34px] md:text-[42px] lg:text-[52px]</code> pour montée progressive. <strong>Alternative</strong> : <code>line-height: 1.1</code> + <code>letter-spacing: -0.025em</code> sur breakpoint mobile pour densifier. <strong>ETA</strong> : 15 min sur 3 composants.</div>
        </div>
        <div class="visual">
          ${img("iphone-se", "home-empty")}
          <span class="caption">Wrap hero iPhone SE — &quot;Quelle est votre question d'orientation ?&quot; sur 3 lignes</span>
        </div>
      </div>
    </article>

    <article class="finding medium">
      <div class="row">
        <span class="severity">MEDIUM</span>
        <span class="category">Navigation</span>
        <h3>MEDIUM-2 · TopBar dense iPhone SE : burger + 3 pills + Settings sur 375px</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : burger 36px + 3 pills <code>(Lycéen·Étudiant·Salarié)</code> ~260px + Settings 36px = ~340px sur 375 disponibles. Marge tight. Si user augmente font size système (RGAA dyslexie), risque de débordement.</p>
          <p><strong>Cause</strong> : <code>TopBar.tsx</code> utilise <code>flex justify-between</code> sans collapse strategy mobile.</p>
          <div class="fix"><strong>Fix proposé</strong> : (1) sur breakpoint <code>&lt; 360px</code>, basculer persona pills en menu déroulant ou afficher icônes only (sans labels). (2) Ou réduire pill padding à <code>px-2 py-1</code> sur mobile. <strong>ETA</strong> : 20-30 min responsive testing.</div>
        </div>
        <div class="visual">
          ${img("iphone-se", "home-empty--textarea-focused")}
          <span class="caption">TopBar dense iPhone SE — peu de marge entre éléments</span>
        </div>
      </div>
    </article>

    <article class="finding medium">
      <div class="row">
        <span class="severity">MEDIUM</span>
        <span class="category">Conversation</span>
        <h3>MEDIUM-3 · Booking counselor cards horizontal scroll sans indicateur visuel</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : <code>/rendez-vous</code> étape 1 affiche les 7 counselor cards en flex horizontal scroll. iPhone SE = ne voit qu'1.5 cards. <code>mask-image: linear-gradient</code> fait un fade gauche/droite mais pattern peut être pas évident pour user mobile.</p>
          <p><strong>Indicateur actuel</strong> : <code>&quot;7 disponibles · faites défiler →&quot;</code> hint texte. Bon. Mais pas de chevron flèche / dot pagination visuel persistant.</p>
          <div class="fix"><strong>Fix proposé</strong> : (1) ajouter <code>&lt; &gt;</code> chevrons aux extrémités (visibles sur tap) au-dessus des cards. <strong>Alternative</strong> : dots pagination sous cards (1/7 · 2/7 · ...). <strong>ETA</strong> : 30-45 min. <strong>Priorité moyenne</strong> car le hint texte suffit probablement, mais polish UX optionnel.</div>
        </div>
        <div class="visual">
          ${img("iphone-se", "rendez-vous--counselor-step")}
          <span class="caption">Counselor cards mobile — fade mask gauche/droite + hint texte "faites défiler"</span>
        </div>
      </div>
    </article>

    <article class="finding medium">
      <div class="row">
        <span class="severity">MEDIUM</span>
        <span class="category">Sidebar</span>
        <h3>MEDIUM-4 · A11ySettings drawer mobile : Sheet 380px sur viewport 375px = quasi-fullscreen sans visible margin background</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : <code>A11ySettings Sheet w-[380px] sm:w-[420px]</code>. Sur iPhone SE 375px = Sheet OCCUPE l'écran entier avec ~5px de débordement potentiel. Pas de margin pour cliquer hors du Sheet pour fermer.</p>
          <p><strong>Cause</strong> : breakpoint pas affiné pour ultra-small mobile.</p>
          <div class="fix"><strong>Fix proposé</strong> : <code>w-full max-w-[380px] sm:w-[380px] sm:max-w-[420px]</code>. Sur 375px, le Sheet sera 100% width avec close button visible mais sans débordement. <strong>Alternative</strong> : drawer slide-from-bottom comme iOS modal pour ultra-mobile. <strong>ETA</strong> : 15 min.</div>
        </div>
        <div class="visual">
          ${img("iphone-se", "home-empty--a11y-settings-open")}
          <span class="caption">A11ySettings drawer iPhone SE — quasi-fullscreen</span>
        </div>
      </div>
    </article>
  </section>

  <!-- ====================================================================
       FINDINGS LOW
       ==================================================================== -->
  <section id="findings-low">
    <h2>🟢 Findings LOW <span class="count">(4 polish / nice-to-have)</span></h2>
    <p class="intro">Items polish optionnels. À traiter quand on a un sprint dédié quality polish, ou ignorés si priorités plus hautes.</p>

    <article class="finding low">
      <div class="row">
        <span class="severity">LOW</span>
        <span class="category">Perf</span>
        <h3>LOW-1 · Fonts Google Fonts non-préchargées (FOUT possible)</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : Inter + Instrument Serif + Geist Mono chargent via <code>next/font/google</code> avec <code>display: swap</code>. Sur connexion 4G lente, possible FOUT (flash of unstyled text) en système fallback pendant ~200-500ms.</p>
          <div class="fix"><strong>Fix proposé</strong> : <code>preload: true</code> dans next/font config + <code>&lt;link rel="preload" as="font"&gt;</code> explicit pour Inter (font principale). <strong>ETA</strong> : 10 min.</div>
        </div>
        <div class="visual">
          ${img("iphone-16", "home-empty")}
          <span class="caption">FOUT non-visible (capture post-load) — issue théorique sur 4G lente</span>
        </div>
      </div>
    </article>

    <article class="finding low">
      <div class="row">
        <span class="severity">LOW</span>
        <span class="category">Typo+Spacing</span>
        <h3>LOW-2 · TopBar <code>h-14</code> (56px) serré iPhone SE — augmenter à <code>h-16</code> sur mobile</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : TopBar fait 56px de haut. Avec persona pills <code>py-1.5</code> + burger 36px, content interne respire peu. Sur iPhone SE 667px height, 56/667 = 8.4% du viewport (correct mais sans marge confort).</p>
          <div class="fix"><strong>Fix proposé</strong> : <code>h-14 md:h-14</code> → <code>h-16 md:h-14</code> (élargir uniquement mobile). <strong>Alternative</strong> : <code>py-1</code> → <code>py-1.5</code> sur pills (déjà fait). <strong>ETA</strong> : 5 min.</div>
        </div>
        <div class="visual">
          ${img("ipad-mini", "home-empty")}
          <span class="caption">iPad mini — TopBar OK avec sidebar permanente</span>
        </div>
      </div>
    </article>

    <article class="finding low">
      <div class="row">
        <span class="severity">LOW</span>
        <span class="category">Perf</span>
        <h3>LOW-3 · Body noise SVG turbulence baseFrequency .9 → couteux mobile + perçu &quot;bruit&quot; sur petit écran</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : texture noise SVG inline data-URI fait baseFrequency=.9 (grain fin). Sur iPhone SE 375px, motif 180×180 répété ~2-3 fois = visible et potentiellement perçu &quot;bruit visuel&quot; vs &quot;texture papier&quot;.</p>
          <p><strong>Note</strong> : avantage perf déjà bon (data-URI = pas de request).</p>
          <div class="fix"><strong>Fix proposé</strong> : media query <code>@media (max-width: 640px)</code> réduire opacity de <code>.035</code> à <code>.020</code> dans le SVG feColorMatrix, OU disable totalement noise sur mobile. <strong>ETA</strong> : 10 min.</div>
        </div>
        <div class="visual">
          ${img("iphone-se", "rendez-vous")}
          <span class="caption">Noise visible (zoom in screenshot) — fine grain papier</span>
        </div>
      </div>
    </article>

    <article class="finding low">
      <div class="row">
        <span class="severity">LOW</span>
        <span class="category">UX</span>
        <h3>LOW-4 · Calendrier skeleton loading state ~1-2s mobile (suspense reading)</h3>
      </div>
      <div class="body">
        <div class="text">
          <p><strong>Symptôme</strong> : <code>/calendrier</code> mobile affiche 3 placeholders crème (skeleton) pendant ~1-2s avant que les events réels apparaissent.</p>
          <p><strong>Cause</strong> : <code>CompletionsContext</code> + données calendrier <code>seeds</code> + animations <code>booking-enter</code> cascade prennent du temps à se mounter.</p>
          <div class="fix"><strong>Fix proposé</strong> : afficher le premier event card immédiatement (no skeleton), progressively load les autres avec stagger. Réduit le perceived load time. <strong>ETA</strong> : 45-60 min refacto state loading.</div>
        </div>
        <div class="visual">
          ${img("iphone-se", "calendrier")}
          <span class="caption">Calendrier mobile — skeleton placeholders pendant le mount</span>
        </div>
      </div>
    </article>
  </section>

  <!-- ====================================================================
       GALLERY COMPLETE
       ==================================================================== -->
  <section id="gallery">
    <h2>Galerie screenshots complète <span class="count">(19 captures)</span></h2>
    <p class="intro">Toutes les captures Playwright pour réviser sans extraction manuelle. Tap pour agrandir (taille native).</p>

    <h3 style="font-family: var(--font-heading); font-size: 22px; margin: 24px 0 12px; color: var(--primary);">iPhone SE — 375×667</h3>
    <div class="gallery">
      <div class="card">${img("iphone-se", "home-empty")}<div class="caption"><span class="vp">iPhone SE</span> · home-empty</div></div>
      <div class="card">${img("iphone-se", "home-empty--sidebar-open")}<div class="caption"><span class="vp">iPhone SE</span> · sidebar drawer</div></div>
      <div class="card">${img("iphone-se", "home-empty--a11y-settings-open")}<div class="caption"><span class="vp">iPhone SE</span> · a11y drawer</div></div>
      <div class="card">${img("iphone-se", "home-empty--textarea-focused")}<div class="caption"><span class="vp">iPhone SE</span> · textarea focused</div></div>
      <div class="card">${img("iphone-se", "onboarding")}<div class="caption"><span class="vp">iPhone SE</span> · onboarding</div></div>
      <div class="card">${img("iphone-se", "rendez-vous")}<div class="caption"><span class="vp">iPhone SE</span> · rendez-vous</div></div>
      <div class="card">${img("iphone-se", "rendez-vous--counselor-step")}<div class="caption"><span class="vp">iPhone SE</span> · counselor selected</div></div>
      <div class="card">${img("iphone-se", "calendrier")}<div class="caption"><span class="vp">iPhone SE</span> · calendrier</div></div>
      <div class="card">${img("iphone-se", "accessibilite")}<div class="caption"><span class="vp">iPhone SE</span> · accessibilité</div></div>
    </div>

    <h3 style="font-family: var(--font-heading); font-size: 22px; margin: 24px 0 12px; color: var(--primary);">iPhone 16 — 393×852</h3>
    <div class="gallery">
      <div class="card">${img("iphone-16", "home-empty")}<div class="caption"><span class="vp">iPhone 16</span> · home-empty</div></div>
      <div class="card">${img("iphone-16", "onboarding")}<div class="caption"><span class="vp">iPhone 16</span> · onboarding</div></div>
      <div class="card">${img("iphone-16", "rendez-vous")}<div class="caption"><span class="vp">iPhone 16</span> · rendez-vous</div></div>
      <div class="card">${img("iphone-16", "calendrier")}<div class="caption"><span class="vp">iPhone 16</span> · calendrier</div></div>
      <div class="card">${img("iphone-16", "accessibilite")}<div class="caption"><span class="vp">iPhone 16</span> · accessibilité</div></div>
    </div>

    <h3 style="font-family: var(--font-heading); font-size: 22px; margin: 24px 0 12px; color: var(--primary);">iPad mini — 768×1024</h3>
    <div class="gallery">
      <div class="card">${img("ipad-mini", "home-empty")}<div class="caption"><span class="vp">iPad mini</span> · home-empty</div></div>
      <div class="card">${img("ipad-mini", "onboarding")}<div class="caption"><span class="vp">iPad mini</span> · onboarding</div></div>
      <div class="card">${img("ipad-mini", "rendez-vous")}<div class="caption"><span class="vp">iPad mini</span> · rendez-vous</div></div>
      <div class="card">${img("ipad-mini", "calendrier")}<div class="caption"><span class="vp">iPad mini</span> · calendrier</div></div>
      <div class="card">${img("ipad-mini", "accessibilite")}<div class="caption"><span class="vp">iPad mini</span> · accessibilité</div></div>
    </div>
  </section>

  <!-- ====================================================================
       PRIORITY FIXES
       ==================================================================== -->
  <section id="priority-fixes" class="method">
    <h2>Priorisation suggérée fixes</h2>
    <p style="margin-bottom: 12px; font-size: 13.5px; color: var(--muted);">Si Matteo veut traiter en mode &quot;quick wins post-démo INRIA&quot;, voici l'ordre suggéré par ROI (impact UX / effort).</p>
    <ol style="margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.7;">
      <li><strong>HIGH-2</strong> badge &quot;N&quot; floating — investigation 15-30min · si Vercel toolbar dev seul, no-op · sinon retire</li>
      <li><strong>HIGH-1</strong> flash of empty state — 30-45min · fix opacity initial 0→0.4 ou render visible default · gros gain UX perçu mobile</li>
      <li><strong>HIGH-3</strong> burger label visible — 10-15min · ajoute <code>&lt;span&gt;Menu&lt;/span&gt;</code> mobile</li>
      <li><strong>MEDIUM-4</strong> A11y drawer overflow iPhone SE — 15min · <code>w-full max-w-[380px]</code></li>
      <li><strong>MEDIUM-1</strong> hero text wrap — 15min · escalier <code>text-[28px] sm:text-[34px] md:text-[42px]</code></li>
      <li><strong>MEDIUM-2</strong> TopBar dense ultra-small — 20-30min · responsive testing</li>
      <li><strong>MEDIUM-3</strong> counselor scroll indicator — 30-45min · chevrons ou dots</li>
      <li><strong>LOW</strong>-1/2/3/4 — polish optionnel total ~70-90min cumul</li>
    </ol>
    <p style="margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border); color: var(--muted); font-size: 13px; font-style: italic;">
      <strong>Quick wins bundle (~1h)</strong> : HIGH-2 + HIGH-1 + HIGH-3 + MEDIUM-4 ↔ 70-90 min total · gain UX perçu mobile massif. Branche dédiée <code>fix/mobile-quick-wins-2026-05-14</code> possible (cf phase D optionnelle ordre Jarvis).
    </p>
  </section>

  <footer>
    <p>OrientAI · Audit mobile UX/UI bundle · 2026-05-14</p>
    <p>Branche <code>feat/docs-audit-mobile-2026-05-14</code> · Ordre Jarvis <code>2026-05-14-1500</code></p>
    <p>19 screenshots Playwright · 3 viewports · 5 pages publiques · 4 états interactifs · 11 findings (3 HIGH / 4 MEDIUM / 4 LOW)</p>
  </footer>

</div>
</body>
</html>
`

writeFileSync(OUT_FILE, html, "utf-8")
console.log(`\n✓ Wrote ${OUT_FILE}`)
console.log(`  Size: ${(html.length / 1024 / 1024).toFixed(2)} MB`)

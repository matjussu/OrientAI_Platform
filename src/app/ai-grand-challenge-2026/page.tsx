import type { Metadata } from "next"

import { AppShell } from "@/components/app-shell/AppShell"

/**
 * Page dossier de présentation INRIA AI Grand Challenge 2026.
 *
 * Long-format éditorial — narrative + stats + 2 cards thématiques + blockquote
 * thèse + footnotes interactives (refs [1]-[5] vers GitHub repo) + PDF download
 * statique. Inspirée maquette Direction A `/docs/Direction A _ Page _ Le projet _
 * _dossier_.html` validée Matteo 2026-05-14.
 *
 * Routing slug `/ai-grand-challenge-2026` (validation Matteo Q5 ordre
 * 2026-05-14-1722).
 *
 * Typo : Inter heading (fallback Marianne non typée dans next/font/google
 * package courant — cf TODO layout.tsx). Visual proche cohérent Direction A.
 *
 * Read-only — la mise à jour du contenu (PDF + URLs footnotes définitives)
 * passera par Matteo en V2.
 */

export const metadata: Metadata = {
  title: "AI Grand Challenge 2026 · Dossier de présentation OrientAI",
  description:
    "Dossier de candidature OrientAI au concours INRIA AI Grand Challenge 2026. Une réponse française, sourcée et supervisée, à la fracture informationnelle de l'orientation post-bac.",
}

// URLs footnotes (placeholder GitHub — à remplacer par Matteo via PR séparée).
// Les ancres `#ref-N` permettent un scroll-to-section côté sommaire/concours.
const REPO_URL = "https://github.com/matjussu/OrientAI_Platform"
const FOOTNOTES: ReadonlyArray<{ id: number; label: string; href: string }> = [
  {
    id: 1,
    label: "Parcoursup : catalogue officiel des formations 2026",
    href: "https://www.parcoursup.gouv.fr/",
  },
  {
    id: 2,
    label: "Bechichi (2026) : IPP Note 122 sur les réorientations",
    href: "https://www.ipp.eu/publication/quels-effets-dune-reorientation-en-premiere-annee-detudes-superieures-sur-la-reussite-des-etudiants/",
  },
  {
    id: 3,
    label: "Assemblée nationale (2025) : Effectifs PsyEN Q11482",
    href: "https://questions.assemblee-nationale.fr/q17/17-11482QE.htm",
  },
  {
    id: 4,
    label: "Heaven (2025) : Born AI / Pôle Léonard de Vinci & Talan (2024)",
    href: "https://www.blogdumoderateur.com/etude-93-18-25-ans-utilisent-ia-2025/",
  },
  {
    id: 5,
    label: "Règlement européen IA Act (2024/1689) : Annexe III systèmes haut risque éducation",
    href: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:L_202401689",
  },
]

// Lien PDF statique — Matteo le remplace manuellement post-merge.
// V1 : on lie vers le fichier dans `/docs/` (préservé via static export Next.js).
// V2 future : rendu serveur via @react-pdf/renderer si versioning automatique souhaité.
const PDF_HREF = "/dossier-orientai-ai-grand-challenge-2026.pdf"

interface FootnoteRefProps {
  n: number
}

function FootnoteRef({ n }: FootnoteRefProps) {
  const fn = FOOTNOTES.find((f) => f.id === n)
  if (!fn) return null
  return (
    <sup>
      <a
        href={fn.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Source ${n} : ${fn.label} (ouvre dans un nouvel onglet)`}
        className="focus-ring-strong ml-0.5 inline-block rounded-sm px-0.5 text-[10px] font-semibold tracking-wider text-accent transition-colors hover:text-primary"
      >
        [{n}]
      </a>
    </sup>
  )
}

interface StatRowProps {
  value: string
  label: string
  refs: number[]
}

function StatRow({ value, label, refs }: StatRowProps) {
  return (
    <tr className="border-b border-border last:border-0">
      <td className="py-3 pr-4 font-heading text-[22px] font-bold leading-none text-ink sm:text-[26px]">
        {value}
      </td>
      <td className="py-3 pr-4 text-[13.5px] leading-snug text-ink/85">{label}</td>
      <td className="py-3 text-right font-mono text-[11px] text-accent">
        {refs.map((n) => (
          <span key={n} className="ml-1 inline-block">
            [{n}]
          </span>
        ))}
      </td>
    </tr>
  )
}

interface ThematicCardProps {
  index: string
  title: string
  body: string
}

function ThematicCard({ index, title, body }: ThematicCardProps) {
  return (
    <article className="flex flex-col gap-2 rounded-[14px] border border-border bg-paper p-4">
      <header className="flex items-baseline gap-2">
        <span className="font-mono text-[11px] font-semibold text-accent">{index}</span>
        <h3 className="text-[13.5px] font-semibold leading-snug text-ink">{title}</h3>
      </header>
      <p className="text-[12.5px] leading-relaxed text-ink/85">{body}</p>
    </article>
  )
}

interface SectionHeaderProps {
  index: string
  eyebrow: string
  title: string
  id?: string
}

function SectionHeader({ index, eyebrow, title, id }: SectionHeaderProps) {
  return (
    <header className="mb-5 flex flex-col gap-2">
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">
        <span className="font-mono">{index}</span>
        <span aria-hidden="true">·</span>
        <span className="text-muted-foreground">{eyebrow}</span>
      </p>
      <h2
        id={id}
        className="font-heading text-[26px] font-bold leading-[1.15] tracking-[-0.01em] text-ink sm:text-[32px] md:text-[36px]"
      >
        {title}
      </h2>
    </header>
  )
}

function DossierClient() {
  return (
    <article
      lang="fr"
      className="mx-auto w-full max-w-[940px] px-6 py-8 sm:py-12"
      itemScope
      itemType="https://schema.org/Article"
    >
      {/* Header — wordmark concours + giant heading. Meta badges (DDC, version,
          remise jury) retirés en V2 sur arbitrage Matteo (cohérence visuelle
          mobile, allégement bandeau). */}
      <header className="mb-12 flex flex-col gap-6 border-b border-border pb-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <div className="flex flex-col gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Présentation du projet
            </p>
            <h1
              itemProp="headline"
              className="font-heading text-[44px] font-bold leading-[0.95] tracking-[-0.02em] text-ink sm:text-[56px] md:text-[72px]"
            >
              Orient<span className="text-accent">AI</span>
            </h1>
            <p
              className="max-w-[560px] font-heading text-[18px] italic leading-snug text-muted-foreground sm:text-[20px]"
              itemProp="description"
            >
              Une réponse française, sourcée et supervisée, à la fracture informationnelle
              de l&apos;orientation post-bac.
            </p>
          </div>

          <aside
            aria-label="Concours AI Grand Challenge 2026"
            // V2 mobile fix : wordmark en TOP (order-first) + alignment LEFT +
            // taille AUGMENTÉE mobile (text-[44px] vs sm:text-[28px]). Sur
            // desktop, retour au layout original (order-last + items-end +
            // text-right + taille normale). Arbitrage Matteo 2026-05-14.
            className="order-first flex shrink-0 flex-col items-start gap-1 self-start text-left font-heading sm:order-last sm:items-end sm:text-right"
          >
            <span className="text-[44px] italic leading-none text-accent sm:text-[28px]">
              &apos;26
            </span>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink/80 sm:text-[9px] sm:tracking-[0.18em]">
              AI Grand
              <br />
              Challenge
            </span>
          </aside>
        </div>
      </header>

      {/* Résumé exécutif */}
      <section
        aria-labelledby="resume-executif"
        className="mb-12 flex flex-col gap-3 rounded-[14px] border border-border bg-soft/40 p-5 sm:p-6"
      >
        <header className="flex items-center justify-between gap-2">
          <h2
            id="resume-executif"
            className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent"
          >
            Résumé exécutif
          </h2>
          <span className="text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
            ~60 secondes de lecture
          </span>
        </header>
        <p className="text-[14.5px] leading-relaxed text-ink">
          OrientAI est une plateforme publique d&apos;aide à l&apos;orientation post-bac et
          professionnelle, pensée pour le contexte français et conforme par construction
          aux exigences européennes sur les systèmes d&apos;IA à haut risque. Elle
          articule un assistant conversationnel sourcé (RAG), un relais vers des
          conseillers reconnus par l&apos;État, et un tableau de bord administratif
          unifié.
        </p>
      </section>

      {/* Sommaire + PDF */}
      <nav
        aria-label="Sommaire du dossier"
        className="mb-12 rounded-[14px] border border-border bg-paper p-5 sm:p-6"
      >
        <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Sommaire
        </p>
        <ol className="mb-4 flex flex-col gap-2 text-[14px]">
          <li className="flex items-baseline gap-3">
            <span className="font-mono text-[11px] text-accent">01</span>
            <a
              href="#section-1-constat"
              className="focus-ring-strong rounded-sm font-medium text-ink underline-offset-2 hover:underline"
            >
              Le constat
            </a>
          </li>
          <li className="flex items-baseline gap-3">
            <span className="font-mono text-[11px] text-accent">02</span>
            <a
              href="#section-2-proposition"
              className="focus-ring-strong rounded-sm font-medium text-ink underline-offset-2 hover:underline"
            >
              Notre proposition
            </a>
          </li>
          <li className="flex items-baseline gap-3">
            <span className="font-mono text-[11px] text-accent">03</span>
            <a
              href="#section-3-architecture"
              className="focus-ring-strong rounded-sm font-medium text-ink underline-offset-2 hover:underline"
            >
              Architecture en trois modules
            </a>
          </li>
          <li className="flex items-baseline gap-3">
            <span className="font-mono text-[11px] text-accent">04</span>
            <a
              href="#section-4-concours"
              className="focus-ring-strong rounded-sm font-medium text-ink underline-offset-2 hover:underline"
            >
              Concours et ressources
            </a>
          </li>
        </ol>
        <a
          href={PDF_HREF}
          download
          className="focus-ring-strong inline-flex items-center gap-2 rounded-[10px] border border-border bg-soft px-3 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-soft/80 hover:border-primary"
        >
          <svg
            aria-hidden="true"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4v12m0 0l-4-4m4 4l4-4M5 20h14"
            />
          </svg>
          Télécharger en PDF
        </a>
      </nav>

      {/* Section 1 — Constat */}
      <section
        aria-labelledby="section-1-constat"
        className="mb-16 flex flex-col gap-5"
      >
        <SectionHeader
          index="01"
          eyebrow="Section 1 · Contexte"
          title="Une fracture informationnelle qui se creuse à mesure que l'État se retire."
          id="section-1-constat"
        />

        <div className="flex flex-col gap-4 text-[14.5px] leading-relaxed text-ink">
          <p>
            Plus de <strong className="font-semibold text-primary">25 000 formations</strong>{" "}
            coexistent aujourd&apos;hui sur Parcoursup. Un étudiant sur deux estime avoir
            manqué d&apos;information pour faire son choix. Un sur trois se réoriente après
            son entrée dans le supérieur, une bifurcation qui coûte en moyenne{" "}
            <strong className="font-semibold text-primary">13&nbsp;200&nbsp;€</strong> par
            étudiant à la collectivité, et une année à celui qui la vit.
          </p>
          <p>
            Pendant que le service public d&apos;orientation se contracte, les effectifs
            de psychologues de l&apos;Éducation nationale ont chuté de près d&apos;un tiers
            en quarante ans, une nouvelle source d&apos;information s&apos;est imposée en
            quelques années à peine : l&apos;IA générative.{" "}
            <strong className="font-semibold text-primary">93&nbsp;%</strong> des 18-25 ans
            l&apos;utilisent, et{" "}
            <strong className="font-semibold text-primary">52&nbsp;%</strong> déclarent
            qu&apos;elle influence directement leurs choix d&apos;orientation.
          </p>
        </div>

        {/* Tableau chiffres clés
            V2 mobile fix : wrapper `<div class="overflow-x-auto">` + table
            `min-w-[420px]` permet scroll horizontal au lieu de crop sur iPhone SE
            375px. Arbitrage Matteo 2026-05-14. */}
        <figure className="my-3 rounded-[14px] border border-border bg-paper">
          <figcaption className="flex items-center justify-between border-b border-border bg-soft/40 px-4 py-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
              Tableau 1 · Chiffres clés
            </span>
            <span className="font-mono text-[10px] uppercase text-muted-foreground">
              Cf. réf. [1-4]
            </span>
          </figcaption>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px]">
              <caption className="sr-only">
                Chiffres clés du contexte d&apos;orientation post-bac en France 2026 avec
                références bibliographiques.
              </caption>
              <tbody>
                <StatRow value="25 000" label="Formations coexistent aujourd'hui sur Parcoursup." refs={[1]} />
                <StatRow value="1 sur 3" label="Étudiants se réoriente après son entrée dans le supérieur." refs={[2]} />
                <StatRow value="13 200 €" label="Coût moyen d'une réorientation pour la collectivité." refs={[2]} />
                <StatRow value="−33 %" label="Effectifs de psychologues de l'Éducation nationale (40 ans)." refs={[3]} />
                <StatRow value="93 %" label="Des 18-25 ans utilisent déjà l'IA générative." refs={[4]} />
                <StatRow value="52 %" label="Déclarent qu'elle influence leurs choix d'orientation." refs={[4]} />
                <StatRow value="4" label="Catégories d'IA en éducation classées haut risque par l'AI Act européen (Annexe III)." refs={[5]} />
              </tbody>
            </table>
          </div>
        </figure>

        <p className="text-[14.5px] leading-relaxed text-ink">
          Cette adoption massive a précédé toute réflexion publique sur deux enjeux
          pourtant majeurs.
        </p>

        {/* 2 cards */}
        <div className="grid gap-3 sm:grid-cols-2">
          <ThematicCard
            index="01"
            title="Souveraineté des données"
            body="Résultats scolaires, aspirations, situations familiales, aujourd'hui confiés à des opérateurs étrangers, hors du périmètre de protection prévu par le RGPD et le Cloud de confiance."
          />
          <ThematicCard
            index="02"
            title="Biais structurels des LLM généralistes"
            body="Biais commerciaux, géographiques et socio-économiques, désormais documentés, qui orientent silencieusement les recommandations des modèles disponibles sur le marché."
          />
        </div>
      </section>

      {/* Section 2 — Proposition */}
      <section
        aria-labelledby="section-2-proposition"
        className="mb-16 flex flex-col gap-5"
      >
        <SectionHeader
          index="02"
          eyebrow="Section 2 · Proposition"
          title="Une plateforme publique, pensée pour le contexte français, conforme par construction."
          id="section-2-proposition"
        />

        <p className="text-[14.5px] leading-relaxed text-ink">
          OrientAI est une plateforme publique d&apos;aide à l&apos;orientation post-bac et
          professionnelle, pensée pour le contexte français et conforme par construction
          aux exigences européennes sur les systèmes d&apos;IA à haut risque
          <FootnoteRef n={5} />.
        </p>

        <blockquote
          cite="https://github.com/matjussu/OrientAI_Platform"
          className="my-3 flex flex-col gap-2 border-l-2 border-accent bg-soft/30 p-5 italic"
        >
          <p className="font-heading text-[16px] leading-relaxed text-ink sm:text-[18px]">
            «&nbsp;L&apos;IA en orientation n&apos;a de sens que comme service
            d&apos;information, intégré au temps long de la décision et au réseau humain
            qui l&apos;accompagne. Non pas un substitut au conseil humain, mais un outil
            qui le rend possible, en lui rendant du temps.&nbsp;»
          </p>
          <footer className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
            Thèse fondatrice
          </footer>
        </blockquote>

        <p className="text-[14.5px] leading-relaxed text-ink">
          La plateforme s&apos;articule autour de trois modules complémentaires, détaillés
          à la section suivante.
        </p>
      </section>

      {/* Section 3 — Architecture */}
      <section
        aria-labelledby="section-3-architecture"
        className="mb-16 flex flex-col gap-6"
      >
        <SectionHeader
          index="03"
          eyebrow="Section 3 · Architecture"
          title="Trois modules complémentaires."
          id="section-3-architecture"
        />

        <article className="flex flex-col gap-3 border-l-2 border-soft pl-5">
          <header>
            <p className="font-mono text-[11px] font-semibold text-accent">3.1</p>
            <h3 className="mt-1 font-heading text-[20px] font-bold leading-snug text-ink sm:text-[22px]">
              Un assistant conversationnel sourcé
            </h3>
          </header>
          <p className="text-[14px] leading-relaxed text-ink/85">
            Architecture RAG ancrée dans des sources publiques officielles (Parcoursup,
            MonMaster, ONISEP, InserSup, ROME 4.0, ANSSI, RNCP). Sans jugement social,
            sans chiffres non sourcés, sans recommandation prescriptive. Quand le corpus
            ne contient pas la réponse, le système refuse honnêtement plutôt que
            d&apos;inventer.
          </p>
          <ul
            aria-label="Caractéristiques techniques module 3.1"
            className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent"
          >
            <li>· RAG</li>
            <li>· Sources officielles</li>
            <li>· Refus contrôlé</li>
          </ul>
        </article>

        <article className="flex flex-col gap-3 border-l-2 border-soft pl-5">
          <header>
            <p className="font-mono text-[11px] font-semibold text-accent">3.2</p>
            <h3 className="mt-1 font-heading text-[20px] font-bold leading-snug text-ink sm:text-[22px]">
              Un relais vers des conseillers reconnus par l&apos;État
            </h3>
          </header>
          <p className="text-[14px] leading-relaxed text-ink/85">
            Quand un utilisateur a besoin d&apos;un accompagnement humain (projet
            atypique, situation complexe, doute structurel), la plateforme oriente vers
            les services publics et associatifs reconnus par l&apos;État : Centres
            d&apos;Information et d&apos;Orientation (CIO), réseau France Travail,
            psychologues de l&apos;Éducation nationale, missions locales. L&apos;IA ne se
            substitue jamais au lien humain ; elle le rend accessible.
          </p>
          <ul
            aria-label="Caractéristiques techniques module 3.2"
            className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent"
          >
            <li>· CIO</li>
            <li>· France Travail</li>
            <li>· Mission locale</li>
            <li>· Psy-EN</li>
          </ul>
        </article>

        <article className="flex flex-col gap-3 border-l-2 border-soft pl-5">
          <header>
            <p className="font-mono text-[11px] font-semibold text-accent">3.3</p>
            <h3 className="mt-1 font-heading text-[20px] font-bold leading-snug text-ink sm:text-[22px]">
              Un tableau de bord administratif unifié
            </h3>
          </header>
          <p className="text-[14px] leading-relaxed text-ink/85">
            Aggrégation des démarches administratives critiques sur une seule frise
            visuelle : Parcoursup, MonMaster, DSE, CVEC, inscription, APL. Un calendrier
            partagé entre l&apos;étudiant, sa famille et les services scolaires, qui
            réduit le risque d&apos;oubli, première cause de réorientation forcée chez
            les boursiers.
          </p>
          <ul
            aria-label="Caractéristiques techniques module 3.3"
            className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent"
          >
            <li>· Calendrier unifié</li>
            <li>· Échéances administratives</li>
            <li>· Notifications</li>
          </ul>
        </article>
      </section>

      {/* Section 4 — Concours et ressources */}
      <section
        aria-labelledby="section-4-concours"
        className="mb-16 flex flex-col gap-5"
      >
        <SectionHeader
          index="04"
          eyebrow="Section 4 · Concours et ressources"
          title="Sources, code, et engagement de transparence."
          id="section-4-concours"
        />

        <p className="text-[14px] leading-relaxed text-ink/85">
          OrientAI est une candidature au concours{" "}
          <strong className="font-semibold text-primary">INRIA AI Grand Challenge 2026</strong>{" "}
          (édition 2026, catégorie services publics). Le code source de la plateforme, du
          pipeline RAG OrientIA, et l&apos;ensemble des fiches sources retrievées sont
          ouverts.
        </p>

        <ul
          aria-label="Ressources externes du projet"
          className="flex flex-col gap-2"
        >
          <li>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring-strong inline-flex items-center gap-2 rounded-sm text-[13.5px] font-medium text-primary underline-offset-2 hover:underline"
            >
              <svg aria-hidden="true" className="size-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.65.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              github.com/matjussu/OrientAI_Platform
            </a>
          </li>
          <li>
            <a
              href={PDF_HREF}
              download
              className="focus-ring-strong inline-flex items-center gap-2 rounded-sm text-[13.5px] font-medium text-primary underline-offset-2 hover:underline"
            >
              <svg aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2h6v2m-3-2v-5m-3 5h6m-9 4h12a2 2 0 002-2V7a2 2 0 00-2-2h-5l-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              Télécharger le dossier complet en PDF
            </a>
          </li>
        </ul>

        <div className="my-3 flex flex-col gap-3 rounded-[14px] border border-border bg-soft/40 p-5">
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
            Sources bibliographiques
          </h3>
          <ol className="flex flex-col gap-2 text-[12.5px] leading-relaxed text-ink/85">
            {FOOTNOTES.map((fn) => (
              <li
                key={fn.id}
                id={`footnote-${fn.id}`}
                className="flex items-baseline gap-2"
              >
                <span className="font-mono text-[10.5px] font-semibold text-accent">
                  [{fn.id}]
                </span>
                <a
                  href={fn.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-ring-strong rounded-sm hover:text-primary hover:underline"
                  aria-label={`${fn.label} : ouvre dans un nouvel onglet`}
                >
                  {fn.label}
                  <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
                </a>
              </li>
            ))}
          </ol>
          <p className="text-[11px] italic text-muted-foreground">
            URLs placeholder pointant vers le repository GitHub OrientAI_Platform.
            Renseignement définitif des sources publiques (DOIs, rapports PDF, datasets)
            en V2 par Matteo.
          </p>
        </div>
      </section>

      {/* Footer page */}
      <footer className="mt-16 border-t border-border pt-6">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
          OrientAI · Dossier candidature INRIA AI Grand Challenge 2026 · version 12/12 ·
          remis au jury le 11 mai 2026
        </p>
        <p className="mt-2 text-[12px] text-muted-foreground">
          L&apos;humain au centre, la technologie comme boussole.
        </p>
      </footer>
    </article>
  )
}

export default function AiGrandChallenge2026Page() {
  return (
    <AppShell>
      <DossierClient />
    </AppShell>
  )
}

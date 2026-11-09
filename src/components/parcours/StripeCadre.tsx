"use client"

import { CheckoutElementsProvider, ExpressCheckoutElement, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout"
import type { Appearance } from "@stripe/stripe-js"
import { loadStripe } from "@stripe/stripe-js"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

/** `actif` faux : payé, mais le droit n'est pas encore lisible (19.10). */
export type ResultatPaiement = { ok: true; actif?: boolean } | { ok: false; message: string }

export type Paiement = {
  emplacements: { portefeuilles: (el: HTMLElement | null) => void; champs: (el: HTMLElement | null) => void }
  confirmer: () => Promise<ResultatPaiement>
  /** Résultat d'un portefeuille : il se confirme hors du bouton Payer. */
  ecouter: (f: (r: ResultatPaiement) => void) => void
  permettrePortefeuilles: (oui: boolean) => void
  /** Faux tant que les champs de Stripe ne sont pas dessinés : la scène montre leur forme, en chargement (recette du 05/11, 8.png). */
  pret: boolean
  /** Sans portefeuille sur cet appareil, leur place peut se rendre quand une erreur demande de la hauteur. Pas avant : rien ne bouge à l'arrivée de Stripe. */
  sansPortefeuille: boolean
}

const POLICE = "Atkinson Hyperlegible Next"
const FICHIER_POLICE = "/fonts/atkinson-hyperlegible-next/NaPNcYPdHfdVxJw0IfIP0lvYFqijb-UxCtm5_wdGseiJn3o.woff2"

/** Aux couleurs des champs de l'atelier (.pa-f, .pa-i), étude v2, section 5.2. Le rendu réel se juge à côté de la maquette. */
const APPARENCE: Appearance = {
  theme: "flat",
  labels: "floating",
  variables: {
    fontFamily: `'${POLICE}', system-ui, sans-serif`,
    colorPrimary: "#14352A",
    colorText: "#14352A",
    colorTextSecondary: "#4A5C50",
    colorDanger: "#B92E12",
    colorBackground: "#FFFEFA",
    borderRadius: "14px",
    fontSizeBase: "15.5px",
    fontWeightNormal: "400",
    gridRowSpacing: "6px",
    gridColumnSpacing: "8px",
  },
  rules: {
    // Moins haut que les 58,5 px d'avant (mesuré le 05/11) : tout doit tenir sans défilement à l'ordinateur, erreurs de saisie comprises (Matteo 14319, 14320).
    ".Input": { border: "1px solid rgba(20,53,42,.3)", boxShadow: "none", padding: "7px 14px" },
    ".Error": { fontSize: "12.5px", marginTop: "2px" },
    ".TermsText": { fontSize: "12px", lineHeight: "1.3" },
    ".Input:focus": { border: "1.5px solid #14352A", boxShadow: "none" },
    ".Input--invalid": { border: "1.5px solid #B92E12", boxShadow: "none" },
  },
}

export type Cadre = {
  paiement: Paiement
  portefeuilles: HTMLElement | null
  champs: HTMLElement | null
  poser: (c: Paiement["confirmer"]) => void
  signaler: (r: ResultatPaiement) => void
  permis: boolean
  marquerPret: () => void
  marquerPortefeuilles: (la: boolean) => void
}

/** Les emplacements et la confirmation vivent hors du fournisseur de Stripe : la scène ne se remonte pas quand la session arrive. */
export function useCadreStripe(portefeuillesPermis = true): Cadre {
  const [permis, setPermis] = useState(portefeuillesPermis)
  const [pret, setPret] = useState(false)
  const [portefeuillesLa, setPortefeuillesLa] = useState(true)
  const [portefeuilles, setPortefeuilles] = useState<HTMLElement | null>(null)
  const [champs, setChamps] = useState<HTMLElement | null>(null)
  const confirmerRef = useRef<Paiement["confirmer"] | null>(null)
  const ecouteur = useRef<((r: ResultatPaiement) => void) | null>(null)
  const confirmer = useCallback<Paiement["confirmer"]>(
    () => (confirmerRef.current ? confirmerRef.current() : Promise.resolve({ ok: false, message: "Le paiement n'est pas encore prêt. Réessayez dans un instant." })),
    [],
  )
  const emplacements = useMemo(() => ({ portefeuilles: setPortefeuilles, champs: setChamps }), [])
  const paiement = useMemo<Paiement>(
    () => ({
      emplacements,
      pret,
      // Les boutons sont montés dès l'arrivée (sous un voile tant que la case n'est pas cochée) : on sait tout de suite si l'appareil en a.
      sansPortefeuille: !portefeuillesLa,
      confirmer,
      ecouter: (f) => {
        ecouteur.current = f
      },
      permettrePortefeuilles: setPermis,
    }),
    [confirmer, emplacements, pret, portefeuillesLa],
  )
  const poser = useCallback((c: Paiement["confirmer"]) => {
    confirmerRef.current = c
  }, [])
  const signaler = useCallback((r: ResultatPaiement) => ecouteur.current?.(r), [])
  return { paiement, portefeuilles, champs, poser, signaler, permis, marquerPret: () => setPret(true), marquerPortefeuilles: setPortefeuillesLa }
}

function Elements({ cadre, apres }: { cadre: Cadre; apres?: (id: string) => Promise<ResultatPaiement> }) {
  const r = useCheckoutElements()
  const checkout = r.type === "success" ? r.checkout : null
  const { poser, portefeuilles, champs, signaler, permis, marquerPret, marquerPortefeuilles } = cadre
  const permisRef = useRef(permis)
  useEffect(() => {
    permisRef.current = permis
  }, [permis])
  const fin = useCallback(
    async (res: Awaited<ReturnType<NonNullable<typeof checkout>["confirm"]>>): Promise<ResultatPaiement> => {
      if (res.type !== "success") return { ok: false, message: res.error.message }
      return apres ? apres(res.session.id) : { ok: true }
    },
    [apres],
  )
  useEffect(() => {
    if (checkout) poser(async () => fin(await checkout.confirm({ redirect: "if_required" })))
  }, [checkout, poser, fin])
  const enErreur = r.type === "error"
  useEffect(() => {
    if (enErreur) marquerPret()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- marquerPret change à chaque rendu et pose toujours le même état
  }, [enErreur])
  if (r.type === "error") return champs ? createPortal(<p role="alert" className="pa-msg">{r.error.message}</p>, champs) : null
  if (!checkout) return null
  return (
    <>
      {/* Dans ce mode, l'élément n'a pas d'événement `click` (types du SDK 7.0.1, 05/11) : une case ne peut pas retenir un portefeuille
          après coup. Avant (étude v2, 5.2) : les boutons n'apparaissaient qu'une fois la case cochée, et leur place restait vide sur un
          appareil sans portefeuille (capture 02 du 09/11). Option (a) tranchée par Jarvis : montés dès l'arrivée sous un voile inerte
          (`inert`, aucun clic ni focus), levé quand les cases sont cochées ; sans portefeuille, leur place se referme. */}
      {portefeuilles
        ? createPortal(
            <div inert={!permis} aria-hidden={!permis} data-voile={permis ? "non" : "oui"} style={{ pointerEvents: permis ? undefined : "none", opacity: permis ? 1 : 0.45, transition: "opacity 200ms ease" }}>
            <ExpressCheckoutElement
              options={{ buttonHeight: 50, buttonTheme: { applePay: "black", googlePay: "black" }, buttonType: { applePay: "plain", googlePay: "plain" }, paymentMethodOrder: ["apple_pay", "google_pay"], layout: { maxColumns: 2, maxRows: 1 }, paymentMethods: { applePay: "auto", googlePay: "auto", link: "never", paypal: "never", klarna: "never", amazonPay: "never" } }}
              onReady={({ availablePaymentMethods }) => marquerPortefeuilles(!!availablePaymentMethods)}
              onConfirm={async (evenement) => {
                // Garde en plus du voile : sans les cases, aucun portefeuille ne se confirme.
                if (!permisRef.current) {
                  evenement.paymentFailed({ reason: "fail" })
                  signaler({ ok: false, message: "Cochez d'abord la case des conditions de vente." })
                  return
                }
                signaler(await fin(await checkout.confirm({ expressCheckoutConfirmEvent: evenement, redirect: "if_required" })))
              }}
            />
            </div>,
            portefeuilles,
          )
        : null}
      {champs ? createPortal(<PaymentElement onReady={marquerPret} options={{ layout: "tabs", wallets: { applePay: "never", googlePay: "never", link: "never" }, fields: { billingDetails: { address: { country: "auto" } } } }} />, champs) : null}
    </>
  )
}

/** Le fournisseur de Stripe, à côté de la scène : les éléments y entrent par des portails. */
export function StripeCadre({ clientSecret, clePublique, cadre, apres }: { clientSecret: string; clePublique: string; cadre: Cadre; apres?: (id: string) => Promise<ResultatPaiement> }) {
  const stripe = useMemo(() => loadStripe(clePublique, { locale: "fr" }), [clePublique])
  const options = useMemo(() => {
    const origine = typeof window === "undefined" ? "" : window.location.origin
    return { clientSecret, elementsOptions: { appearance: APPARENCE, loader: "never" as const, fonts: ["400", "600"].map((weight) => ({ family: POLICE, src: `url(${origine}${FICHIER_POLICE})`, weight })) } }
  }, [clientSecret])
  return (
    <CheckoutElementsProvider stripe={stripe} options={options}>
      <Elements cadre={cadre} apres={apres} />
    </CheckoutElementsProvider>
  )
}

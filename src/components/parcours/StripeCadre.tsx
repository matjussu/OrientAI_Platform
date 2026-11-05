"use client"

import { CheckoutElementsProvider, ExpressCheckoutElement, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout"
import type { Appearance } from "@stripe/stripe-js"
import { loadStripe } from "@stripe/stripe-js"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

export type ResultatPaiement = { ok: true } | { ok: false; message: string }

export type Paiement = {
  emplacements: { portefeuilles: (el: HTMLElement | null) => void; champs: (el: HTMLElement | null) => void }
  confirmer: () => Promise<ResultatPaiement>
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
    gridRowSpacing: "8px",
    gridColumnSpacing: "8px",
  },
  rules: {
    ".Input": { border: "1px solid rgba(20,53,42,.3)", boxShadow: "none", padding: "10px 14px" },
    ".Input:focus": { border: "1.5px solid #14352A", boxShadow: "none" },
    ".Input--invalid": { border: "1.5px solid #B92E12", boxShadow: "none" },
  },
}

function Elements({ portefeuilles, champs, poser, onExpress }: { portefeuilles: HTMLElement | null; champs: HTMLElement | null; poser: (c: Paiement["confirmer"]) => void; onExpress?: (etat: { wallets: number }) => void }) {
  const r = useCheckoutElements()
  const checkout = r.type === "success" ? r.checkout : null
  useEffect(() => {
    if (!checkout) return
    poser(async () => {
      const res = await checkout.confirm({ redirect: "if_required" })
      return res.type === "success" ? { ok: true } : { ok: false, message: res.error.message }
    })
  }, [checkout, poser])
  if (r.type === "error") return champs ? createPortal(<p role="alert" className="pa-echec-texte">{r.error.message}</p>, champs) : null
  if (!checkout) return null
  return (
    <>
      {portefeuilles
        ? createPortal(
            <ExpressCheckoutElement
              options={{ buttonHeight: 50, buttonTheme: { applePay: "black", googlePay: "black" }, buttonType: { applePay: "plain", googlePay: "plain" }, paymentMethodOrder: ["apple_pay", "google_pay"], layout: { maxColumns: 2, maxRows: 1 }, paymentMethods: { applePay: "auto", googlePay: "auto", link: "never", paypal: "never", klarna: "never", amazonPay: "never" } }}
              onReady={(e) => onExpress?.({ wallets: Object.values(e.availablePaymentMethods ?? {}).filter(Boolean).length })}
              onConfirm={async (evenement) => {
                await checkout.confirm({ expressCheckoutConfirmEvent: evenement, redirect: "if_required" })
              }}
            />,
            portefeuilles,
          )
        : null}
      {champs ? createPortal(<PaymentElement options={{ layout: "tabs", wallets: { applePay: "never", googlePay: "never", link: "never" }, fields: { billingDetails: { address: { country: "auto" } } } }} />, champs) : null}
    </>
  )
}

/** Enveloppe : les éléments de Stripe vivent dans la scène par des portails, pour que changer d'étape ne remonte jamais la scène. */
export function StripeCadre({ clientSecret, clePublique, enfant, onExpress }: { clientSecret: string; clePublique: string; enfant: (p: Paiement) => ReactNode; onExpress?: (etat: { wallets: number }) => void }) {
  const [portefeuilles, setPortefeuilles] = useState<HTMLElement | null>(null)
  const [champs, setChamps] = useState<HTMLElement | null>(null)
  const confirmerRef = useRef<Paiement["confirmer"] | null>(null)
  const stripe = useMemo(() => loadStripe(clePublique, { locale: "fr" }), [clePublique])
  const confirmer = useCallback<Paiement["confirmer"]>(
    () => (confirmerRef.current ? confirmerRef.current() : Promise.resolve({ ok: false, message: "Le paiement n'est pas encore prêt. Réessayez dans un instant." })),
    [],
  )
  const paiement = useMemo<Paiement>(() => ({ emplacements: { portefeuilles: setPortefeuilles, champs: setChamps }, confirmer }), [confirmer])
  const options = useMemo(() => {
    const origine = typeof window === "undefined" ? "" : window.location.origin
    return { clientSecret, elementsOptions: { appearance: APPARENCE, loader: "auto" as const, fonts: ["400", "600"].map((weight) => ({ family: POLICE, src: `url(${origine}${FICHIER_POLICE})`, weight })) } }
  }, [clientSecret])
  const poser = useMemo(() => (c: Paiement["confirmer"]) => { confirmerRef.current = c }, [])
  return (
    <CheckoutElementsProvider stripe={stripe} options={options}>
      {enfant(paiement)}
      <Elements portefeuilles={portefeuilles} champs={champs} poser={poser} onExpress={onExpress} />
    </CheckoutElementsProvider>
  )
}

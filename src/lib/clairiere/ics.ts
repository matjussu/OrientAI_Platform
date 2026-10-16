/**
 * Fichier d'agenda (.ics) d'un rendez-vous : « Ajouter à mon agenda » (écran 8.5). Repris de la génération de
 * fb1ca08 (BookingConfirmation.tsx:37-65, 122), sans le faux domaine en .gouv.fr de son identifiant.
 * Heure locale du navigateur convertie en UTC (DTSTART en Z), échappement RFC 5545 du texte.
 */
const echapper = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n")
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")

export interface Evenement {
  debut: Date
  dureeMinutes: number
  titre: string
  description: string
  lieu: string
  uid: string
}

export function construireIcs(e: Evenement, maintenant = new Date()): string {
  const fin = new Date(e.debut.getTime() + e.dureeMinutes * 60_000)
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Clairiere//Rendez-vous//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${utc(maintenant)}`,
    `DTSTART:${utc(e.debut)}`,
    `DTEND:${utc(fin)}`,
    `SUMMARY:${echapper(e.titre)}`,
    `DESCRIPTION:${echapper(e.description)}`,
    `LOCATION:${echapper(e.lieu)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n")
}

export function telechargerIcs(nom: string, contenu: string): void {
  const url = URL.createObjectURL(new Blob([contenu], { type: "text/calendar;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = nom
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

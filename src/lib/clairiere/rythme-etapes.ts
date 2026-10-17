/**
 * Rythme des étapes de Claire (ordre Jarvis 2026-10-17-1610 ; jetons RYTHME de mouvement.ts). Les étapes du moteur
 * arrivent d'un bloc (étape et fin ensemble, plusieurs outils dans la même trame) ; elles sont montrées une par une,
 * chacune au moins `pas` à l'écran avant la suivante. La fin d'une étape (« 10 formations trouvées ») suit l'étape :
 * reçue avant qu'elle soit montrée, elle arrive avec elle.
 *
 * `vider()` : la réponse est là. Le pas passe à `pasPresse` pour ce qui reste, et la promesse se résout quand la
 * dernière étape a été vue au moins ce temps-là (tout de suite si elle est à l'écran depuis plus longtemps, le cas
 * ordinaire : l'écriture de la réponse prend plusieurs secondes après les derniers outils). `arreter()` vide la file
 * d'un coup (arrêt de l'élève, panne, page quittée).
 */
export interface EtapeRythmee {
  n: number
  fin: string | null
}

export interface OptionsRythme {
  pas: number
  pasPresse: number
  /** Montre la liste des étapes visibles (état React). */
  poser: (montrees: number) => void
  maintenant?: () => number
  minuterie?: (f: () => void, ms: number) => unknown
  annuler?: (id: unknown) => void
}

export class RythmeEtapes<T extends EtapeRythmee> {
  readonly recues: T[] = []
  private montrees = 0
  private derniere: number
  private presse = false
  private id: unknown = null
  private attente: (() => void) | null = null
  private readonly o: Required<OptionsRythme>

  constructor(o: OptionsRythme) {
    this.o = {
      maintenant: () => performance.now(),
      minuterie: (f, ms) => setTimeout(f, ms),
      annuler: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
      ...o,
    }
    // Départ du tour : la ligne « Claire lit votre question » compte comme la première étape montrée.
    this.derniere = this.o.maintenant()
  }

  get visibles(): T[] {
    return this.recues.slice(0, this.montrees)
  }

  private get pas() {
    return this.presse ? this.o.pasPresse : this.o.pas
  }

  ajouter(e: T) {
    this.recues.push(e)
    this.avancer()
  }

  /** Fin d'une étape : remplace l'entrée reçue ; montrée tout de suite si l'étape l'est déjà. */
  finir(n: number, fin: string | null) {
    const i = this.recues.findIndex((x) => x.n === n)
    if (i < 0) return
    this.recues[i] = { ...this.recues[i], fin }
    if (i < this.montrees) this.o.poser(this.montrees)
  }

  vider(): Promise<void> {
    this.presse = true
    return new Promise((r) => {
      this.attente = r
      this.avancer()
    })
  }

  arreter() {
    if (this.id !== null) this.o.annuler(this.id)
    this.id = null
    this.presse = true
    if (this.montrees !== this.recues.length) {
      this.montrees = this.recues.length
      this.o.poser(this.montrees)
    }
    this.resoudre()
  }

  private resoudre() {
    const a = this.attente
    this.attente = null
    a?.()
  }

  private avancer() {
    if (this.id !== null) this.o.annuler(this.id)
    this.id = null
    const ecoule = this.o.maintenant() - this.derniere
    if (ecoule >= this.pas) {
      if (this.montrees < this.recues.length) {
        this.montrees++
        this.derniere = this.o.maintenant()
        this.o.poser(this.montrees)
      } else if (this.attente) {
        this.resoudre()
        return
      }
    }
    if (this.montrees < this.recues.length || this.attente) {
      this.id = this.o.minuterie(() => {
        this.id = null
        this.avancer()
      }, Math.max(0, this.pas - (this.o.maintenant() - this.derniere)))
    }
  }
}

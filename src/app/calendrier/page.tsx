import { permanentRedirect } from "next/navigation"

/** /calendrier est remplacé par /echeances (refonte Clairière, lot 3) : les anciens liens et favoris y mènent. */
export default function CalendrierPage() {
  permanentRedirect("/echeances")
}

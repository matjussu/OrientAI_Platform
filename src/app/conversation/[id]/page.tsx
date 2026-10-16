import type { Metadata } from "next"

import { PageConversation } from "./page-conversation"

export const metadata: Metadata = {
  title: "Conversation - Clairière",
  description: "Votre conversation avec Claire, gardée sur cet appareil.",
}

export default function ConversationPage() {
  return <PageConversation />
}

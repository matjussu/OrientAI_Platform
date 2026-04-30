import { AppShell } from "@/components/app-shell/AppShell"

export default function HomePage() {
  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Story 1 livrée
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          AppShell prêt — sidebar, top bar et contenu principal alignés.
        </h1>
        <p className="text-base text-muted-foreground">
          Story 2 ajoutera l&apos;empty state, les chips de suggestions et le MessageInput
          sticky en bas.
        </p>
      </div>
    </AppShell>
  )
}

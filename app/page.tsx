import { Game } from "@/components/Game";

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-cobalt-grid flex flex-col items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
      <main className="w-full max-w-[980px]">
        <Game />
      </main>
      <footer className="mt-5 text-center text-xs sm:text-sm text-white/80">
        Sprite dari PokéAPI. Pokémon © Nintendo/Game Freak.
      </footer>
    </div>
  );
}

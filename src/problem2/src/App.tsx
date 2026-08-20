import { AuroraAmbience } from "@/components/aurora-ambience";
import { SwapForm } from "@/components/swap/swap-form";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";

export default function App() {
  return (
    <ThemeProvider>
      <AuroraAmbience />
      <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-5 px-4 py-10">
        <header className="flex items-center justify-end">
          <ThemeToggle />
        </header>

        <main>
          <SwapForm />
        </main>
      </div>
    </ThemeProvider>
  );
}

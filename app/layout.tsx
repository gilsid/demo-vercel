import type { Metadata } from "next";
import { Pixelify_Sans, Rubik } from "next/font/google";
import "./globals.css";

const pixelifySans = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-pixelify",
});

const rubik = Rubik({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-rubik",
});

export const metadata: Metadata = {
  title: "Tebak Pokémon",
  description:
    "Game tebak siluet Pokémon Generasi 1 dengan sprite 2D klasik. Dibangun dengan Next.js untuk demo deploy ke Vercel.",
  openGraph: {
    title: "Tebak Pokémon",
    description:
      "Siapa Pokémon ini? Tebak siluet 151 Pokémon Generasi 1 dengan sprite 2D klasik.",
    locale: "id_ID",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${pixelifySans.variable} ${rubik.variable}`}
    >
      <body className="font-sans antialiased bg-cobalt text-ink overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}

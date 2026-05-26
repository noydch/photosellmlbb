import type { Metadata } from "next";
import { Noto_Sans_Lao, Kanit } from "next/font/google";
import "./globals.css";

const kanit = Kanit({
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-kanit",
  subsets: ["thai", "latin"],
});

const notoSansLao = Noto_Sans_Lao({
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-noto-lao",
  subsets: ["lao", "latin"],
});

export const metadata: Metadata = {
  title: "MLBB Heroes & Skins",
  description: "A beautiful directory of Mobile Legends: Bang Bang heroes and skins.",
};

import { Navbar } from "@/components/navbar";
import { LanguageProvider } from "@/components/LanguageProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${kanit.variable} ${notoSansLao.variable} h-full antialiased dark`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col relative bg-background font-sans text-foreground" style={{ fontFamily: "var(--font-noto-lao), var(--font-kanit), sans-serif" }}>
        <LanguageProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
        </LanguageProvider>
      </body>
    </html>
  );
}

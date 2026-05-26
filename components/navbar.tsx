"use client";

import Link from "next/link";
import { Ghost } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { Language } from "@/lib/translations";

export function Navbar() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-[1600px] items-center px-4 mx-auto justify-between">
        
        {/* Left: Logo */}
        <div className="flex items-center space-x-2 w-[200px]">
          <Link href="/" className="flex items-center space-x-2">
            <Ghost className="h-6 w-6 text-primary" />
            <span className="hidden font-bold sm:inline-block text-lg">
              MLBB Directory
            </span>
          </Link>
        </div>

        {/* Center: Menus */}
        <nav className="hidden md:flex items-center space-x-6">
          <Link
            href="/"
            className="text-sm font-medium text-foreground/80 transition-colors hover:text-amber-400"
          >
            หน้าแรก
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-foreground/80 transition-colors hover:text-amber-400"
          >
            สกินทั้งหมด
          </Link>
          <Link
            href="/poster"
            className="text-sm font-medium text-amber-400 transition-colors hover:text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"
          >
            {t("posterBuilder")}
          </Link>
          <Link
            href="/contact"
            className="text-sm font-medium text-foreground/80 transition-colors hover:text-amber-400"
          >
            ติดต่อ
          </Link>
          <Link
            href="/donate"
            className="text-sm font-medium text-foreground/80 transition-colors hover:text-amber-400"
          >
            Donate
          </Link>
        </nav>

        {/* Right: Language Switcher */}
        <div className="flex items-center justify-end space-x-2 w-[200px]">
          <div className="flex items-center bg-black/40 border border-white/10 rounded-full px-1 py-1">
            <button 
              onClick={() => setLanguage("TH")}
              className={`px-3 py-1 rounded-full text-xs font-medium transition ${language === "TH" ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}
            >
              TH
            </button>
            <button 
              onClick={() => setLanguage("LA")}
              className={`px-3 py-1 rounded-full text-xs font-medium transition ${language === "LA" ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}
            >
              LA
            </button>
            <button 
              onClick={() => setLanguage("EN")}
              className={`px-3 py-1 rounded-full text-xs font-medium transition ${language === "EN" ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}
            >
              EN
            </button>
          </div>
        </div>
        
      </div>
    </header>
  );
}

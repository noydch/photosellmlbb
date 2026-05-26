"use client";

import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, Check, Heart, ArrowLeft } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function DonatePage() {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const accountNumber = "0221204459162";
  const accountName = "SAYSAMONE DONGCHAN MR";

  const handleCopy = () => {
    navigator.clipboard.writeText(accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-[calc(100vh-64px)] relative">
      
      {/* Decorative background elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500/20 rounded-full blur-[100px] -z-10 pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[100px] -z-10 pointer-events-none" />

      <Link href="/" className="self-start mb-8 text-muted-foreground hover:text-white flex items-center transition">
        <ArrowLeft className="w-4 h-4 mr-2" />
        {t("backToHome")}
      </Link>

      <div className="max-w-md w-full animate-in fade-in slide-in-from-bottom-8 duration-700">
        <Card className="border-white/10 bg-card/60 backdrop-blur-xl shadow-2xl overflow-hidden">
          <div className="h-2 w-full bg-gradient-to-r from-amber-400 via-orange-500 to-red-500" />
          
          <CardHeader className="text-center pb-2">
            <div className="mx-auto bg-amber-500/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
              <Heart className="w-8 h-8 text-amber-500 animate-pulse" />
            </div>
            <CardTitle className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-br from-white to-white/60">
              {t("donate")}
            </CardTitle>
            <CardDescription className="text-base mt-2">
              {t("donateDesc")}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-8 pt-6">
            
            {/* QR Code Section */}
            <div className="flex justify-center">
              <div className="bg-white p-4 rounded-2xl shadow-inner transform transition-transform hover:scale-105 duration-300">
                <div className="relative w-48 h-48 sm:w-56 sm:h-56">
                  {/* Assuming image is placed in public/my_qr.png */}
                  <Image 
                    src="/my_qr.png" 
                    alt="Donation QR Code" 
                    fill 
                    className="object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Account Details */}
            <div className="bg-black/40 rounded-xl p-5 border border-white/5 space-y-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">{t("accountName")}</p>
                <p className="font-medium text-lg tracking-wide text-white">{accountName}</p>
              </div>
              
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">{t("accountNumber")}</p>
                <div className="flex items-center justify-between gap-4">
                  <p className="font-mono text-xl tracking-widest text-amber-400 font-semibold">
                    {accountNumber}
                  </p>
                  <Button 
                    size="icon" 
                    variant="secondary" 
                    className="shrink-0 h-10 w-10 bg-white/10 hover:bg-white/20 transition-all text-white border-none"
                    onClick={handleCopy}
                    title="Copy Account Number"
                  >
                    {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>

            {copied && (
              <p className="text-green-400 text-sm text-center font-medium animate-in slide-in-from-bottom-2">
                {t("copySuccess")}
              </p>
            )}

          </CardContent>
        </Card>
      </div>
    </div>
  );
}

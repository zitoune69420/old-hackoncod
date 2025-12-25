import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme";
import { IntlProviderWrapper } from "@/components/providers/intl-provider-wrapper";
import { LanguageDetectionDialog } from "@/components/client/blocks/language-detection-dialog";
import { ChatbotWrapper } from "@/components/server/blocks/chatbot-wrapper";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Hack on COD",
  description: "Hack on COD - La meilleure plateforme de cheats pour Call of Duty",
  keywords: [
    "call of duty", "cod", "cod hacks", "cod cheats", "cod aimbot", "cod wallhack", "cod esp", 
    "undetected cod cheats", "warzone hack", "warzone cheats", "modern warfare hack", "black ops hack",
    "bo1", "bo2", "bo3", "bo4", "bo5", "bo6", "bocw", "black ops 6", "black ops cold war", 
    "blackops1", "blackops2", "blackops3", "blackops4", "blackops5", "blackops6", "blackopscoldwar",
    "unlock all weapons cod", "unlock all camos cod", "unlock tool cod", "free cod cheat", 
    "safe cod hacks", "multiplayer", "zombies", "campaign", "cheat injector", "cod mod menu",
    "modding tools cod", "cod game mods", "cheat download cod", "silent aimbot", "zoomhack", 
    "cod forum hacks", "cod unlock tool", "free warzone hacks", "cod charms", "aimbot 2025", 
    "cod unlock all 2025", "download mod menu cod"
  ],
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Hack on COD | Free COD Hacks, Aimbots & Unlock Tools (2025)",
    description: "Top-tier cheats for Warzone & Black Ops – undetected, free and safe. Download now!",
    url: "https://hackoncod.com",
    siteName: "Hack on COD",
    images: [
      {
        url: "https://i.imgur.com/Uf4wFTq.png",
        width: 1200,
        height: 630,
        alt: "Hack on COD",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hack on COD | Free COD Hacks, Aimbots & Unlock Tools (2025)",
    description: "Download top-tier COD cheats, unlock all camos & weapons, and stay undetected in Warzone, Black Ops, and more.",
    images: "https://i.imgur.com/Uf4wFTq.png",
  },
  robots: {
    index: true,
    follow: true,
    nocache: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  viewport: "width=device-width, initial-scale=1.0",
  themeColor: "#262626",
  authors: [
    { name: "Hack on COD", url: "https://hackoncod.com" }
  ],
  category: "Gaming",
  creator: "Hack on COD",
  applicationName: "Hack on COD",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  // Gérer la locale
                  function getCookie(name) {
                    const value = "; " + document.cookie;
                    const parts = value.split("; " + name + "=");
                    if (parts.length === 2) return parts.pop().split(";").shift();
                  }
                  const savedLocale = getCookie('locale');
                  const validLocales = ['fr', 'en'];
                  const locale = validLocales.includes(savedLocale) ? savedLocale : 'fr';
                  if (!savedLocale) {
                    document.cookie = 'locale=' + locale + '; path=/; max-age=31536000; SameSite=Lax';
                  }
                  document.documentElement.setAttribute('lang', locale);
                  
                  // Gérer le thème de couleur
                  const savedColor = localStorage.getItem('color-theme');
                  const validColorThemes = ['blue', 'green', 'purple', 'red', 'orange', 'pink', 'cyan'];
                  let colorTheme = validColorThemes.includes(savedColor) ? savedColor : 'purple';
                  if (!savedColor) {
                    localStorage.setItem('color-theme', colorTheme);
                  }
                  document.documentElement.classList.add('theme-' + colorTheme);
                  
                  // Gérer la variante de fond
                  const savedBg = localStorage.getItem('background-variant');
                  const validBgVariants = ['default', 'dark', 'darker', 'darkest', 'amoled', 'light', 'lighter'];
                  let bgVariant = validBgVariants.includes(savedBg) ? savedBg : 'darker';
                  if (!savedBg) {
                    localStorage.setItem('background-variant', bgVariant);
                  }
                  if (bgVariant !== 'default') {
                    document.documentElement.classList.add('bg-variant-' + bgVariant);
                  }
                } catch (e) {
                  document.documentElement.classList.add('theme-purple');
                  document.documentElement.setAttribute('lang', 'fr');
                }
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <IntlProviderWrapper>
            {children}
            <LanguageDetectionDialog />
            <ChatbotWrapper />
          </IntlProviderWrapper>
        </ThemeProvider>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Fraunces, Shippori_Mincho, Sora } from "next/font/google";
import "@/app/globals.css";
import "./space.css";
import { ThemeProvider } from "@/components/theme-provider";
import { LangPromise, langFilter } from "@/dictionaries/dictionaries";

const spaceUi = Sora({
  variable: "--font-space-ui",
  subsets: ["latin"],
});

const spaceDisplay = Fraunces({
  variable: "--font-space-display",
  subsets: ["latin"],
});

const mincho = Shippori_Mincho({
  variable: "--font-mincho",
  weight: "500",
  preload: false,
  adjustFontFallback: false,
});

export async function generateMetadata({
  params,
}: {
  params: LangPromise;
}): Promise<Metadata> {
  const lang = langFilter((await params).lang);
  const isJa = lang === "ja";
  return {
    metadataBase: new URL("https://mk-mokumoku.fyi"),
    title: "mk-mokumoku",
    description: isJa
      ? "mk-mokumoku のポートフォリオ"
      : "Portfolio of mk-mokumoku",
    keywords: [
      "mk-mokumoku",
      "portfolio",
      "Next.js",
      "Web development",
      "ポートフォリオ",
    ],
    openGraph: {
      images: "/space/moonlit-valley.webp",
      locale: isJa ? "ja_JP" : "en_US",
    },
  };
}

export default async function RootLayout({
  children,
  header,
  params,
}: Readonly<{
  children: React.ReactNode;
  header: React.ReactNode;
  params: LangPromise;
}>) {
  const lang = langFilter((await params).lang);
  return (
    <html lang={lang} suppressHydrationWarning>
      <body
        className={`${spaceUi.variable} ${spaceDisplay.variable} ${mincho.variable} antialiased space-body`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          forcedTheme="dark"
          disableTransitionOnChange
        >
          {/* The portfolio header lives in SpaceShell. */}
          <div className="hidden" aria-hidden>
            {header}
          </div>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

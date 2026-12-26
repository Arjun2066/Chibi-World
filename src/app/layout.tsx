import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "readme-chibi — Animated SVG Chibis for GitHub READMEs",
  description:
    "Generate customizable, CSS-animated SVG chibi characters sitting on a ledge and swinging their legs for your GitHub profile README.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#090d16] font-sans text-[#e6edf3] selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}

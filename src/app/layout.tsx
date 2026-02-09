import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ContentOpt - Content Performance Platform",
  description: "Monitor content performance and generate AI-powered optimization recommendations",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

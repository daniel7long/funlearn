import type { Metadata } from "next";
import "./globals.css";
import "./scenes.css";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "FunLearn – learn English, Maths & Science by playing",
  description: "Escape a haunted room or hunt for treasure by answering questions. English, Mathematics and Science games with PDF progress reports.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <main>
          <div className="wrap">{children}</div>
        </main>
      </body>
    </html>
  );
}

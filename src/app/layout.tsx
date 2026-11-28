import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "FunLearn – learn English, Maths & Science by playing",
  description: "Answer questions to survive, build and explore. English, Mathematics and Science games with PDF progress reports.",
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

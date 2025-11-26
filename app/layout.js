import "./globals.css";
import { Oxanium } from "next/font/google";

const oxanium = Oxanium({
  subsets: ["latin"],
  weight: ["300", "400", "600"]
});

export const metadata = {
  title: "NFT Football Game",
  description: "Simple NFT Football Blockchain Game Mock"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={oxanium.className}>{children}</body>
    </html>
  );
}

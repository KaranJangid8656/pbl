import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title:"Mantra4Change Program Intelligence",
  description:"School implementation insights and evidence-backed grant reporting"
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}

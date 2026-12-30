import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title:"Mantra4Change Program Intelligence",
  description:"School implementation insights and evidence-backed grant reporting"
};
const themeBootstrap = `(function(){try{var t=localStorage.getItem("m4c-theme");document.documentElement.dataset.theme=t==="dark"||t==="light"?t:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(e){document.documentElement.dataset.theme="light"}})();`;
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeBootstrap}}/></head><body>{children}</body></html>;
}

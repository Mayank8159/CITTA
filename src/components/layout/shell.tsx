"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, Settings2 } from "lucide-react";
import { siteName } from "@/lib/brand";
import { useCitta } from "@/store/citta-store";
import { Drawer } from "@/components/ui/primitives";

export const navigation = [
  ["Overview", "/"], ["Chat", "/chat"], ["Mind Lab", "/mind"], ["Architecture", "/architecture"],
  ["Emotions", "/emotions"], ["Memory", "/memory"], ["Learning", "/learning"], ["Research", "/research"],
] as const;

const tabletRoutes = new Set<string>(["/", "/chat", "/mind", "/emotions"]);

export function Brand() {
  return <Link href="/" className="brand">
    <span className="brand-mark" aria-hidden="true"/><span lang="sa-Deva">{siteName}</span><span className="sr-only"> home</span>
  </Link>;
}
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const error=useCitta(s=>s.error);
  const theme = useCitta((s) => s.settings.theme);
  const reduced = useCitta((s) => s.settings.reducedMotion);
  useEffect(() => {
    if(hydrated && (path==="/mind" || path==="/emotions")) useCitta.getState().initLab();
  },[path,hydrated]);
  useEffect(() => {
    let live = true;
    void Promise.resolve(useCitta.persist.rehydrate()).then(()=>{
      if(!live) return;
      useCitta.getState().init();
      setHydrated(true);
    });
    return () => { live=false; };
  }, []);
  useEffect(() => {
    if (!hydrated || path!=="/chat") return;
    const offline = () => useCitta.setState({status:"Offline"});
    const check = () => {
      if (!document.hidden && navigator.onLine) void useCitta.getState().checkConnection();
    };
    if (navigator.onLine) check();
    else offline();
    const timer = window.setInterval(check, 60000);
    window.addEventListener("online",check);
    window.addEventListener("offline",offline);
    document.addEventListener("visibilitychange",check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online",check);
      window.removeEventListener("offline",offline);
      document.removeEventListener("visibilitychange",check);
    };
  }, [hydrated,path]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.motion = reduced ? "reduced" : "full";
  }, [theme, reduced]);
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="topbar"><div className="topbar-inner">
      <Brand/>
      <nav className="desktop-nav" aria-label="Main navigation">
        {navigation.map(([label, href]) => <Link key={href} href={href} className={tabletRoutes.has(href) ? "tablet-link" : undefined} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
      </nav>
      <div className="header-actions">
        <Link className="icon-button" href="/settings" aria-label="Settings" aria-current={path === "/settings" ? "page" : undefined}><Settings2 size={17}/></Link>
        <Link className="button small header-cta" href="/chat" aria-current={path === "/chat" ? "page" : undefined}>
          <span className="header-cta-full">Open workspace</span><span className="header-cta-short">Chat</span><ArrowUpRight size={14}/>
        </Link>
        <div className="mobile-nav"><Drawer title="Navigation" open={menuOpen} onOpenChange={setMenuOpen} trigger={<button className="icon-button" aria-label="Open navigation"><Menu size={21}/></button>}>
          <nav className="drawer-nav" aria-label="Mobile navigation">{navigation.map(([label, href]) => <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={path === href ? "page" : undefined}>{label}</Link>)}<Link href="/settings" onClick={() => setMenuOpen(false)}>Settings</Link></nav>
        </Drawer></div>
      </div>
    </div></header>
    <main id="main">{path!=="/chat" && error && <p role="alert" className="rose">{error}</p>}{children}</main>
  </>;
}

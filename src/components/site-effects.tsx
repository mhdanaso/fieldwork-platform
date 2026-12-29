"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";

export function SiteEffects() {
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        setShowTop(window.scrollY > 720);
        if (!CSS.supports("animation-timeline: scroll()")) {
          const range = document.documentElement.scrollHeight - window.innerHeight;
          document.documentElement.style.setProperty("--page-progress", String(range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0));
        }
        frame = 0;
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Set<Animation>();
    let observer: IntersectionObserver | undefined;
    const stop = () => { observer?.disconnect(); animations.forEach(animation => animation.cancel()); animations.clear(); };
    const start = () => {
      stop();
      if (preference.matches || !("IntersectionObserver" in window)) return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer?.unobserve(entry.target);
          if (typeof entry.target.animate !== "function") continue;
          const targets = entry.target.hasAttribute("data-stagger") ? [...entry.target.children] : [entry.target];
          targets.forEach((target, index) => {
            const animation = target.animate([
              { opacity: 0.25, transform: "translateY(12px)" },
              { opacity: 1, transform: "translateY(0)" }
            ], { duration: 480, delay: Math.min(index * 65, 260), easing: "cubic-bezier(.2,.75,.25,1)" });
            animations.add(animation);
            animation.finished.then(() => animations.delete(animation)).catch(() => animations.delete(animation));
          });
        }
      }, { threshold: 0.12 });
      document.querySelectorAll("[data-reveal], [data-stagger]").forEach(element => observer?.observe(element));
    };
    const frame = requestAnimationFrame(start);
    preference.addEventListener("change", start);
    return () => { cancelAnimationFrame(frame); preference.removeEventListener("change", start); stop(); };
  }, [pathname]);

  return <><div className="scroll-progress" aria-hidden="true" /><button type="button" className={`back-to-top ${showTop ? "is-visible" : ""}`} aria-label="Back to top" tabIndex={showTop ? 0 : -1} aria-hidden={!showTop} onClick={() => {
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    document.querySelector<HTMLAnchorElement>(".site-header .logo")?.focus({ preventScroll: true });
  }}><ArrowUp size={19} aria-hidden="true" /></button></>;
}

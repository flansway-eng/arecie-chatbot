"use client";

import { useEffect } from "react";
import { sbBrowser } from "@/lib/renouvellement/client";

// Gabarit fixe de l'interface ; le contenu est rendu par le moteur (components/renouvellement/engine.js).
const SHELL = "<header class=\"top\" id=\"top\"><div class=\"brand\"><div class=\"bl\"><span class=\"logos\" id=\"logos\"></span><div><b>Renouvellement ASMAR 2027</b><small>Toujours à vos côtés</small></div></div><div class=\"chips\" id=\"chips\"></div></div><nav class=\"tabs\" id=\"tabs\" aria-label=\"Rôles\"></nav></header>\n<nav class=\"subnav\" id=\"subnav\" aria-label=\"Rubriques\"></nav>\n<div class=\"banner\" id=\"banner\"></div>\n\n<main id=\"main\"><p>Chargement…</p></main>\n<footer class=\"foot\">Besoin d’aide ? <a href=\"/\">Assistant ARECIE · arecie-asmar.com</a> · Urgence médicale (SAMU) : 185 ou +225 27 22 44 53 53 / +225 27 22 44 94 09</footer>\n\n<div id=\"modal\"></div><div id=\"toast\" role=\"status\"></div><div id=\"busy\"></div>";

export function RenouvellementApp() {
  useEffect(() => {
    const sb = sbBrowser();
    const main = document.getElementById("main");
    if (!sb) {
      if (main) main.innerHTML = '<div class="note ko">Configuration incomplète : renseignez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY.</div>';
      return;
    }
    import("./engine").then((m) => m.mount(sb));
  }, []);
  return <div className="rnv" dangerouslySetInnerHTML={{ __html: SHELL }} />;
}

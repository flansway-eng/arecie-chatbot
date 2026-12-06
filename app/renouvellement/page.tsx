import type { Metadata, Viewport } from "next";
import { RenouvellementApp } from "@/components/renouvellement/RenouvellementApp";
import "./renouvellement.css";

export const metadata: Metadata = {
  title: "Renouvellement ASMAR 2027 · ARECIE",
  description: "Dépôt, suivi et contrôle des dossiers de renouvellement de la couverture santé ASMAR 2027 (ARECIE · Mutuelle Mu2S).",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RenouvellementPage() {
  return <RenouvellementApp />;
}

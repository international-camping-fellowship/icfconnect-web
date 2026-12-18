import { NextStudio } from "next-sanity/studio";
import config from "@/sanity/config";
import { sanityConfigured } from "@/sanity/env";

export function generateStaticParams() {
  return [{ tool: [] }];
}

export default function StudioPage() {
  if (!sanityConfigured) {
    return (
      <main style={{ fontFamily: "system-ui", padding: 48, maxWidth: 640 }}>
        <h1>Panel editorial de la ICF</h1>
        <p>Falta conectar el proyecto de Sanity (variable NEXT_PUBLIC_SANITY_PROJECT_ID en Vercel). Ver docs/cms.md.</p>
      </main>
    );
  }
  return <NextStudio config={config} />;
}

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
];

const STRINGS = {
  en: {
    "nav.how": "How it works", "nav.palettes": "Palettes", "nav.pricing": "Pricing",
    "nav.start": "Start analysis", "nav.account": "My account",
    "hero.eyebrow": "AI Personal Color Analysis",
    "hero.title": "Discover the colors that", "hero.title.em": "make you glow",
    "hero.sub": "Upload a few photos and our AI reads your undertone and overtone to place you in one of the 22 seasonal palettes — complete with makeup, metals, and hair color made for you.",
    "hero.cta": "Analyze my colors", "hero.cta2": "See the package",
    "hero.note": "Private · Photos never stored · Results in seconds",
    "how.title": "How it works", "how.lead": "Three simple steps between you and your palette.",
    "price.title": "One simple package", "price.lead": "Everything you need to dress, shop, and glow with confidence.",
    "price.cta": "Get my analysis — $9.99", "price.secure": "Secure checkout via Stripe",
    "price.try": "or try the analyzer →",
    "wizard.analyze": "Analyze my colors", "wizard.next": "Next", "wizard.back": "Back",
    "result.again": "Analyze again", "result.share": "Share", "result.pdf": "Download PDF",
    "result.drape": "Virtual drape", "result.capsule": "Capsule wardrobe",
    "result.second": "Second opinion",
  },
  es: {
    "nav.how": "Cómo funciona", "nav.palettes": "Paletas", "nav.pricing": "Precio",
    "nav.start": "Empezar análisis", "nav.account": "Mi cuenta",
    "hero.eyebrow": "Análisis de color personal con IA",
    "hero.title": "Descubre los colores que", "hero.title.em": "te hacen brillar",
    "hero.sub": "Sube algunas fotos y nuestra IA lee tu subtono para ubicarte en una de las 22 paletas estacionales — con maquillaje, metales y color de cabello hechos para ti.",
    "hero.cta": "Analizar mis colores", "hero.cta2": "Ver el paquete",
    "hero.note": "Privado · Las fotos nunca se guardan · Resultados en segundos",
    "how.title": "Cómo funciona", "how.lead": "Tres simples pasos entre tú y tu paleta.",
    "price.title": "Un paquete simple", "price.lead": "Todo lo que necesitas para vestir y brillar con confianza.",
    "price.cta": "Obtener mi análisis — $9.99", "price.secure": "Pago seguro con Stripe",
    "price.try": "o probar el analizador →",
    "wizard.analyze": "Analizar mis colores", "wizard.next": "Siguiente", "wizard.back": "Atrás",
    "result.again": "Analizar de nuevo", "result.share": "Compartir", "result.pdf": "Descargar PDF",
    "result.drape": "Prueba virtual", "result.capsule": "Guardarropa cápsula",
    "result.second": "Segunda opinión",
  },
  fr: {
    "nav.how": "Comment ça marche", "nav.palettes": "Palettes", "nav.pricing": "Tarif",
    "nav.start": "Commencer l'analyse", "nav.account": "Mon compte",
    "hero.eyebrow": "Analyse de couleur personnelle par IA",
    "hero.title": "Découvrez les couleurs qui", "hero.title.em": "vous font rayonner",
    "hero.sub": "Téléchargez quelques photos et notre IA lit votre sous-ton pour vous placer dans l'une des 22 palettes saisonnières — avec maquillage, métaux et couleur de cheveux faits pour vous.",
    "hero.cta": "Analyser mes couleurs", "hero.cta2": "Voir le forfait",
    "hero.note": "Privé · Photos jamais stockées · Résultats en secondes",
    "how.title": "Comment ça marche", "how.lead": "Trois étapes simples entre vous et votre palette.",
    "price.title": "Un forfait simple", "price.lead": "Tout pour vous habiller et rayonner avec confiance.",
    "price.cta": "Obtenir mon analyse — 9,99 $", "price.secure": "Paiement sécurisé via Stripe",
    "price.try": "ou essayer l'analyseur →",
    "wizard.analyze": "Analyser mes couleurs", "wizard.next": "Suivant", "wizard.back": "Retour",
    "result.again": "Analyser à nouveau", "result.share": "Partager", "result.pdf": "Télécharger le PDF",
    "result.drape": "Essayage virtuel", "result.capsule": "Garde-robe capsule",
    "result.second": "Deuxième avis",
  },
};

const LangContext = createContext({ lang: "en", setLang: () => {}, t: (k) => k });

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem("ca_lang") || "en";
    } catch {
      return "en";
    }
  });
  const setLang = (l) => {
    setLangState(l);
    try {
      localStorage.setItem("ca_lang", l);
    } catch {
      /* ignore */
    }
  };
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(() => {
    const dict = STRINGS[lang] || STRINGS.en;
    return { lang, setLang, t: (k) => dict[k] ?? STRINGS.en[k] ?? k };
  }, [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useT() {
  return useContext(LangContext);
}

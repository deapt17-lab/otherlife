import type { ProductId } from "../types";

export interface Product {
  id: ProductId;
  name: string;
  description: string;
  /** Minor units (cents). */
  amount: number;
  currency: string;
  /** Extra unlock credits granted beyond the life being purchased. */
  bonusCredits: number;
  features: string[];
}

export const PRODUCTS: Record<ProductId, Product> = {
  premium: {
    id: "premium",
    name: "Otherlife Premium",
    description: "Unlock the complete dossier and cinematic portrait for this life.",
    amount: 999,
    currency: "aud",
    bonusCredits: 0,
    features: [
      "Complete fictional biography",
      "Cinematic character portrait",
      "Timeline of major life events",
      "Relationships & defining decisions",
      "Philosophical reflection",
      "Premium shareable character card",
    ],
  },
  multiverse: {
    id: "multiverse",
    name: "Multiverse Pack",
    description: "Unlock this life plus four more of your choosing.",
    amount: 1999,
    currency: "aud",
    bonusCredits: 4,
    features: ["Five complete premium dossiers", "Five cinematic portraits", "Use your 4 extra unlocks on any future life"],
  },
};

export function getProduct(id: string): Product | undefined {
  return (PRODUCTS as Record<string, Product>)[id];
}

export function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
}

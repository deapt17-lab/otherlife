import { setNarrativeProvider } from "@/lib/ai";
import { setImageProvider } from "@/lib/images";
import { setPaymentProvider } from "@/lib/payments/provider";
import { resetRateLimits } from "@/lib/ratelimit";
import { setRepository } from "@/lib/store";
import { MemoryRepository } from "@/lib/store/memory";
import type { ProfileInput } from "@/lib/schemas";

export function freshEnv() {
  const repo = new MemoryRepository();
  setRepository(repo);
  setNarrativeProvider(undefined);
  setImageProvider(undefined);
  setPaymentProvider(undefined);
  resetRateLimits();
  return repo;
}

export const profile: ProfileInput = {
  firstName: "Daniel",
  ageRange: "25-34",
  interests: ["Power", "Philosophy"],
  personality: ["Strategic", "Ambitious"],
  occupation: "Consultant",
  ambition: "to build something that outlasts me",
  coreDrive: "Freedom",
  roadNotTaken: "becoming a musician",
  motivation: "freedom",
};

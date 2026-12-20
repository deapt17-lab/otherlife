import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Portal } from "@/components/Portal";
import { getRepository } from "@/lib/store";
import { toLifeView } from "@/lib/services/lives";
import { getCurrentUser } from "@/lib/session";
import { Dossier } from "./Dossier";
import { config } from "@/lib/env";
import { getPlusStatus } from "@/lib/services/subscriptions";

export const metadata = { title: "Your Otherlife", robots: { index: false } };

async function LifeContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [life, user] = await Promise.all([getRepository().getLife(id), getCurrentUser()]);
  if (!life) notFound();
  if (!user || life.user_id !== user.id) redirect(`/share/${id}`);
  const ps = await getPlusStatus(user);
  const plus = { enabled: config.plusEnabled(), active: ps.active, dossiersLeft: ps.dossiersLeft };
  return <Dossier initial={toLifeView(life, user.id)} credits={user.credits} hasEmail={!!user.email} plus={plus} portraitsEnabled={config.imageProvider() === "fal"} />;
}

export default function LifePage(props: PageProps<"/life/[id]">) {
  return (
    <Suspense fallback={<div className="flex min-h-[70vh] items-center justify-center"><Portal className="w-64" /></div>}>
      <LifeContent params={props.params} />
    </Suspense>
  );
}

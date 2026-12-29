import { FamilyView } from "@/components/FamilyView";

export default async function FamilyPage({ searchParams }: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  return <FamilyView lang={(await searchParams).lang === "hi" ? "hi" : "en"} />;
}

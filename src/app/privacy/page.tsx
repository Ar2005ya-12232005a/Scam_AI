import { PrivacyView } from "@/components/PrivacyView";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  return <PrivacyView lang={(await searchParams).lang === "hi" ? "hi" : "en"} />;
}

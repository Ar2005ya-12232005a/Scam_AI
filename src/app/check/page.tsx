import { CheckView } from "@/components/CheckView";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  return <CheckView lang={(await searchParams).lang === "hi" ? "hi" : "en"} />;
}

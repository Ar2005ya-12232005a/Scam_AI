import { PracticeApp } from "@/components/PracticeApp";

export default async function Home({ searchParams }: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const lang = (await searchParams).lang === "en" ? "en" : "hi";
  return <PracticeApp key={lang} initialLang={lang} />;
}

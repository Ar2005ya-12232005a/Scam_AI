import { HelpView } from "@/components/HelpView";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ lang?: string | string[]; what?: string | string[] }>;
}) {
  const { lang, what } = await searchParams;
  return <HelpView lang={lang === "hi" ? "hi" : "en"} what={typeof what === "string" ? what : undefined} />;
}

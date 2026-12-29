import { TodayView } from "@/components/TodayView";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  return <TodayView lang={(await searchParams).lang === "hi" ? "hi" : "en"} />;
}

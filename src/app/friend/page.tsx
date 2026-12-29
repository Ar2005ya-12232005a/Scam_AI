import { FriendView } from "@/components/FriendView";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  return <FriendView lang={(await searchParams).lang === "hi" ? "hi" : "en"} />;
}

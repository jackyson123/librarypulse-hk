import { LibraryPulseApp } from "@/components/LibraryPulseApp";
import { fetchFeed } from "@/lib/feed";

export const revalidate = 180;

export default async function Page() {
  const initialFeed = await fetchFeed("zh-HK").catch((error) => {
    console.error("[librarypulse] initial feed failed", error);
    return null;
  });

  return <LibraryPulseApp initialFeed={initialFeed} />;
}

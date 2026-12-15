import { Layout } from "@/components";
import { getMegaMenuAds } from "@/lib/getMegaMenuAds";
import { getAdFeed } from "@/lib/listings/feed";
import { getPopularSearches } from "@/lib/search/popular";
import { ecosystemSwitcherEnabled } from "@/lib/flags";
import { getEcosystemData } from "@/lib/site/ecosystem";

export const revalidate = 60;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [megaMenuAds, ads, ecosystem] = await Promise.all([
    getMegaMenuAds(),
    getAdFeed(),
    ecosystemSwitcherEnabled() ? getEcosystemData() : undefined,
  ]);

  return (
    <Layout
      megaMenuAds={megaMenuAds}
      popularSearches={await getPopularSearches(ads)}
      ecosystem={ecosystem}
    >
      {children}
    </Layout>
  );
}

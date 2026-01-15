import { Home } from "../sections/home";
import { Settings } from "../sections/settings";
import { Cheats } from "../sections/cheats";
import { Vip } from "../sections/vip";
import { SemiVip } from "../sections/semi-vip";
import { Partners } from "../sections/partners";
import { ProductsPurchases } from "../sections/products-purchases";
import { ProductsSales } from "../sections/products-sales";
import { MembersManagement } from "../sections/members-management";
import { Games } from "../sections/games";
import { Help } from "../sections/help";
import Misc from "../sections/misc";
import Videos from "../sections/videos";
import Reviews from "../sections/reviews";
import Forum from "../sections/forum";
import AdminCheats from "../sections/admin-cheats";
import AdminGames from "../sections/admin-games";
import AdminVideos from "../sections/admin-videos";
import AdminReviews from "../sections/admin-reviews";
import AdminFiles from "../sections/admin-files";
import AdminLogs from "../sections/admin-logs";
import AdminBlacklist from "../sections/admin-blacklist";
import AdminMessenger from "../sections/admin-messenger";
import AdminShopCheats from "../sections/admin-shop-cheats";
import { ShopCheats } from "../sections/shop-cheats";
import { ShopServices } from "../sections/shop-services";
import AdminShopServices from "../sections/admin-shop-services";
import AdminShopAccounts from "../sections/admin-shop-accounts";
import AdminShopReviews from "../sections/admin-shop-reviews";
import { ShopAccounts } from "../sections/shop-accounts";
import ShopReviews from "../sections/shop-reviews";
import { Tickets } from "../sections/tickets";
import { TicketsArchived } from "../sections/tickets-archived";

interface SectionRouterProps {
  section: string;
  searchParams?: Record<string, string | string[] | undefined>;
}

export function SectionRouter({ section, searchParams }: SectionRouterProps) {
        switch (section) {
          case 'home':
            return <Home />;
          case 'settings':
            return <Settings />;
          case 'cheats':
            return <Cheats />;
          case 'vip':
            return <Vip />;
          case 'semi-vip':
            return <SemiVip />;
          case 'partners':
            return <Partners />;
    case 'products-purchases':
      return <ProductsPurchases />;
    case 'products-sales':
      return <ProductsSales />;
    case 'members-management':
      return <MembersManagement />;
    case 'games':
      return <Games />;
          case 'misc':
            return <Misc />;
          case 'videos':
            return <Videos />;
          case 'reviews':
            return <Reviews />;
          case 'forum':
            return <Forum />;
          case 'admin-cheats':
            return <AdminCheats />;
          case 'admin-games':
            return <AdminGames />;
          case 'admin-videos':
            return <AdminVideos />;
          case 'admin-reviews':
            return <AdminReviews />;
          case 'admin-files':
            return <AdminFiles />;
          case 'admin-logs':
            return <AdminLogs />;
          case 'admin-blacklist':
            return <AdminBlacklist />;
          case 'admin-messenger':
            return <AdminMessenger />;
          case 'admin-shop-cheats':
            return <AdminShopCheats />;
          case 'admin-shop-services':
            return <AdminShopServices />;
          case 'admin-shop-accounts':
            return <AdminShopAccounts />;
          case 'admin-shop-reviews':
            return <AdminShopReviews />;
          case 'help':
            return <Help />;
          case 'shop-cheats':
            return <ShopCheats />;
          case 'shop-services':
            return <ShopServices />;
          case 'shop-accounts':
            return <ShopAccounts />;
          case 'shop-reviews':
            return <ShopReviews />;
          case 'tickets':
            return <Tickets searchParams={{ ...searchParams, section }} />;
          case 'tickets-archived':
            // Gérer aussi les sections qui commencent par tickets-archived- (pour les tickets individuels archivés)
            if (section.startsWith('tickets-archived-')) {
              return <TicketsArchived searchParams={{ ...searchParams, section }} />;
            }
            return <TicketsArchived searchParams={{ ...searchParams, section }} />;
          default:
            // Gérer les sections qui commencent par tickets-archived- (pour les tickets individuels archivés)
            if (section.startsWith('tickets-archived-')) {
              return <Tickets searchParams={{ ...searchParams, section }} />;
            }
            return <Home />;
        }
}

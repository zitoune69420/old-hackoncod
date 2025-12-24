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

interface SectionRouterProps {
  section: string;
}

export function SectionRouter({ section }: SectionRouterProps) {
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
          case 'help':
            return <Help />;
          default:
            return <Home />;
        }
}

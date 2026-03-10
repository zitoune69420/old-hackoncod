import dynamic from "next/dynamic";

const SectionLoading = () => (
  <div className="space-y-6 min-h-[200px]">
    <div className="space-y-2">
      <div className="h-8 w-48 rounded-md bg-muted/50 animate-pulse" />
      <div className="h-4 w-72 max-w-full rounded bg-muted/30 animate-pulse" />
    </div>
    <div className="h-[160px] rounded-lg border bg-muted/20 animate-pulse" />
    <div className="grid gap-4 md:grid-cols-2">
      <div className="h-24 rounded-lg border bg-muted/20 animate-pulse" />
      <div className="h-24 rounded-lg border bg-muted/20 animate-pulse" />
    </div>
  </div>
);

const Home = dynamic(() => import("../sections/home").then((m) => m.Home), { loading: SectionLoading });
const Settings = dynamic(() => import("../sections/settings").then((m) => m.Settings), { loading: SectionLoading });
const Cheats = dynamic(() => import("../sections/cheats").then((m) => m.Cheats), { loading: SectionLoading });
const Vip = dynamic(() => import("../sections/vip").then((m) => m.Vip), { loading: SectionLoading });
const SemiVip = dynamic(() => import("../sections/semi-vip").then((m) => m.SemiVip), { loading: SectionLoading });
const Partners = dynamic(() => import("../sections/partners").then((m) => ({ default: m.Partners })), { loading: SectionLoading });
const ProductsPurchases = dynamic(() => import("../sections/products-purchases").then((m) => m.ProductsPurchases), { loading: SectionLoading });
const ProductsSales = dynamic(() => import("../sections/products-sales").then((m) => m.ProductsSales), { loading: SectionLoading });
const MembersManagement = dynamic(() => import("../sections/members-management").then((m) => m.MembersManagement), { loading: SectionLoading });
const Games = dynamic(() => import("../sections/games").then((m) => m.Games), { loading: SectionLoading });
const Help = dynamic(() => import("../sections/help").then((m) => m.Help), { loading: SectionLoading });
const Misc = dynamic(() => import("../sections/misc"), { loading: SectionLoading });
const Videos = dynamic(() => import("../sections/videos"), { loading: SectionLoading });
const Reviews = dynamic(() => import("../sections/reviews"), { loading: SectionLoading });
const Forum = dynamic(() => import("../sections/forum"), { loading: SectionLoading });
const AdminCheats = dynamic(() => import("../sections/admin-cheats"), { loading: SectionLoading });
const AdminGames = dynamic(() => import("../sections/admin-games"), { loading: SectionLoading });
const AdminVideos = dynamic(() => import("../sections/admin-videos"), { loading: SectionLoading });
const AdminReviews = dynamic(() => import("../sections/admin-reviews"), { loading: SectionLoading });
const AdminFiles = dynamic(() => import("../sections/admin-files"), { loading: SectionLoading });
const AdminLogs = dynamic(() => import("../sections/admin-logs"), { loading: SectionLoading });
const AdminBlacklist = dynamic(() => import("../sections/admin-blacklist"), { loading: SectionLoading });
const AdminMessenger = dynamic(() => import("../sections/admin-messenger"), { loading: SectionLoading });
const AdminShopCheats = dynamic(() => import("../sections/admin-shop-cheats"), { loading: SectionLoading });
const AdminShopServices = dynamic(() => import("../sections/admin-shop-services"), { loading: SectionLoading });
const AdminShopAccounts = dynamic(() => import("../sections/admin-shop-accounts"), { loading: SectionLoading });
const AdminShopReviews = dynamic(() => import("../sections/admin-shop-reviews"), { loading: SectionLoading });
const ShopCheats = dynamic(() => import("../sections/shop-cheats").then((m) => m.ShopCheats), { loading: SectionLoading });
const ShopServices = dynamic(() => import("../sections/shop-services").then((m) => m.ShopServices), { loading: SectionLoading });
const ShopAccounts = dynamic(() => import("../sections/shop-accounts").then((m) => m.ShopAccounts), { loading: SectionLoading });
const ShopReviews = dynamic(() => import("../sections/shop-reviews"), { loading: SectionLoading });
const Tickets = dynamic(() => import("../sections/tickets").then((m) => m.Tickets), { loading: SectionLoading });
const TicketsArchived = dynamic(() => import("../sections/tickets-archived").then((m) => m.TicketsArchived), { loading: SectionLoading });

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
            if (section.startsWith('tickets-archived-')) {
              return <TicketsArchived searchParams={{ ...searchParams, section }} />;
            }
            return <TicketsArchived searchParams={{ ...searchParams, section }} />;
          default:
            if (section.startsWith('tickets-archived-')) {
              return <Tickets searchParams={{ ...searchParams, section }} />;
            }
            return <Home />;
        }
}

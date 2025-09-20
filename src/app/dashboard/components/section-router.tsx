import { Home } from "../sections/home";
import { Settings } from "../sections/settings";
import { Cheats } from "../sections/cheats";
import { Vip } from "../sections/vip";
import { Partners } from "../sections/partners";
import { Games } from "../sections/games";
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
          case 'partners':
            return <Partners />;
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
          case 'help':
            return (
              <div className="space-y-6">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tight">Help & Support</h1>
                  <p className="text-muted-foreground">
                    Get help and support for using the platform
                  </p>
                </div>
                <div className="rounded-lg border bg-card p-6">
                  <h3 className="text-lg font-semibold mb-4">Frequently Asked Questions</h3>
                  <p className="text-muted-foreground">Help content coming soon...</p>
                </div>
              </div>
            );
          default:
            return <Home />;
        }
}

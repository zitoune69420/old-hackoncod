import { Home } from "../sections/home";
import { Settings } from "../sections/settings";
import { Cheats } from "../sections/cheats";
import { Games } from "../sections/games";
import Misc from "../sections/misc";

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
    case 'games':
      return <Games />;
    case 'misc':
      return <Misc />;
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

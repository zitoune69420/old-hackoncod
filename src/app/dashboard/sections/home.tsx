import { auth } from "@/auth";
import { getCountCheats, getCountGames, getCountVideos, getCountReviews, getLastCheatAdded, getLastGameAdded, getLastVideoAdded } from "@/lib/database";
import { hasRole } from "@/lib/roles";
import HomeClient from "./home-client";

export async function Home() {
  const [session, [isAdmin, isVip, isPartner], [countCheats, countGames, countVideos, countReviews, lastCheatAdded, lastGameAdded, lastVideoAdded]] = await Promise.all([
    auth(),
    Promise.all([
      hasRole('1182229673405599744'),
      hasRole('1410028698136084571'),
      hasRole('1315002620036775957'),
    ]),
    Promise.all([
      getCountCheats(),
      getCountGames(),
      getCountVideos(),
      getCountReviews(),
      getLastCheatAdded(),
      getLastGameAdded(),
      getLastVideoAdded(),
    ]),
  ]);

  // Générer trois dates différentes
  const generateRandomDate = () => {
    const randomHours = Math.random() * 6 * 24; // 0 à 6 jours
    return new Date(Date.now() - randomHours * 60 * 60 * 1000);
  };

  const cheatDate = generateRandomDate();
  const gameDate = generateRandomDate();
  const videoDate = generateRandomDate();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome to Hack on COD
        </h1>
        <p className="text-muted-foreground">
          Your dashboard for cheats, games, and community content
        </p>
      </div>

      <HomeClient 
        user={session?.user}
        isAdmin={isAdmin}
        isVip={isVip}
        isPartner={isPartner}
        stats={{
          countCheats,
          countGames,
          countVideos,
          countReviews
        }}
        recentActivity={{
          lastCheatAdded,
          lastGameAdded,
          lastVideoAdded
        }}
        activityDates={{
          cheatDate,
          gameDate,
          videoDate
        }}
      />
    </div>
  );
}

import { getTranslations } from "@/lib/i18n";

export async function Help() {
  const t: (key: string) => string = await getTranslations("help");
  
  // Solutions traduites
  const prohack = [
    t("solutions.processHacker.startAsAdmin"),
    t("solutions.processHacker.checkAntivirus"),
    t("solutions.processHacker.reinstall")
  ];

  const blackops3 = [
    t("solutions.blackOps3.startAsAdmin"),
    t("solutions.blackOps3.checkAntivirus"),
    t("solutions.blackOps3.changePriority"),
    t("solutions.blackOps3.windowedMode"),
    t("solutions.blackOps3.verifyFiles"),
    t("solutions.blackOps3.reinstall")
  ];

  const cheats = [
    t("solutions.cheats.checkUpdate"),
    t("solutions.cheats.checkCompatibility"),
    t("solutions.cheats.checkDetection"),
    t("solutions.cheats.redownload")
  ];

  const other = [
    t("solutions.other.restartPC"),
    t("solutions.other.installCpp"),
    t("solutions.other.installDotNet"),
    t("solutions.other.updateGraphics"),
    t("solutions.other.updateWindows"),
    t("solutions.other.checkAntivirus"),
    t("solutions.other.disableVPN"),
    t("solutions.other.askServer")
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("title")}
        </h1>
        <p className="text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Process Hacker */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            {t("processHacker")}
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {prohack.map((solution, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span>{solution}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Black Ops 3 */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            {t("blackOps3")}
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {blackops3.map((solution, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-green-500 mt-1">•</span>
                <span>{solution}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Cheats */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
            {t("cheats")}
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {cheats.map((solution, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-orange-500 mt-1">•</span>
                <span>{solution}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Other */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
            {t("otherProblems")}
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {other.map((solution, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-purple-500 mt-1">•</span>
                <span>{solution}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

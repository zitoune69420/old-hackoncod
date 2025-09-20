import { prohack, blackops3, cheats, other } from "@/data/pages/help";

export function Help() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Aide & Support
        </h1>
        <p className="text-muted-foreground">
          Trouvez des solutions aux problèmes courants et aux questions fréquentes.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Process Hacker */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            Process Hacker
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {prohack.map((item, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span>{item.solution}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Black Ops 3 */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            Black Ops 3
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {blackops3.map((item, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-green-500 mt-1">•</span>
                <span>{item.solution}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Cheats */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
            Cheats
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {cheats.map((item, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-orange-500 mt-1">•</span>
                <span>{item.solution}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Other */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
            Autres Problèmes
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {other.map((item, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-purple-500 mt-1">•</span>
                <span>{item.solution}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

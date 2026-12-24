import { TEAM_BY_ID, type HostSnapshot } from "@which-christmas/shared";
import { TeamDot } from "@/components/ui/team-dot";
import { formatPoints } from "@/lib/formatters";

export function LiveStandings({ snapshot }: { snapshot: HostSnapshot }) {
  return (
    <section aria-labelledby="live-standings-title" className="flex flex-col gap-3">
      <h2 id="live-standings-title" className="m-0 text-base font-medium">Standings</h2>
      <div className="overflow-hidden rounded-xl border bg-white shadow-xs">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b bg-muted/60 text-xs text-muted-foreground">
              <th className="w-12 px-4 py-2.5 font-medium">#</th>
              <th className="px-4 py-2.5 font-medium">Team</th>
              <th className="px-4 py-2.5 text-right font-medium">Last round</th>
              <th className="px-4 py-2.5 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.standings.map((standing) => {
              const team = TEAM_BY_ID.get(standing.teamId);
              return (
                <tr key={standing.teamId} className="border-b last:border-b-0">
                  <td className="px-4 py-2.5 text-faint tabular-nums">{standing.rank}</td>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2 font-medium">
                      <TeamDot color={team?.color ?? "#8A93A6"} />
                      {team?.name}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatPoints(standing.lastRound)}</td>
                  <td className="px-4 py-2.5 text-right font-medium tabular-nums">{formatPoints(standing.total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

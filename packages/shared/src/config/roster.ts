export const HOUSEHOLD_IDS = [
  "goon",
  "wijeyawickrema",
  "weerisinghe",
  "shrikumar",
  "kandy",
  "muneweera",
  "asirwatham",
  "kp",
] as const;

export type HouseholdId = (typeof HOUSEHOLD_IDS)[number];

export const HOUSEHOLD_NAMES: Record<HouseholdId, string> = {
  goon: "Goon",
  wijeyawickrema: "Wijeyawickrema",
  weerisinghe: "Weerisinghe",
  shrikumar: "Shrikumar",
  kandy: "Kandy",
  muneweera: "Muneweera",
  asirwatham: "Asirwatham",
  kp: "KP",
};

export const TEAM_IDS = ["snowmen", "reindeer", "elves", "gingerbread", "candycanes"] as const;

export type TeamId = (typeof TEAM_IDS)[number];

export type Team = { id: TeamId; name: string; color: string };

export const TEAMS: Team[] = [
  { id: "snowmen", name: "Snowmen", color: "#2F55D4" },
  { id: "reindeer", name: "Reindeer", color: "#C8322F" },
  { id: "elves", name: "Elves", color: "#1F6B4A" },
  { id: "gingerbread", name: "Gingerbread", color: "#8A5A2B" },
  { id: "candycanes", name: "Candy Canes", color: "#B8336A" },
];

export type Player = { id: string; firstName: string; household: HouseholdId; team: TeamId };

// Each team has 3 parents and 2 kids, and never two people from one household. The moms sent in the
// photos, so they are spread out: three teams have two moms and two teams have one, which leaves every
// team sitting out a similar number of rounds. Within a team, array order is the guesser rotation order.
export const PLAYERS: Player[] = [
  { id: "lucky-kp", firstName: "Lucky", household: "kp", team: "snowmen" },
  { id: "josh-weerisinghe", firstName: "Josh", household: "weerisinghe", team: "snowmen" },
  { id: "ino-goon", firstName: "Ino", household: "goon", team: "snowmen" },
  { id: "chloe-shrikumar", firstName: "Chloe", household: "shrikumar", team: "snowmen" },
  { id: "shiro-kandy", firstName: "Shiro", household: "kandy", team: "snowmen" },

  { id: "d-weerisinghe", firstName: "D", household: "weerisinghe", team: "reindeer" },
  { id: "ethan-goon", firstName: "Ethan", household: "goon", team: "reindeer" },
  { id: "anukshi-wijeyawickrema", firstName: "Anukshi", household: "wijeyawickrema", team: "reindeer" },
  { id: "sheneya-shrikumar", firstName: "Sheneya", household: "shrikumar", team: "reindeer" },
  { id: "shaline-asirwatham", firstName: "Shaline", household: "asirwatham", team: "reindeer" },

  { id: "dinesh-asirwatham", firstName: "Dinesh", household: "asirwatham", team: "elves" },
  { id: "acquila-goon", firstName: "Acquila", household: "goon", team: "elves" },
  { id: "ashi-weerisinghe", firstName: "Ashi", household: "weerisinghe", team: "elves" },
  { id: "amaya-wijeyawickrema", firstName: "Amaya", household: "wijeyawickrema", team: "elves" },
  { id: "nimasha-muneweera", firstName: "Nima", household: "muneweera", team: "elves" },

  { id: "rehan-goon", firstName: "Rehan", household: "goon", team: "gingerbread" },
  { id: "atara-wijeyawickrema", firstName: "Atara", household: "wijeyawickrema", team: "gingerbread" },
  { id: "nisha-shrikumar", firstName: "Nisha", household: "shrikumar", team: "gingerbread" },
  { id: "shuresh-kandy", firstName: "Shuresh", household: "kandy", team: "gingerbread" },
  { id: "kp-kp", firstName: "KP", household: "kp", team: "gingerbread" },

  { id: "yohan-wijeyawickrema", firstName: "Yohan", household: "wijeyawickrema", team: "candycanes" },
  { id: "megan-weerisinghe", firstName: "Megan", household: "weerisinghe", team: "candycanes" },
  { id: "ruvi-kp", firstName: "Ruvi", household: "kp", team: "candycanes" },
  { id: "aja-shrikumar", firstName: "Aja", household: "shrikumar", team: "candycanes" },
  { id: "gabby-muneweera", firstName: "Gabby", household: "muneweera", team: "candycanes" },
];

export const PLAYER_BY_ID = new Map(PLAYERS.map((player) => [player.id, player]));

export const TEAM_BY_ID = new Map(TEAMS.map((team) => [team.id, team]));

export function findPlayersOnTeam(teamId: TeamId) {
  return PLAYERS.filter((player) => player.team === teamId);
}

// Standalone local development and tests only.
module.exports = function memory() {
  const users = [],
    rooms = new Map(),
    sessions = new Map();
  return async (op, a) => {
    switch (op) {
      case "limit":
        return 1;
      case "password":
        return users.find((u) => u.login === a.login);
      case "register":
      case "login": {
        if (op === "register") {
          if (users.some((u) => u.login === a.login)) return null;
          a.id = crypto.randomUUID();
          users.push({ ...a, wins: 0, games: 0, points: 0, team_wins: 0 });
        }
        sessions.delete(a.old);
        sessions.set(a.digest, a.id);
        return users.find((u) => u.id === a.id).name;
      }
      case "logout":
        sessions.delete(a.digest);
        return;
      case "read":
        return {
          user: users.find((u) => u.id === sessions.get(a.digest)),
          row: structuredClone(rooms.get(a.code)),
        };
      case "write":
        if ((rooms.get(a.code)?.version || 0) !== a.version) return null;
        rooms.set(a.code, {
          version: a.version + 1,
          data: structuredClone(a.room),
        });
        for (const r of a.results) {
          const u = users.find((u) => u.id === r.id);
          u.games++;
          u.wins += r.won;
          u.team_wins += r.teamWon;
          u.points += r.points;
        }
        return a.version + 1;
      case "ranking":
        return users
          .filter((u) => u.games)
          .map(({ name, games, wins, points, team_wins }) => ({
            name,
            games,
            wins,
            points,
            team_wins,
          }))
          .sort((x, y) => y[a.sort] - x[a.sort]);
    }
  };
};

export function periodTotals(summary) {
  if (!summary.header?.competitions?.[0]?.status?.type?.completed || !summary.plays?.length)
    throw new Error("Missing final play log");
  const players = {};
  for (const play of summary.plays) {
    const period = play.period?.number;
    if (!Number.isInteger(period) || period < 1) continue;
    const [first, second] = play.participants || [];
    function add(person, index, amount) {
      const id = person?.athlete?.id;
      if (!/^\d+$/.test(id)) return;
      const row = players[id] ??= Array(9).fill(0);
      row[index] += amount;
      if (period <= 2) row[index + 3] += amount;
      if (period === 1) row[index + 6] += amount;
    }
    if (play.scoringPlay && play.scoreValue > 0) {
      add(first, 0, play.scoreValue);
      if (/assists?\)/i.test(play.text)) add(second, 2, 1);
    } else if (/^(Offensive|Defensive) Rebound$/i.test(play.type?.text)) add(first, 1, 1);
  }
  return players;
}

export function verifiedSplits(game, row) {
  if (!row || row.length !== 9 || !row.every(Number.isFinite)) return {};
  const [pts, reb, ast, hp, hr, ha, qp, qr, qa] = row;
  return {
    ...(pts === game.pts && { h1pts: hp, q1pts: qp }),
    ...(reb === game.reb && { q1reb: qr }),
    ...(ast === game.ast && { q1ast: qa }),
    ...(pts === game.pts && reb === game.reb && ast === game.ast && { h1pra: hp + hr + ha }),
  };
}

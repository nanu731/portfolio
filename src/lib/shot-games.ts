import games from './location-games.json';

const seasons: Record<string, Record<string, number>> = games;

export function gamesPlayed(player: { season: string; player_id: string }) {
  const count = seasons[player.season]?.[player.player_id];
  if (!Number.isInteger(count) || count < 1) throw new Error('Missing player-season games played');
  return count;
}

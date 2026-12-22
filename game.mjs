// SPEC-03: 体力は整数の総光度で一元管理する。
export const MAX_LIGHT = 36;
export const LIGHT_PER_RANK = 6;
export const PIECE_COUNT = 6;

// 表示用の等星・残り光度を算出する。
export function healthView(light) {
  if (light === 0) return { rank: null, light: 0 };
  return { rank: 7 - Math.ceil(light / LIGHT_PER_RANK),
    light: (light - 1) % LIGHT_PER_RANK + 1 };
}

export function createPlayer() {
  return { points: 0, pieces: Array.from({ length: PIECE_COUNT },
    (_, id) => ({ id, light: MAX_LIGHT, effects: [] })) };
}

export function createGame() {
  return { turn: 1, active: "white", players: {
    white: createPlayer(), black: createPlayer()
  }, pointUsed: false };
}

// 撃破済みの駒は通常の回復では復活しない。
export function changeHealth(player, id, delta) {
  if (!Number.isInteger(delta)) throw new TypeError("光度は整数");
  const piece = player.pieces[id];
  if (!piece || piece.light === 0) return;
  piece.light = Math.max(0, Math.min(MAX_LIGHT, piece.light + delta));
  if (piece.light === 0) {
    piece.effects = [];
    player.points += 1;
  }
}

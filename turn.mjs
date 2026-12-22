import { changeHealth } from "./game.mjs";
import { periodicDelta, tickEffects } from "./effects.mjs";

const SIDES = ["white", "black"];
const STALEMATE_TURNS = 24;
const PENALTY_LIGHT = 6;

export function resultOf(game) {
  const alive = SIDES.map(side => game.players[side].pieces.some(p => p.light > 0));
  if (!alive[0] && !alive[1]) return "draw";
  if (!alive[0]) return "black";
  if (!alive[1]) return "white";
  return null;
}

// 実際に敵駒へ直接ダメージが発生した場合、UIから通知する。
export function recordDamage(game) {
  game.damageThisTurn = true;
  game.quietTurns = 0;
}

// 全対象の変化量を確定してから反映し、最後に勝敗判定する。
export function applyBatch(game, changes) {
  if (resultOf(game)) return;
  const totals = new Map();
  for (const { side, id, delta } of changes) {
    if (!SIDES.includes(side) || !game.players[side].pieces[id] ||
        !Number.isInteger(delta)) throw new TypeError("Invalid change");
    const key = side + ":" + id;
    totals.set(key, (totals.get(key) || 0) + delta);
  }
  for (const [key, delta] of totals) {
    const [side, id] = key.split(":");
    changeHealth(game.players[side], Number(id), delta);
  }
  return resultOf(game);
}

export function endTurn(game) {
  if (resultOf(game)) return false;
  const changes = [];
  for (const side of SIDES) {
    for (const p of game.players[side].pieces) {
      if (!p.light) continue;
      const delta = periodicDelta(p);
      if (delta < 0) recordDamage(game);
      changes.push({ side, id: p.id, delta });
    }
  }
  applyBatch(game, changes);
  if (resultOf(game)) return true;
  for (const side of SIDES) {
    for (const p of game.players[side].pieces) {
      if (p.light) tickEffects(p);
    }
  }
  game.quietTurns = game.damageThisTurn ? 0 : (game.quietTurns || 0) + 1;
  game.damageThisTurn = false;
  game.turn++;
  game.active = game.active === "white" ? "black" : "white";
  game.pointUsed = false;
  // 12夜 = 24ターン。次のターン開始時に全生存駒へ適用。
  if (game.quietTurns >= STALEMATE_TURNS) {
    applyBatch(game, SIDES.flatMap(side => game.players[side].pieces
      .filter(p => p.light).map(p => ({ side, id: p.id, delta: -PENALTY_LIGHT }))));
    if (!resultOf(game)) game.quietTurns = 0;
  }
  return true;
}

export function nightOf(game) {
  return Math.ceil(game.turn / 2);
}

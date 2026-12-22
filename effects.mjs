// SPEC-03, 07, 08: 効果の重複、停止、解除。
export const EFFECTS = {
  poison: { name: "毒", debuff: true, periodic: true },
  regen: { name: "リジェネ", debuff: false, periodic: true },
  bind: { name: "拘束", debuff: true, periodic: false },
  delay: { name: "効果延期", debuff: true, periodic: false }
};

export function addEffect(piece, kind, turns, amount = 0) {
  if (!piece.light || !Object.hasOwn(EFFECTS, kind) ||
      !Number.isInteger(turns) || turns < 1 ||
      !Number.isInteger(amount) || amount < 0 ||
      (EFFECTS[kind].periodic && amount === 0)) return false;
  piece.effects.push({ kind, turns, amount: EFFECTS[kind].periodic ? amount : 0 });
  return true;
}

export function isPaused(piece, effect) {
  return effect.kind !== "delay" &&
    piece.effects.some(e => e.kind === "delay" && e.turns > 0);
}

export function periodicDelta(piece) {
  return piece.effects.reduce((sum, e) => {
    if (isPaused(piece, e)) return sum;
    return sum + (e.kind === "regen" ? e.amount : e.kind === "poison" ? -e.amount : 0);
  }, 0);
}

export function tickEffects(piece) {
  // 停止判定は期間更新前の状態で行う。
  piece.effects = piece.effects.map(e => ({
    ...e, turns: e.turns - (isPaused(piece, e) ? 0 : 1)
  })).filter(e => e.turns > 0);
}

export function cleanse(game, id) {
  const player = game.players[game.active];
  const piece = player.pieces[id];
  if (game.pointUsed || player.points < 1 || !piece?.light ||
      !piece.effects.some(e => EFFECTS[e.kind].debuff)) return false;
  piece.effects = piece.effects.filter(e => !EFFECTS[e.kind].debuff);
  player.points--;
  game.pointUsed = true;
  return true;
}

// 星座強化は別ツールで判定し、ここではポイント消費だけ記録する。
export function spendBoost(game) {
  const player = game.players[game.active];
  if (game.pointUsed || player.points < 1) return false;
  player.points--;
  game.pointUsed = true;
  return true;
}

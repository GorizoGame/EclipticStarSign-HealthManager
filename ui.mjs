import { createGame, healthView, MAX_LIGHT } from "./game.mjs";
import { EFFECTS, addEffect, isPaused, cleanse, spendBoost } from "./effects.mjs";
import { applyBatch, endTurn, resultOf, nightOf, recordDamage } from "./turn.mjs";
const names = ["ラウンド","プリンセス","エメラルド","マーキス","ペア","トリリアント"];
const $ = id => document.getElementById(id);
export function mountUI(game) {
  let side = game.active, action = "", target = null;
  const player = () => game.players[side];
  const message = s => $("message").textContent = s;
  function adjust(ids, delta) {
    const changes = ids.map(id => ({side,id,delta}));
    const damage = side !== game.active && delta < 0 && ids.some(id => player().pieces[id].light > 0);
    if (!resultOf(game)) { applyBatch(game, changes); if(damage) recordDamage(game); }
    render();
  }
  function render() {
    const result = resultOf(game);
    for (const b of $("sides").querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.side === side);
    $("status").innerHTML = `<span>第${nightOf(game)}夜 / T${game.turn} / ${game.active==="white"?"白":"黒"}手番</span><span>ヘビ ${player().points}</span><button data-status="boost">強化消費</button><button data-status="end" ${result?"disabled":""}>ターン終了</button><small>膠着 ${game.quietTurns||0}/24</small>`;
    $("pieces").innerHTML = player().pieces.map(p => {
      const h = healthView(p.light), disabled = !p.light || result ? "disabled" : "";
      return `<article class="piece ${p.light?"":"dead"}" data-id="${p.id}"><h2>${names[p.id]}</h2><div style="text-align:center;font-size:24px" aria-label="仮の駒識別記号">${["○","□","▱","◇","♧","△"][p.id]}</div>
      <div class="step"><button data-delta="-6" ${disabled}>−</button><label>等星<input data-rank type="number" min="1" max="6" value="${h.rank??""}" ${disabled}></label><button data-delta="6" ${disabled}>＋</button></div>
      <div class="step"><button data-delta="-1" ${disabled}>−</button><label>光度<input data-light type="number" min="1" max="6" value="${h.light}" ${disabled}></label><button data-delta="1" ${disabled}>＋</button></div>
      <div class="gauge">${Array.from({length:6},(_,i)=>`<i class="${i<h.light?"on":""}"></i>`).join("")}</div>
      <div class="effects">${p.light?p.effects.map(e=>EFFECTS[e.kind].name+" "+e.turns+"T"+(e.amount?" / "+e.amount:"")+(isPaused(p,e)?" 停止":"")).join("・")||"効果なし":"撃破"}</div><button data-detail ${disabled}>詳細</button></article>`;
    }).join("");
    if(result) message(result==="draw"?"引き分け":(result==="white"?"白":"黒")+"勝利");
  }
  $("sides").onclick = e => {if(e.target.dataset.side){side=e.target.dataset.side;render();}};
  $("status").onclick = e => {if(e.target.dataset.status==="end"){endTurn(game);side=game.active;render();}if(e.target.dataset.status==="boost"&&!resultOf(game)){message(spendBoost(game)?"強化ポイント消費":"使用不可");render();}};
  $("pieces").onclick = e => {const card=e.target.closest("[data-id]");if(!card)return;const id=Number(card.dataset.id);if(e.target.dataset.delta)adjust([id],Number(e.target.dataset.delta));if(e.target.hasAttribute("data-detail"))open("detail",id);};
  $("pieces").onchange = e => {const card=e.target.closest("[data-id]");if(!card)return;const p=player().pieces[Number(card.dataset.id)], h=healthView(p.light), v=Number(e.target.value);if(!Number.isInteger(v)||v<1||v>6){render();return;}const next=e.target.hasAttribute("data-rank")?(6-v)*6+h.light:(6-h.rank)*6+v;adjust([p.id],next-p.light);};
  function open(kind,id=null) {
    action=kind;target=id;
    const titles={effect:"効果付与",health:"体力一括変更",cleanse:"行動駒のデバフ解除",remove:"効果解除",reset:"対戦リセット",detail:"駒詳細"};
    $("dialog-title").textContent=titles[kind];
    let body="";
    if(kind==="reset")body='<p>全駒・ターン・ポイントを初期化します。</p><label>先攻<select id="first"><option value="random">ランダム</option><option value="white">白</option><option value="black">黒</option></select></label>';
    else if(kind==="detail")body=player().pieces[id].effects.map((e,i)=>`<label><input type="checkbox" data-remove="${i}">${EFFECTS[e.kind].name} 残り<input type="number" min="1" data-turns="${i}" value="${e.turns}"> ${EFFECTS[e.kind].periodic?`光度<input type="number" min="1" data-amount="${i}" value="${e.amount}">`:""}</label>`).join("")+"<p>チェックした効果は解除します。</p>";
    else {
      body=player().pieces.filter(p=>p.light).map(p=>`<label><input type="${kind==="cleanse"?"radio":"checkbox"}" name="targets" value="${p.id}">${names[p.id]}</label>`).join("");
      if(kind!=="cleanse")body='<button type="button" id="all">全選択 / 解除</button>'+body;
      if(kind==="effect"||kind==="remove")body+='<label>効果<select id="kind">'+Object.entries(EFFECTS).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join("")+'</select></label>';
      if(kind==="effect")body+='<label>期間<input id="turns" type="number" min="1" value="2"></label><label>光度（毒・リジェネ）<input id="amount" type="number" min="1" value="2"></label>';
      if(kind==="health")body+='<label>増減光度<input id="delta" type="number" value="-6"></label>';
      if(kind==="cleanse")body+='<p>星座カード確定時に自身の行動駒を選択して適用してください。</p>';
    }
    $("dialog-body").innerHTML=body;
    if($("all"))$("all").onclick=()=>{const boxes=[...$("dialog-body").querySelectorAll("[name=targets]")];const check=boxes.some(b=>!b.checked);boxes.forEach(b=>b.checked=check);};
    $("editor").returnValue="cancel";$("editor").showModal();
  }
  $("actions").onclick=e=>{if(e.target.dataset.action)open(e.target.dataset.action);};
  $("editor").onclose=()=>{
    if($("editor").returnValue!=="apply")return;
    const ids=[...$("dialog-body").querySelectorAll("[name=targets]:checked")].map(e=>Number(e.value));
    if(action==="reset"){message("");Object.assign(game,createGame(),{quietTurns:0,damageThisTurn:false});const first=$("first").value;game.active=first==="random"?(Math.random()<.5?"white":"black"):first;side=game.active;}
    else if(resultOf(game))return;
    else if(action==="health"){const d=Number($("delta").value);if(Number.isInteger(d))adjust(ids,d);}
    else if(action==="effect")ids.forEach(id=>addEffect(player().pieces[id],$("kind").value,Number($("turns").value),Number($("amount").value)));
    else if(action==="remove")ids.forEach(id=>{const p=player().pieces[id];p.effects=p.effects.filter(e=>e.kind!==$("kind").value);});
    else if(action==="cleanse")message(side===game.active&&ids.length===1&&cleanse(game,ids[0])?"解除しました":"使用条件を満たしていません");
    else if(action==="detail"){const p=player().pieces[target];p.effects=p.effects.filter((e,i)=>{if($("dialog-body").querySelector(`[data-remove="${i}"]`).checked)return false;const t=Number($("dialog-body").querySelector(`[data-turns="${i}"]`).value);const a=$("dialog-body").querySelector(`[data-amount="${i}"]`);if(Number.isInteger(t)&&t>0)e.turns=t;if(a&&Number.isInteger(Number(a.value))&&Number(a.value)>0)e.amount=Number(a.value);return true;});}
    render();
  };
  render();
}

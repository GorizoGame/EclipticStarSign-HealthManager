import { createGame } from "./game.mjs";
import { mountUI } from "./ui.mjs";
const game = createGame();
game.active = Math.random() < .5 ? "white" : "black";
mountUI(game);

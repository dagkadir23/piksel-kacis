// Hud (dokunmatik + klavye) ile Game arasında paylaşılan kontrol durumu.
// *At alanları: tuşa basıldığı an (game.loop.time, ms) — zıplama tamponu ve ateş kenarı için.
export const ctl = {
  left: false, right: false, jump: false, fire: false,
  jumpAt: -1e9, fireAt: -1e9,
};

export function resetCtl() {
  ctl.left = ctl.right = ctl.jump = ctl.fire = false;
  ctl.jumpAt = ctl.fireAt = -1e9;
}

// Boot + main loop.
(async function () {
  Scene.init(document.getElementById('bg'));
  World.init(document.getElementById('stage'));
  await Assets.load();
  Scene.resize();
  document.getElementById('loading').classList.add('done');
  G.load();
  UI.onEvents(G.tick());
  UI.init();
  if (Remote.on) Remote.pull().then((replaced) => { if (replaced) { UI.onEvents(G.tick()); UI.go(G.S.battle ? 'boss' : UI.tab, { instant: true }); UI.render(); } });
  let last = performance.now() / 1000, acc = 0, saveAcc = 0;
  function frame() {
    const t = performance.now() / 1000, dt = Math.min(0.05, t - last); last = t;
    Scene.draw(t);
    World.frame(t, dt);
    UI.paint(t);
    acc += dt; saveAcc += dt;
    if (acc >= 1) {
      acc = 0;
      UI.onEvents(G.tick());
      UI.hud();
      if (UI.signature() !== UI.sig && !UI.anims.length && !document.querySelector('.modal')) UI.render();
    }
    if (saveAcc >= 5) { saveAcc = 0; G.save(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  addEventListener('beforeunload', () => G.save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(true); });
})();

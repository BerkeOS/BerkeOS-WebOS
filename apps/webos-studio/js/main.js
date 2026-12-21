(async () => {
  const boot = document.getElementById('boot');
  const t0 = performance.now();
  try {
    await Aga.fs.load();
    Aga.syncCustomApps();
    Aga.theme.start();
    Aga.player.refresh();
    Aga.shell.start();
    Aga.studio.start();
  } catch (e) {
    console.error(e);
  }
  const wait = Math.max(0, 900 - (performance.now() - t0));
  setTimeout(() => {
    boot.classList.add('done');
    setTimeout(() => boot.remove(), 700);
  }, wait);
})();

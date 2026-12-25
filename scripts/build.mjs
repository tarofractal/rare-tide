import { cp, mkdir, rm } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const at = path => new URL(path, root);
await rm(at('dist/'), { recursive: true, force: true });
await mkdir(at('dist/js/scene/'), { recursive: true });
await cp(at('src/index.html'), at('dist/index.html'));
await cp(at('src/style.css'), at('dist/style.css'));
for (const name of ['depths.webp', 'boats', 'fish', 'angler.png', 'icons.png', 'tide-mark.png', 'ocean-sky.webp', 'ocean-water.webp']) {
  await cp(at('src/assets/' + name), at('dist/assets/' + name), { recursive: true });
}
for (const name of ['app.js', 'quiz.js', 'questions.js', 'history.js', 'sound.js', 'settings.js',
  'fishing.js', 'voyage.js', 'scene/scene.js', 'scene/motion.js', 'scene/sea.js', 'scene/coasts.js', 'scene/celebration.js', 'scene/sharks.js']) {
  await cp(at('src/' + name), at('dist/js/' + name));
}

(() => {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const context = tile.getContext('2d', { alpha: true });
  if (!context) return;
  const image = context.createImageData(tile.width, tile.height);
  let seed = 0x4b1d;
  for (let index = 0; index < image.data.length; index += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const shade = 108 + (seed >>> 24);
    image.data[index] = shade;
    image.data[index + 1] = shade;
    image.data[index + 2] = shade;
    image.data[index + 3] = 28 + ((seed >>> 16) & 31);
  }
  context.putImageData(image, 0, 0);
  const noise = `url("${tile.toDataURL('image/png')}")`;
  document.documentElement.style.setProperty('--film-grain', noise);
  document.querySelector('.grain')?.classList.add('grain-ready');
})();

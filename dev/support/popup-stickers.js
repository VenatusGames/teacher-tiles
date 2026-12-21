import '../shop/sticker-catalog.js?v=individual-artwork';

export const stickerPacks = [
  ...window.TeacherTilesStickerPacks, ...window.TeacherTilesGeneratedStickerPacks
];

// A stable asset key keeps previously saved layouts intact when packs are reordered.
export function stickerKey(item) {
  const value = item.src?.split('?')[0] || item.emoji;
  let hash = 2166136261;
  for (let i=0;i<value.length;i++) hash = Math.imul(hash ^ value.charCodeAt(i),16777619);
  return 'sticker-'+(hash>>>0).toString(36);
}
export function stickerURL(item) {
  if (item.src) return new URL(item.src,new URL('../',import.meta.url)).href;
  const glyph = item.emoji.replaceAll('&','&amp;').replaceAll('<','&lt;');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><text x="60" y="91" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif" font-weight="bold" font-size="'+(glyph.length===2 && /^\d+$/.test(glyph) ? 72 : 90)+'" text-anchor="middle">'+glyph+'</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}

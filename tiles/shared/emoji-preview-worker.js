const size=72,columns=8;
self.onmessage=async ({data:glyphs})=>{
  try{
    const rows=Math.ceil(glyphs.length/columns);
    const canvas=new OffscreenCanvas(columns*size,rows*size);
    const ctx=canvas.getContext('2d');
    ctx.font='56px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    glyphs.forEach((glyph,i)=>{
      const m=ctx.measureText(glyph);
      const w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
      ctx.save();
      ctx.translate((i%columns+.5)*size,(Math.floor(i/columns)+.5)*size);
      const scale=Math.min(1,64/Math.max(1,w),64/Math.max(1,h));
      ctx.scale(scale,scale);
      ctx.shadowColor='white';ctx.shadowBlur=2;
      ctx.fillText(glyph,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
      ctx.restore();
    });
    self.postMessage(await canvas.convertToBlob());
  }catch{self.postMessage(null)}
};

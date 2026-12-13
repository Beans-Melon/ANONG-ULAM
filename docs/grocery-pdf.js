"use strict";
const GroceryPDF = (() => {
  // Each page is a JPEG so local fonts, currency symbols and custom names
  // render identically in PDF readers without downloading fonts.
  function generate(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 1190;
    canvas.height = 1684;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.scale(2, 2);
    const pages = [];
    let y;
    function start() {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0,0,595,842);
      ctx.fillStyle = "#10442e";
      ctx.fillRect(0,0,595,76);
      ctx.fillStyle = "#fffaf0";
      ctx.font = "bold 27px Georgia, serif";
      ctx.fillText("Anong Ulam",36,47);
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("GROCERY LIST",451,44);
      ctx.fillStyle = "#436255";
      ctx.font = "10px sans-serif";
      ctx.fillText("ANONG ULAM    /    Meal planner",36,814);
      ctx.fillText("Page " + (pages.length+1),495,814);
      y = 105;
    }
    function finish() {
      const url = canvas.toDataURL("image/jpeg",0.92);
      if (!url.startsWith("data:image/jpeg;base64,")) throw new Error("JPEG unavailable");
      pages.push(Uint8Array.from(atob(url.split(",")[1]), c => c.charCodeAt(0)));
    }
    start();
    for (const row of text.split(/\r?\n/)) {
      if (!row.trim()) { y += 8; continue; }
      const heading = /^(Ingredients|Remaining known-price subtotal|ANONG.ULAM)/i.test(row);
      const font = heading ? "bold 12px sans-serif" : "11px sans-serif";
      ctx.font = font;
      const lines = [];
      let line = "";
      for (const word of row.trim().split(/ +/)) {
        if (line && ctx.measureText(line+" "+word).width > 508) {
          lines.push(line);
          line = "";
        }
        if (line) line += " ";
        for (const ch of word) {
          if (ctx.measureText(line+ch).width > 508) {
            lines.push(line);
            line = "";
          }
          line += ch;
        }
      }
      lines.push(line);
      if (y + 16*(lines.length-1) + (heading ? 24 : 0) > 782 && y > 105) {
        finish(); start();
      }
      lines.forEach((part,i) => {
        if (y > 782) { finish(); start(); }
        ctx.font = font;
        ctx.fillStyle = heading ? "#135134" : "#1d3028";
        ctx.fillText(part,i ? 50 : 36,y);
        y += 16;
      });
      ctx.fillStyle = "#deebe2";
      ctx.fillRect(36,y-9,523,0.6);
      y += 7;
    }
    finish();
    canvas.width = 0;
    return encode(pages);
  }

  function encode(pages) {
    const chunks = [], offsets = [0];
    let size = 0;
    // All structural strings are ASCII. Offsets count bytes including JPEG data.
    function write(part) { chunks.push(part); size += part.length; }
    function object(id, body) {
      offsets[id] = size;
      write(id+" 0 obj\n"+body+"\nendobj\n");
    }
    write("%PDF-1.4\n");
    object(1,"<< /Type /Catalog /Pages 2 0 R >>");
    const refs = pages.map((_,i) => (4+i*2)+" 0 R").join(" ");
    object(2,`<< /Type /Pages /Count ${pages.length} /Kids [${refs}] >>`);
    const draw = "q 595 0 0 842 0 0 cm /Sheet Do Q\n";
    object(3,`<< /Length ${draw.length} >>\nstream\n${draw}endstream`);
    pages.forEach((bytes,i) => {
      const id = 4+i*2;
      object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Sheet ${id+1} 0 R >> >> /Contents 3 0 R >>`);
      offsets[id+1] = size;
      write(`${id+1} 0 obj\n<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
      write(bytes);
      write("\nendstream\nendobj\n");
    });
    const xref = size;
    write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (const offset of offsets.slice(1)) write(String(offset).padStart(10,"0")+" 00000 n \n");
    write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(chunks,{type:"application/pdf"});
  }

  function save(text, share=false) {
    const name = "ANONG-ULAM-groceries.pdf";
    try {
      const pdf = generate(text);
      if (share && navigator.share && navigator.canShare && typeof File !== "undefined") {
        const files = [new File([pdf],name,{type:pdf.type})];
        if (navigator.canShare({files})) {
          navigator.share({files}).catch(error => {
            if (error.name !== "AbortError") download(pdf,name);
          });
          return;
        }
      }
      download(pdf,name);
    } catch {
      alert("PDF unavailable. Use Copy list to save the grocery list.");
      showGroceryText(text);
    }
  }
  function download(pdf,name) {
    const link = document.createElement("a");
    const url = URL.createObjectURL(pdf);
    link.href = url;
    link.download = name;
    link.target = "_blank";
    link.rel = "noopener";
    document.body.append(link);
    try { link.click(); }
    finally { link.remove(); setTimeout(()=>URL.revokeObjectURL(url),120000); }
  }
  return {generate,save};
})();
if (typeof module !== "undefined") module.exports = GroceryPDF;

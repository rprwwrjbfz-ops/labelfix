"use client";

import { ChangeEvent, DragEvent, PointerEvent, useCallback, useEffect, useRef, useState } from "react";

type Crop = { x: number; y: number; width: number; height: number };
type PdfViewport = { width: number; height: number };
type PdfPage = {
  getViewport: (options: { scale: number }) => PdfViewport;
  render: (options: { canvasContext: CanvasRenderingContext2D; viewport: PdfViewport; transform?: number[] }) => { promise: Promise<void> };
};
type PdfDocument = { numPages: number; getPage: (page: number) => Promise<PdfPage>; destroy: () => Promise<void> };
const DEFAULT_CROP: Crop = { x: 0.2, y: 0.1, width: 0.6, height: 0.8 };

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const pdfRef = useRef<PdfDocument | null>(null);
  const bytesRef = useRef<Uint8Array | null>(null);
  const dragRef = useRef<{ mode: string; startX: number; startY: number; crop: Crop } | null>(null);
  const [fileName, setFileName] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [crop, setCrop] = useState<Crop>(DEFAULT_CROP);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "exporting">("idle");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isOver, setIsOver] = useState(false);

  const resetCrop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return setCrop(DEFAULT_CROP);
    const height = 0.8;
    const width = Math.min(0.82, height * (2 / 3) * (canvas.clientHeight / canvas.clientWidth));
    setCrop({ x: (1 - width) / 2, y: (1 - height) / 2, width, height });
  }, []);

  const renderPage = useCallback(async (page: number) => {
    const pdf = pdfRef.current;
    const canvas = canvasRef.current;
    if (!pdf || !canvas) return;
    const pdfPage = await pdf.getPage(page);
    const base = pdfPage.getViewport({ scale: 1 });
    const maxWidth = Math.min(680, window.innerWidth - 64);
    const scale = Math.min(1.75, maxWidth / base.width);
    const viewport = pdfPage.getViewport({ scale });
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewport.width * pixelRatio);
    canvas.height = Math.floor(viewport.height * pixelRatio);
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not supported in this browser.");
    await pdfPage.render({ canvasContext: context, viewport, transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0] }).promise;
    setPageNumber(page);
    setTimeout(resetCrop, 0);
  }, [resetCrop]);

  const loadFile = useCallback(async (file: File) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) { setError("Please choose a PDF file."); return; }
    setStatus("loading"); setError(""); setSuccess(false);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      await pdfRef.current?.destroy();
      const pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise as PdfDocument;
      pdfRef.current = pdf; bytesRef.current = bytes;
      setFileName(file.name); setPageCount(pdf.numPages); setStatus("ready");
      requestAnimationFrame(() => renderPage(1));
    } catch (caught) {
      console.error(caught); setError("We couldn’t open that PDF. Try a different file or remove its password first."); setStatus("idle");
    }
  }, [renderPage]);

  useEffect(() => () => { void pdfRef.current?.destroy(); }, []);
  function onInput(event: ChangeEvent<HTMLInputElement>) { const file = event.target.files?.[0]; if (file) void loadFile(file); event.target.value = ""; }
  function onDrop(event: DragEvent<HTMLButtonElement>) { event.preventDefault(); setIsOver(false); const file = event.dataTransfer.files?.[0]; if (file) void loadFile(file); }
  function startCropDrag(event: PointerEvent<HTMLDivElement | HTMLSpanElement>, mode: string) { event.preventDefault(); event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); dragRef.current = { mode, startX: event.clientX, startY: event.clientY, crop }; }
  function moveCrop(event: PointerEvent<HTMLDivElement | HTMLSpanElement>) {
    const drag = dragRef.current; const box = previewRef.current; if (!drag || !box) return;
    const dx = (event.clientX - drag.startX) / box.clientWidth; const dy = (event.clientY - drag.startY) / box.clientHeight;
    if (drag.mode === "move") { setCrop({ ...drag.crop, x: Math.max(0, Math.min(1 - drag.crop.width, drag.crop.x + dx)), y: Math.max(0, Math.min(1 - drag.crop.height, drag.crop.y + dy)) }); return; }
    const anchorX = drag.mode.includes("w") ? drag.crop.x + drag.crop.width : drag.crop.x;
    const anchorY = drag.mode.includes("n") ? drag.crop.y + drag.crop.height : drag.crop.y;
    const pointerX = drag.mode.includes("w") ? drag.crop.x + dx : drag.crop.x + drag.crop.width + dx;
    let width = Math.max(54 / box.clientWidth, Math.abs(pointerX - anchorX));
    let height = (width * box.clientWidth * 1.5) / box.clientHeight;
    width = Math.min(width, drag.mode.includes("w") ? anchorX : 1 - anchorX);
    height = Math.min(height, drag.mode.includes("n") ? anchorY : 1 - anchorY);
    width = Math.min(width, (height * box.clientHeight / 1.5) / box.clientWidth);
    height = (width * box.clientWidth * 1.5) / box.clientHeight;
    setCrop({ x: drag.mode.includes("w") ? anchorX - width : anchorX, y: drag.mode.includes("n") ? anchorY - height : anchorY, width, height });
  }

  async function exportPdf() {
    const pdf = pdfRef.current; if (!pdf) return;
    setStatus("exporting"); setError(""); setSuccess(false);
    try {
      const pdfPage = await pdf.getPage(pageNumber); const viewport = pdfPage.getViewport({ scale: 300 / 72 });
      const source = document.createElement("canvas"); source.width = Math.ceil(viewport.width); source.height = Math.ceil(viewport.height);
      const sourceContext = source.getContext("2d", { alpha: false }); if (!sourceContext) throw new Error("Canvas is not supported.");
      await pdfPage.render({ canvasContext: sourceContext, viewport }).promise;
      const output = document.createElement("canvas"); output.width = 1200; output.height = 1800;
      const outputContext = output.getContext("2d", { alpha: false }); if (!outputContext) throw new Error("Canvas is not supported.");
      outputContext.fillStyle = "#fff"; outputContext.fillRect(0, 0, 1200, 1800); outputContext.imageSmoothingEnabled = true; outputContext.imageSmoothingQuality = "high";
      outputContext.drawImage(source, crop.x * source.width, crop.y * source.height, crop.width * source.width, crop.height * source.height, 0, 0, 1200, 1800);
      const { PDFDocument } = await import("pdf-lib"); const result = await PDFDocument.create();
      const png = await result.embedPng(output.toDataURL("image/png")); const page = result.addPage([288, 432]); page.drawImage(png, { x: 0, y: 0, width: 288, height: 432 });
      result.setTitle("4×6 Shipping Label"); result.setCreator("LabelFix"); const outputBytes = await result.save();
      const url = URL.createObjectURL(new Blob([outputBytes as BlobPart], { type: "application/pdf" })); const link = document.createElement("a"); link.href = url; link.download = `${fileName.replace(/\.pdf$/i, "")}-4x6.pdf`; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); setSuccess(true); setStatus("ready");
    } catch (caught) { console.error(caught); setError("Something went wrong while creating the label. Please try again."); setStatus("ready"); }
  }

  function clearFile() { void pdfRef.current?.destroy(); pdfRef.current = null; bytesRef.current = null; setFileName(""); setPageCount(0); setPageNumber(1); setError(""); setSuccess(false); setStatus("idle"); }

  return <main>
    <header className="nav-shell"><a className="brand" href="#top" aria-label="LabelFix home"><span className="brand-mark" aria-hidden="true">LF</span><span>LabelFix</span></a><div className="privacy-pill"><span className="privacy-dot" aria-hidden="true" />Your label stays on your device</div></header>
    <section className={`hero ${status !== "idle" ? "has-file" : ""}`} id="top">
      <div className="eyebrow"><span>100% browser-based</span><span>•</span><span>Free to use</span></div><h1>Fix Any Shipping Label<br />for a <em>4×6 Thermal Printer</em></h1><p className="subhead">Upload your shipping label PDF, crop it, and download a print-ready 4×6 PDF. Free and private.</p>
      {status === "idle" || status === "loading" ? <div className="workspace-card"><div className="workspace-head"><div><span className="step-number">1</span><span className="step-label">Upload your label</span></div><span className="local-note">Processed locally</span></div><button className={`drop-zone ${isOver ? "drag-over" : ""}`} type="button" onClick={() => inputRef.current?.click()} onDragEnter={(e) => { e.preventDefault(); setIsOver(true); }} onDragOver={(e) => e.preventDefault()} onDragLeave={() => setIsOver(false)} onDrop={onDrop} disabled={status === "loading"}><span className="upload-icon" aria-hidden="true">{status === "loading" ? "···" : "↑"}</span><strong>{status === "loading" ? "Opening your PDF…" : "Drop your PDF here"}</strong><span>{status === "loading" ? "This happens on your device" : "or click to choose a file"}</span><small>PDF only · Your file never leaves this browser</small></button><input ref={inputRef} className="visually-hidden" type="file" accept="application/pdf,.pdf" onChange={onInput} aria-label="Choose a PDF file" />{error && <p className="error-message" role="alert">{error}</p>}</div> :
      <div className="editor-card"><div className="editor-topbar"><div className="file-info"><span className="file-badge">PDF</span><div><strong>{fileName}</strong><small>{pageCount} {pageCount === 1 ? "page" : "pages"} · stays on this device</small></div></div><button className="text-button" type="button" onClick={clearFile}>Choose another PDF</button></div><div className="editor-body"><div className="preview-panel"><div className="panel-heading"><div><span className="step-number">2</span><span className="step-label">Crop the label</span></div><button type="button" className="reset-button" onClick={resetCrop}>Reset crop</button></div><p className="crop-help">Drag the frame over your label. Use a corner to resize it.</p><div className="paper-wrap"><div className="pdf-preview" ref={previewRef}><canvas ref={canvasRef} aria-label={`Preview of page ${pageNumber}`} /><div className="crop-shade crop-top" style={{ height: `${crop.y * 100}%` }} /><div className="crop-shade crop-bottom" style={{ top: `${(crop.y + crop.height) * 100}%` }} /><div className="crop-shade crop-left" style={{ top: `${crop.y * 100}%`, height: `${crop.height * 100}%`, width: `${crop.x * 100}%` }} /><div className="crop-shade crop-right" style={{ top: `${crop.y * 100}%`, left: `${(crop.x + crop.width) * 100}%`, height: `${crop.height * 100}%` }} /><div className="crop-box" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.width * 100}%`, height: `${crop.height * 100}%` }} onPointerDown={(e) => startCropDrag(e, "move")} onPointerMove={moveCrop} onPointerUp={() => { dragRef.current = null; }}><span className="crop-tag">4 × 6</span>{(["nw", "ne", "sw", "se"] as const).map((corner) => <span key={corner} className={`crop-handle ${corner}`} onPointerDown={(e) => startCropDrag(e, corner)} onPointerMove={moveCrop} onPointerUp={() => { dragRef.current = null; }} />)}</div></div></div>{pageCount > 1 && <div className="page-controls"><button type="button" disabled={pageNumber === 1} onClick={() => void renderPage(pageNumber - 1)}>← Previous</button><span>Page {pageNumber} of {pageCount}</span><button type="button" disabled={pageNumber === pageCount} onClick={() => void renderPage(pageNumber + 1)}>Next →</button></div>}</div>
      <aside className="export-panel"><div><span className="step-number">3</span><span className="step-label">Download</span></div><div className="label-miniature"><div className="mini-lines"><i /><i /><i /></div><div className="mini-barcode">|||| ||| || |||| |</div><span>4 × 6 in</span></div><h3>Ready for your printer</h3><p>Your crop will fill a true 4×6-inch PDF page at 300 DPI.</p><dl><div><dt>Page size</dt><dd>4 × 6 inches</dd></div><div><dt>Quality</dt><dd>300 DPI</dd></div><div><dt>Privacy</dt><dd>Local only</dd></div></dl><button className="download-button" type="button" onClick={() => void exportPdf()} disabled={status === "exporting"}>{status === "exporting" ? "Creating your label…" : "Download 4×6 PDF"}<span aria-hidden="true">↓</span></button>{success && <p className="success-message" role="status">Your 4×6 PDF is ready.</p>}{error && <p className="error-message" role="alert">{error}</p>}</aside></div></div>}
      <p className="compatibility">Works with labels from <strong>Etsy</strong>, <strong>Amazon</strong>, <strong>eBay</strong>, <strong>Poshmark</strong>, <strong>Mercari</strong>, and more.</p>
    </section>
    <section className="how-it-works" aria-labelledby="how-title"><p className="section-kicker">QUICK &amp; SIMPLE</p><h2 id="how-title">From awkward PDF to perfect label</h2><div className="steps"><article><span>01</span><h3>Upload</h3><p>Choose any shipping-label PDF from your device.</p></article><article><span>02</span><h3>Crop</h3><p>Frame only the label area you want to print.</p></article><article><span>03</span><h3>Download</h3><p>Get a true 4×6-inch PDF, ready for your printer.</p></article></div></section>
    <section className="privacy-section"><span className="shield" aria-hidden="true">✓</span><div><p className="section-kicker">PRIVATE BY DESIGN</p><h2>Your label stays on your device.</h2><p>LabelFix works entirely inside your browser. Your PDFs are never uploaded, stored, or seen by us.</p></div></section>
    <footer><a className="brand footer-brand" href="#top"><span className="brand-mark">LF</span><span>LabelFix</span></a><p>Made for sellers who just want the label to print right.</p><p>Private by design. No uploads. No accounts.</p></footer>
  </main>;
}

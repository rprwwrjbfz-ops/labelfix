# LabelFix

LabelFix turns the label area of a shipping-label PDF into a true 4×6-inch, 300-DPI PDF for thermal printers.

Everything happens locally in the browser. Customer PDFs are never uploaded or stored, and the app has no accounts, database, payments, or application backend.

## Run locally

Requirements: Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

To make a production build and run the automated page check:

```bash
npm test
```

## How to use

1. Drop a PDF onto the upload area or choose one from your device.
2. Drag the green 4×6 frame over the shipping label. Drag a corner to resize it.
3. If the PDF has multiple pages, choose the page containing the label.
4. Select **Download 4×6 PDF**.

The downloaded PDF has a 288×432-point page (exactly 4×6 inches) with a 1200×1800-pixel label image, equivalent to 300 DPI.

## Deploy free with Cloudflare

The included build is compatible with Cloudflare Workers/Pages through vinext.

1. Push this project to a GitHub repository.
2. In Cloudflare, create a Workers & Pages project from that repository.
3. Use `npm run build` as the build command and `dist` as the output directory.
4. Set `NEXT_PUBLIC_SITE_URL` to the final public URL so social preview links use the correct origin.
5. Deploy. No server secrets, database, or storage bindings are needed.

You can also deploy directly through OpenAI Sites when available in Codex.

## Privacy notes

- PDF.js reads and renders the selected PDF inside the browser.
- pdf-lib creates the corrected PDF inside the browser.
- No analytics or third-party upload service is included.
- Refreshing or closing the page removes the in-memory PDF.

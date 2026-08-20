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

The project produces a standard static Vite build that Cloudflare Pages can serve directly. It does not require Pages Functions, Workers, or environment variables.

1. Push this project to a GitHub repository.
2. In Cloudflare, choose **Workers & Pages → Create → Pages → Connect to Git** and select the repository.
3. Choose the **React (Vite)** framework preset, or enter these settings manually:
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: leave blank unless this project is inside a monorepo
4. Deploy. No server secrets, compatibility flags, database, or storage bindings are needed.

Cloudflare will rebuild and publish the site whenever the connected GitHub branch changes.

## Privacy notes

- PDF.js reads and renders the selected PDF inside the browser.
- pdf-lib creates the corrected PDF inside the browser.
- No analytics or third-party upload service is included.
- Refreshing or closing the page removes the in-memory PDF.

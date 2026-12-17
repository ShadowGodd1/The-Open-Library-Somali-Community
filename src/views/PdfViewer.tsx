import { useCallback, useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfViewerLabels {
  loading: string;
  error: string;
  prev: string;
  next: string;
  zoomIn: string;
  zoomOut: string;
  pageOf: string;
  download: string;
  retry: string;
}

function fill(template: string, page: number, total: number): string {
  return template.replace("{page}", String(page)).replace("{total}", String(total));
}

/**
 * Lightweight same-origin PDF reader built on PDF.js.
 * PDFs are rendered page-by-page to a canvas; the original file stays downloadable.
 */
export default function PdfViewer({
  url,
  title,
  labels,
  downloadHref,
}: {
  url: string;
  title: string;
  labels: PdfViewerLabels;
  downloadHref?: string;
}) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [pageInput, setPageInput] = useState("1");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setDoc(null);
    setNumPages(0);
    setPage(1);
    setPageInput("1");
    setZoom(1);
    const task = pdfjsLib.getDocument({
      url,
      withCredentials: false,
      cMapUrl: "/pdfjs/cmaps/",
      cMapPacked: true,
      standardFontDataUrl: "/pdfjs/standard_fonts/",
      wasmUrl: "/pdfjs/wasm/",
      iccUrl: "/pdfjs/iccs/",
    });
    task.promise
      .then((loaded) => {
        if (cancelled) {
          void loaded.cleanup();
          return;
        }
        setDoc(loaded);
        setNumPages(loaded.numPages);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
      void task.destroy();
    };
  }, [url, attempt]);

  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    (async () => {
      try {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const pdfPage = await doc.getPage(page);
        if (cancelled) return;
        const unscaled = pdfPage.getViewport({ scale: 1 });
        const availableWidth = Math.max(280, Math.min(stageRef.current?.clientWidth ?? 860, 1400));
        const fitScale = availableWidth / unscaled.width;
        const viewport = pdfPage.getViewport({ scale: fitScale * zoom });
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const context = canvas.getContext("2d");
        if (!context) return;
        renderTaskRef.current?.cancel();
        const renderTask = pdfPage.render({
          canvas,
          canvasContext: context,
          viewport,
          transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
        });
        renderTaskRef.current = renderTask;
        await renderTask.promise;
      } catch (error) {
        const name = (error as { name?: string } | null)?.name;
        if (name !== "RenderingCancelledException" && !cancelled) {
          // Keep the document controls available; a later page change can retry rendering.
        }
      }
    })();
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [doc, page, zoom]);

  const goToPage = useCallback(
    (next: number) => {
      if (!numPages) return;
      const bounded = Math.min(Math.max(next, 1), numPages);
      setPage(bounded);
      setPageInput(String(bounded));
      stageRef.current?.scrollIntoView({ block: "nearest" });
    },
    [numPages],
  );

  useEffect(() => {
    if (status !== "ready") return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        goToPage(page + 1);
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        goToPage(page - 1);
      } else if (event.key === "+" || event.key === "=") {
        setZoom((value) => Math.min(3, Number((value + 0.25).toFixed(2))));
      } else if (event.key === "-") {
        setZoom((value) => Math.max(0.5, Number((value - 0.25).toFixed(2))));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goToPage, page, status]);

  return (
    <div className="pdf-viewer" aria-label={title}>
      <div className="pdf-toolbar" role="toolbar" aria-label={title}>
        <div className="pdf-toolbar-group">
          <button type="button" onClick={() => goToPage(page - 1)} disabled={status !== "ready" || page <= 1} aria-label={labels.prev}>
            ←
          </button>
          <form
            className="pdf-page-form"
            onSubmit={(event) => {
              event.preventDefault();
              const parsed = Number(pageInput);
              if (Number.isFinite(parsed)) goToPage(Math.round(parsed));
              else setPageInput(String(page));
            }}
          >
            <input
              type="text"
              inputMode="numeric"
              aria-label={fill(labels.pageOf, page, numPages || 1)}
              value={pageInput}
              disabled={status !== "ready"}
              onChange={(event) => setPageInput(event.target.value.replace(/\D/g, ""))}
            />
            <span aria-hidden="true">/ {numPages || "…"}</span>
          </form>
          <button type="button" onClick={() => goToPage(page + 1)} disabled={status !== "ready" || page >= numPages} aria-label={labels.next}>
            →
          </button>
        </div>
        <span className="pdf-page-status" role="status">
          {numPages > 0 ? fill(labels.pageOf, page, numPages) : ""}
        </span>
        <div className="pdf-toolbar-group">
          <button
            type="button"
            onClick={() => setZoom((value) => Math.max(0.5, Number((value - 0.25).toFixed(2))))}
            disabled={status !== "ready"}
            aria-label={labels.zoomOut}
          >
            −
          </button>
          <span className="pdf-zoom" aria-hidden="true">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((value) => Math.min(3, Number((value + 0.25).toFixed(2))))}
            disabled={status !== "ready"}
            aria-label={labels.zoomIn}
          >
            +
          </button>
          {downloadHref && (
            <a className="pdf-download" href={downloadHref} download>
              ↓ <span>{labels.download}</span>
            </a>
          )}
        </div>
      </div>

      {status === "loading" && <p className="pdf-status" role="status">{labels.loading}</p>}
      {status === "error" && (
        <div className="pdf-status pdf-status-error" role="alert">
          <p>{labels.error}</p>
          <button type="button" className="btn btn-outline btn-small" onClick={() => setAttempt((value) => value + 1)}>
            {labels.retry}
          </button>
        </div>
      )}
      <div className={status === "error" ? "pdf-stage is-hidden" : "pdf-stage"} ref={stageRef}>
        <canvas ref={canvasRef} role="img" aria-label={numPages ? `${title} — ${page}/${numPages}` : title} />
      </div>
    </div>
  );
}

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import AdminView from "./views/AdminView";
import { catalogue } from "./data/catalogue";

vi.mock("./views/PdfViewer", () => ({
  default: () => null,
}));

const textItem = catalogue.find((item) => Boolean(item.textUrl) && item.filter === "Qoraal") ?? catalogue[0];
const itemPageTarget = catalogue.find((item) => item.title === "Daba Huwan") ?? catalogue[0];
const savedTarget = catalogue.find((item) => item.code !== textItem.code) ?? catalogue[0];

function go(hash: string) {
  act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function selectTextMode() {
  const button = Array.from(document.querySelectorAll<HTMLButtonElement>(".reader-mode-switch button")).find(
    (candidate) => candidate.textContent?.trim() === "Qoraal" && candidate.getAttribute("aria-pressed") !== "true",
  );
  if (button) fireEvent.click(button);
}

function textPagesResponse() {
  return jsonResponse({
    pages: [
      { label: "Bogga 1", lines: ["Qoraalka koowaad ee buugga."] },
      { label: "Bogga 2", lines: ["Qoraalka labaad ee buugga."] },
      { label: "Bogga 3", lines: ["Qoraalka saddexaad ee buugga."] },
    ],
  });
}

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = "";
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  URL.createObjectURL = vi.fn(() => "blob:olsc-test");
  URL.revokeObjectURL = vi.fn();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("home and navigation", () => {
  it("renders the Somali-first home page with real shelf items and routes to collections", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Xusuusta waa la wadaagaa.");
    expect(screen.getByRole("heading", { name: "Ka soo bax shelf-ka maanta." })).toBeInTheDocument();
    expect(document.querySelectorAll(".book").length).toBe(5);
    expect(document.querySelector(".book .cv-thumb")).not.toBeNull();

    const collectionsLink = within(screen.getByRole("navigation")).getByRole("link", { name: "Ururinta" });
    expect(collectionsLink).toHaveAttribute("href", "#/collections");
    go("#/collections");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ururinta.");
    expect(document.querySelectorAll(".collection-page-card").length).toBeGreaterThanOrEqual(6);
  });

  it("switches to Arabic with full RTL direction", () => {
    render(<App />);
    const select = screen.getByRole("combobox", { name: "Luqadda" });
    fireEvent.change(select, { target: { value: "ar" } });
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.documentElement.lang).toBe("ar");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("الذاكرة تُشارَك.");
  });

  it("submits a home search to the full search page with the query", async () => {
    render(<App />);
    const input = screen.getByRole("searchbox", { name: "Raadi kaydka" });
    fireEvent.change(input, { target: { value: "Hadraawi" } });
    fireEvent.click(screen.getByRole("button", { name: "Raadi" }));
    expect(window.location.hash).toBe("#/search?q=Hadraawi");
    go("#/search?q=Hadraawi");
    expect((await screen.findAllByText(/Daba Huwan/)).length).toBeGreaterThan(0);
    expect(document.querySelectorAll(".page-result-row").length).toBeGreaterThan(0);
    expect((screen.getByRole("searchbox", { name: "Raadi kaydka" }) as HTMLInputElement).value).toBe("Hadraawi");
  });
});

describe("search page", () => {
  it("lists the full real catalogue and filters by material type", () => {
    window.location.hash = "#/search";
    render(<App />);
    expect(screen.getByText(`${catalogue.length} natiijo`)).toBeInTheDocument();
    const audioCount = catalogue.filter((item) => item.filter === "Cod").length;
    fireEvent.click(screen.getByRole("button", { name: "Cod" }));
    expect(screen.getByText(`${audioCount} natiijo`)).toBeInTheDocument();
    expect(document.querySelectorAll(".page-result-row").length).toBe(Math.min(audioCount, 60));
  });

  it("shows full-text page results and links straight to the matching reader page", async () => {
    window.location.hash = "#/search?q=Hadraawi";
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).startsWith("/api/search/text?")) {
        return jsonResponse({
          query: "Hadraawi",
          totalMatches: 2,
          totalItems: 1,
          results: [
            {
              code: textItem.code,
              page: 2,
              pageLabel: "Bogga 2",
              snippet: "Maxamad Ibrahim Warsame Hadraawi …",
              matches: 3,
              title: textItem.title,
              typeName: textItem.typeName,
            },
          ],
        });
      }
      return jsonResponse({ error: "not_found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(screen.getByRole("heading", { level: 2, name: "Gudaha qoraallada." })).toBeInTheDocument();
    const link = await screen.findByRole("link", { name: /Hadraawi/ });
    expect(link).toHaveAttribute("href", `#/read/${encodeURIComponent(textItem.code)}?page=2`);
    expect(screen.getByText("2 bog oo ku jira 1 qoraal")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/search/text?q=Hadraawi&limit=24",
      expect.objectContaining({ headers: expect.objectContaining({ Accept: "application/json" }) }),
    );
  });
});

describe("item page", () => {
  it("shows details tabs, citation styles, a download link and sends an issue report", async () => {
    window.location.hash = `#/item/${encodeURIComponent(itemPageTarget.code)}`;
    const fetchMock = vi.fn(async () => jsonResponse({ id: "rpt_1", reference: "OLSC·RPT·123456", state: "open" }, 201));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(screen.getByRole("heading", { level: 1, name: itemPageTarget.title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Soo deji faylka" })).toHaveAttribute(
      "href",
      `/api/download/${encodeURIComponent(itemPageTarget.code)}`,
    );
    expect(screen.getByRole("tab", { name: "Tixraac" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Tixraac" }));
    fireEvent.click(screen.getByRole("button", { name: "MLA" }));
    expect(screen.getByText(/Open Library of Somali Community/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Soo sheeg khalad/ }));
    fireEvent.change(screen.getByLabelText("Faahfaahin"), { target: { value: "Bogga 3 wuu maqan yahay." } });
    fireEvent.click(screen.getByRole("button", { name: "Dir warbixinta" }));

    expect(await screen.findByText(/OLSC·RPT·123456/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/items/${encodeURIComponent(itemPageTarget.code)}/report`,
      expect.objectContaining({ method: "POST" }),
    );
  });
});

describe("reader, media modes and offline list", () => {
  it("loads the full text, paginates, switches to serif, marks offline and lists it on the saved page", async () => {
    window.location.hash = `#/read/${encodeURIComponent(textItem.code)}`;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (textItem.textUrl && String(input) === textItem.textUrl) return textPagesResponse();
      return jsonResponse({ error: "not_found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    selectTextMode();

    expect(await screen.findByText("Bogga 1 / 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Soo deji faylka" })).toHaveAttribute(
      "href",
      `/api/download/${encodeURIComponent(textItem.code)}`,
    );

    fireEvent.click(screen.getByRole("button", { name: "Serif" }));
    expect(screen.getByRole("button", { name: "Serif" })).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("olsc:readerFont")).toBe("serif");
    expect(document.querySelector(".reader-view")).toHaveClass("reader-font-serif");

    fireEvent.click(screen.getByRole("button", { name: /Dambe/ }));
    expect(screen.getByText("Bogga 2 / 3")).toBeInTheDocument();
    expect(window.localStorage.getItem(`olsc:read:${textItem.code}`)).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: "Kaydi offline" }));
    expect(screen.getByRole("button", { name: "Waa lagu kaydiyay offline" })).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(window.localStorage.getItem("olsc:offline") ?? "[]")).toContain(textItem.code);

    go("#/saved");
    expect(screen.getByRole("heading", { name: "Diyaar u ah in offline la akhriyo" })).toBeInTheDocument();
    expect(
      within(document.querySelector(".offline-section") as HTMLElement).getAllByText(textItem.title).length,
    ).toBeGreaterThan(0);
  });

  it("opens a direct text page from a full-text search link even when a PDF is available", async () => {
    window.location.hash = `#/read/${encodeURIComponent(textItem.code)}?page=2`;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (textItem.textUrl && String(input) === textItem.textUrl) return textPagesResponse();
      return jsonResponse({ error: "not_found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    expect(await screen.findByText("Bogga 2 / 3")).toBeInTheDocument();
    expect(document.querySelector(".reader-mode-text")).not.toBeNull();
    expect(window.localStorage.getItem(`olsc:read:${textItem.code}`)).toBe("1");
  });

  it("restores server reading progress and syncs page turns for a signed-in reader", async () => {
    window.localStorage.setItem(
      "olsc:auth",
      JSON.stringify({ token: "tok_reader", user: { id: "usr_2", displayName: "Ayaan", roles: ["member"] } }),
    );
    window.location.hash = `#/read/${encodeURIComponent(textItem.code)}`;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (textItem.textUrl && url === textItem.textUrl) return textPagesResponse();
      if (url === "/api/me/saved" && method === "GET") return jsonResponse({ codes: [] });
      if (url === "/api/me/progress" && method === "GET") {
        return jsonResponse({ progress: [{ code: textItem.code, page: 2 }] });
      }
      if (url.startsWith("/api/me/progress/") && method === "PUT") {
        return jsonResponse({ code: textItem.code, page: 1 });
      }
      return jsonResponse({ error: "not_found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    selectTextMode();

    expect(await screen.findByText("Bogga 3 / 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Hore/ }));
    expect(screen.getByText("Bogga 2 / 3")).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/me/progress/${encodeURIComponent(textItem.code)}`,
        expect.objectContaining({ method: "PUT", body: JSON.stringify({ page: 1 }) }),
      );
    });
  });

  it("shows an image-appropriate viewer with download for image items", () => {
    const imageItem = catalogue.find((item) => item.filter === "Sawir" && Boolean(item.thumbnailUrl));
    expect(imageItem).toBeTruthy();
    window.location.hash = `#/read/${encodeURIComponent(imageItem!.code)}`;
    render(<App />);
    expect(document.querySelector(".reader-mode-image")).not.toBeNull();
    expect(document.querySelector(".media-image .reader-image img")).not.toBeNull();
    const links = screen.getAllByRole("link", { name: "Soo deji faylka" });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]).toHaveAttribute("href", `/api/download/${encodeURIComponent(imageItem!.code)}`);
  });
});

describe("contribution wizard", () => {
  it("validates the title, uploads the file, submits to the API and shows the reference", async () => {
    window.location.hash = "#/contribute";
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/contributions/sub_1/file")) {
        return jsonResponse({ file: { name: "cajalad.txt", size: 10, sha256: "a".repeat(64), mime: "text/plain" } }, 201);
      }
      return jsonResponse({ id: "sub_1", reference: "OLSC·SUB·654321", state: "submitted" }, 201);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /SII WAD/ }));
    expect(screen.getByRole("heading", { name: "Wax yar nooga sheeg." })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /SII WAD/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Fadlan ku qor cinwaanka ama magaca.");

    fireEvent.change(screen.getByLabelText(/CINWAANKA AMA MAGACA/), { target: { value: "Cajaladdii awoowe" } });
    const fileInput = document.querySelector(".contribute-file input[type=file]") as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(["hello OLSC"], "cajalad.txt", { type: "text/plain" })] },
    });
    expect(screen.getByText("cajalad.txt")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /SII WAD/ }));
    expect(screen.getByRole("heading", { name: "Yaa oggolaan kara wadaagista?" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /DIR CODSIGA/ }));
    expect(await screen.findByRole("heading", { name: "Waad ku mahadsan tahay ilaalinta xusuusta." })).toBeInTheDocument();
    expect(screen.getByText("OLSC·SUB·654321")).toBeInTheDocument();
    expect(screen.queryByText(/faylka lama soo dirin karin/)).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/contributions", expect.objectContaining({ method: "POST" }));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/contributions/sub_1/file?name=cajalad.txt",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("stays on the rights step and reports an error when the API is unreachable", async () => {
    window.location.hash = "#/contribute";
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /SII WAD/ }));
    fireEvent.change(screen.getByLabelText("CINWAANKA AMA MAGACA"), { target: { value: "Cajaladdii awoowe" } });
    fireEvent.click(screen.getByRole("button", { name: /SII WAD/ }));
    fireEvent.click(screen.getByRole("button", { name: /DIR CODSIGA/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Codsiga lama dirin karin.");
    expect(screen.getByRole("heading", { name: "Yaa oggolaan kara wadaagista?" })).toBeInTheDocument();
  });
});

describe("member account sync", () => {
  it("keeps saves local and explains that account sign-in is not configured yet", () => {
    window.location.hash = "#/saved";
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ error: "not_found" }, 404)));
    render(<App />);

    expect(screen.getByRole("heading", { name: "Sii wad liisteydaada." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Galitaanka akoonka lama hawlgelin." })).toBeInTheDocument();
    expect(screen.getByText(/Iimayl ama lambar taleefan lama xiriirin/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Iimayl ama lambar")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Koodka 6-lambarka ah" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Koodkaaga/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Soo dir koodka/ })).not.toBeInTheDocument();
  });

  it("merges server saves, shows contributions and syncs removals for an existing authenticated session", async () => {
    window.localStorage.setItem(
      "olsc:auth",
      JSON.stringify({ token: "tok_member", user: { id: "usr_1", displayName: "Ayaan", roles: ["member"] } }),
    );
    window.location.hash = "#/saved";
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url === "/api/me/saved" && method === "GET") return jsonResponse({ codes: [savedTarget.code] });
      if (url.startsWith("/api/me/saved/") && method === "DELETE") return jsonResponse({ codes: [] });
      if (url === "/api/me/contributions") {
        return jsonResponse({
          contributions: [
            {
              id: "sub_9",
              reference: "OLSC·SUB·999999",
              type: "Cod ama wareysi",
              title: "My family tape",
              state: "in_review",
              file_name: "tape.txt",
              file_size: 10,
              decision_notes: "Checking consent",
              created_at: "2026-12-17 01:00:00",
              updated_at: "2026-12-17 01:00:00",
            },
          ],
        });
      }
      return jsonResponse({ error: "not_found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(screen.getByRole("heading", { name: "Sii wad liisteydaada." })).toBeInTheDocument();
    expect(await screen.findByText("Waxaad ku galay Ayaan")).toBeInTheDocument();
    expect(await screen.findByText("Liisteyda waa la isku waafajiyay.")).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem("olsc:saved") ?? "[]")).toContain(savedTarget.code);
    expect((await screen.findAllByText(savedTarget.title)).length).toBeGreaterThan(0);
    expect(await screen.findByText("My family tape")).toBeInTheDocument();
    expect(screen.getByText(/Checking consent/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ka saar liisteyda" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/me/saved/${encodeURIComponent(savedTarget.code)}`,
        expect.objectContaining({ method: "DELETE", headers: expect.objectContaining({ Authorization: "Bearer tok_member" }) }),
      );
    });
  });
});

describe("staff console", () => {
  it("shows a notice instead of simulated sign-in when staff auth is not configured", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ error: "not_found" }, 404)));
    render(<AdminView locale="en" />);

    expect(await screen.findByRole("heading", { name: "Staff sign-in is not configured yet." })).toBeInTheDocument();
    expect(screen.getByText(/Email and phone verification has not been connected/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Email or phone")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Send code/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/6-digit code/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Your code/)).not.toBeInTheDocument();
    expect(screen.queryByText(/admin@olsc\.org/)).not.toBeInTheDocument();
  });

  it("lets an existing authenticated staff session list contributions and moderate one", async () => {
    const staffUser = { id: "usr_admin", displayName: "admin", roles: ["admin", "reviewer", "cataloguer", "member"] };
    window.localStorage.setItem("olsc:auth", JSON.stringify({ token: "tok_test", user: staffUser }));
    let contributions = [
      {
        id: "sub_1",
        reference: "OLSC·SUB·111111",
        type: "Book or document",
        title: "Grandfather's tape",
        creator: "Ayaan",
        place: "Burao",
        description: "A family recording.",
        file_name: "",
        rights_choice: "My family holds it",
        consent: "",
        state: "submitted",
        decision_notes: null,
        created_at: "2026-12-17 01:00:00",
        updated_at: "2026-12-17 01:00:00",
      },
    ];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url === "/api/me") return jsonResponse({ user: staffUser });
      if (url === "/api/contributions" && method === "GET") return jsonResponse({ contributions });
      if (url === "/api/contributions/sub_1" && method === "PATCH") {
        const body = JSON.parse(String(init?.body ?? "{}"));
        contributions = [{ ...contributions[0], state: body.state, decision_notes: body.notes }];
        return jsonResponse({ contribution: contributions[0] });
      }
      if (url === "/api/reports") return jsonResponse({ reports: [] });
      if (url === "/api/audit") return jsonResponse({ entries: [] });
      if (url === "/api/health") return jsonResponse({ ok: true, service: "olsc-api", version: "1.0.0", works: catalogue.length });
      return jsonResponse({ error: "not_found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminView locale="en" />);

    expect(await screen.findByText(/Signed in as admin/)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Grandfather's tape" })).toBeInTheDocument();

    const panel = screen.getByRole("tabpanel");
    fireEvent.change(within(panel).getByLabelText("Status"), { target: { value: "approved" } });
    fireEvent.change(within(panel).getByLabelText("Note"), { target: { value: "Rights confirmed." } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Saved" })).toBeInTheDocument();
    });
    expect(screen.getByText("Approved", { selector: ".state-pill" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/contributions/sub_1",
      expect.objectContaining({ method: "PATCH", headers: expect.objectContaining({ Authorization: "Bearer tok_test" }) }),
    );
  });
});

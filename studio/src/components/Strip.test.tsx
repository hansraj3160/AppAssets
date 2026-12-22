import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StudioActionsContext } from "../context/StudioContext";
import {
  createMockCaptures,
  createMockDesign,
  createMockDeviceSpec,
  createMockManifest,
} from "../test/fixtures";
import { Strip } from "./Strip";
import type { StripProps } from "./strip/helpers";

const mockApiFetch = vi.fn();

vi.mock("../lib/api", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

vi.mock("../lib/analytics", () => ({
  trackAppImported: vi.fn(),
  trackAssetDownloaded: vi.fn(),
  trackExport: vi.fn(),
}));

function createStripProps(overrides: Partial<StripProps> = {}): StripProps {
  const design = createMockDesign();
  const manifest = createMockManifest({ design });
  return {
    manifest,
    design,
    captures: createMockCaptures(),
    spec: createMockDeviceSpec(),
    locale: "en-US",
    background: "#0E1B2A",
    frameUrl: "/frames/17-pro-silver.png",
    fontFamily: '"DM Sans", system-ui, sans-serif',
    copy: {},
    onCopy: vi.fn(),
    order: [],
    onReorder: vi.fn(),
    template: "",
    layout: "classic",
    screenOnly: false,
    sceneLayouts: {},
    onSceneLayout: vi.fn(),
    sceneBackgrounds: {},
    onSceneBackground: vi.fn(),
    sceneBadges: {},
    onSceneBadge: vi.fn(),
    onRefresh: vi.fn(async () => {}),
    onToast: vi.fn(),
    ...overrides,
  };
}

function StatefulTransformStrip({
  onUpdate,
}: {
  onUpdate: (next: { scale?: number; rotate?: number } | undefined) => void;
}) {
  const [sceneTransforms, setSceneTransforms] = useState<
    Record<string, { scale?: number; rotate?: number }>
  >({});
  const props = createStripProps({
    sceneTransforms,
    onSceneTransform: (id, next) => {
      onUpdate(next);
      setSceneTransforms((prev) => {
        const copy = { ...prev };
        if (next) copy[id] = next;
        else delete copy[id];
        return copy;
      });
    },
  });
  return (
    <StudioActionsContext.Provider value={{ refresh: vi.fn(async () => {}), toast: vi.fn() }}>
      <Strip {...props} />
    </StudioActionsContext.Provider>
  );
}

describe("Strip", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders nothing when there are no captures", () => {
    const props = createStripProps({ captures: { screenshots: [], clips: null } });
    const { container } = render(<Strip {...props} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders screenshot slides and supports single-slide selection, select-all, and clear", async () => {
    const user = userEvent.setup();
    const props = createStripProps();
    render(
      <StudioActionsContext.Provider value={{ refresh: vi.fn(async () => {}), toast: vi.fn() }}>
        <Strip {...props} />
      </StudioActionsContext.Provider>,
    );

    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
    expect(screen.getByText("#3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Select All/i })).toBeInTheDocument();

    // Select slide 1
    await user.click(screen.getByRole("button", { name: "Select slide 1" }));
    expect(screen.getByText("1 Selected")).toBeInTheDocument();
    expect(screen.getByText("1 Slide Selected")).toBeInTheDocument();

    // Select all slides
    await user.click(screen.getByRole("button", { name: "Select All" }));
    expect(screen.getByText("All Selected")).toBeInTheDocument();
    expect(screen.getByText("3 Slides Selected")).toBeInTheDocument();

    // Clear selection from floating bar
    await user.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(screen.queryByText("3 Slides Selected")).not.toBeInTheDocument();
  });

  it("exports selected slides as a ZIP archive via /api/export-selected-zip", async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    mockApiFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      blob: async () => new Blob(["zip-bytes"], { type: "application/zip" }),
    });

    const props = createStripProps();
    render(<Strip {...props} />);

    await user.click(screen.getByRole("button", { name: "Select slide 1" }));
    const zipButtons = screen.getAllByRole("button", { name: /Download ZIP/i });
    await user.click(zipButtons[0]!);

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        "/api/export-selected-zip",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const body = JSON.parse(mockApiFetch.mock.calls[0]![1].body as string);
    expect(body.device).toBe("iphone-6.9");
    expect(body.locale).toBe("en-US");
    expect(body.items).toEqual([{ sceneId: "home" }]);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });

  it("syncs captures from iPhone to Android & iPad and triggers refresh + toast", async () => {
    const user = userEvent.setup();
    mockApiFetch.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const props = createStripProps();
    render(<Strip {...props} />);

    await user.click(screen.getByRole("button", { name: /Sync to Android\/iPad/i }));

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        "/api/sync-captures",
        expect.objectContaining({ method: "POST" }),
      );
      expect(props.onToast).toHaveBeenCalledWith(
        expect.stringContaining("Synced screenshots from iPhone"),
      );
      expect(props.onRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it("applies CSS matrix3d perspective transform when rendering a 3D frame", () => {
    const props = createStripProps({
      frameUrl: "frames/17-pro-3d-titanium.png",
    });
    const { container } = render(
      <StudioActionsContext.Provider value={{ refresh: vi.fn(async () => {}), toast: vi.fn() }}>
        <Strip {...props} />
      </StudioActionsContext.Provider>,
    );
    const warpedEl = container.querySelector('[style*="matrix3d("]');
    expect(warpedEl).not.toBeNull();
  });

  it("supports mixing 2D and 3D frames per scene via sceneFrames and SceneFramePopover", async () => {
    const user = userEvent.setup();
    const onSceneFrame = vi.fn();
    const props = createStripProps({
      frameUrl: "frames/17-pro-silver.png", // global 2D
      sceneFrames: {
        home: "17-pro-3d-titanium", // slide 1 overridden to 3D
      },
      onSceneFrame,
    });
    const { container } = render(
      <StudioActionsContext.Provider value={{ refresh: vi.fn(async () => {}), toast: vi.fn() }}>
        <Strip {...props} />
      </StudioActionsContext.Provider>,
    );

    // Exactly 1 warped 3D slide (home) while stats and settings stay 2D
    const warpedEls = container.querySelectorAll('[style*="matrix3d("]');
    expect(warpedEls.length).toBe(1);

    // Trigger slide 2's 2D button and pick Titanium Left (3D)
    const buttons = screen.getAllByRole("button", { name: /^(2D|3D)$/ });
    expect(buttons.length).toBeGreaterThanOrEqual(3);
    await user.click(buttons[1]!);
    await user.click(screen.getByRole("button", { name: /Titanium Left/i }));
    expect(onSceneFrame).toHaveBeenCalledWith("stats", "17-pro-3d-titanium-left");
  });

  it("applies device scale & rotation per scene and via SceneTransformPopover", async () => {
    const user = userEvent.setup();
    const onSceneTransform = vi.fn();
    const onApplyTransformAll = vi.fn();
    const props = createStripProps({
      sceneTransforms: {
        home: { scale: 1.15, rotate: 15 },
      },
      onSceneTransform,
      onApplyTransformAll,
    });
    const { container } = render(
      <StudioActionsContext.Provider value={{ refresh: vi.fn(async () => {}), toast: vi.fn() }}>
        <Strip {...props} />
      </StudioActionsContext.Provider>,
    );

    expect(container.querySelector('[style*="rotate(15deg)"]')).not.toBeNull();

    const triggers = screen.getAllByTestId("scene-transform-trigger");
    expect(triggers.length).toBeGreaterThanOrEqual(3);
    await user.click(triggers[0]!);

    await user.click(screen.getByTestId("scene-scale-inc"));
    expect(onSceneTransform).toHaveBeenCalledWith("home", { scale: 1.2, rotate: 15 });

    await user.click(screen.getByRole("button", { name: /Apply to all slides/i }));
    expect(onApplyTransformAll).toHaveBeenCalledWith({ scale: 1.15, rotate: 15 });
  });

  it("renders 4-corner resize arrow and rotate handles in Lightbox and keeps dragging/resizing smoothly across re-renders", async () => {
    const user = userEvent.setup();
    const updates: Array<{ scale?: number; rotate?: number } | undefined> = [];

    render(<StatefulTransformStrip onUpdate={(next) => updates.push(next)} />);

    // Closed tiles stay clean without transform handles
    expect(screen.queryByTestId("device-transform-handles")).toBeNull();

    // Open Lightbox on slide 1
    const openButtons = screen.getAllByRole("button", { name: /Open full-size preview/i });
    await user.click(openButtons[0]!);

    expect(screen.getByRole("dialog", { name: "Screenshot preview" })).toBeInTheDocument();
    const tl = screen.getByTestId("corner-handle-tl");
    expect(screen.getByTestId("corner-handle-tr")).toBeInTheDocument();
    expect(screen.getByTestId("corner-handle-bl")).toBeInTheDocument();
    expect(screen.getByTestId("corner-handle-br")).toBeInTheDocument();
    const rot = screen.getByTestId("rotate-handle");

    // Repeated keyboard ArrowUp & ArrowDown keep working smoothly without losing focus
    tl.focus();
    await user.keyboard("{ArrowUp}{ArrowUp}{ArrowDown}");
    expect(updates.at(-1)).toEqual({ scale: 1.05, rotate: 0 });
    expect(document.activeElement).toBe(tl);

    // Continuous pointer drag across multiple pointermoves must NOT abort on re-render
    const handlesOverlay = screen.getByTestId("device-transform-handles");
    const frameDiv = handlesOverlay.parentElement!;
    vi.spyOn(frameDiv, "getBoundingClientRect").mockReturnValue({
      left: 100,
      top: 100,
      width: 200,
      height: 400,
      right: 300,
      bottom: 500,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    });

    // Center is (200, 300). Top-left corner start at (100, 200) -> dist = hypot(-100,-100)
    fireEvent.pointerDown(tl, { clientX: 100, clientY: 200, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 80, clientY: 180 });
    const afterFirstMove = updates.at(-1);
    expect(afterFirstMove?.scale).toBeGreaterThan(1.05);

    fireEvent.pointerMove(window, { clientX: 60, clientY: 160 });
    const afterSecondMove = updates.at(-1);
    expect(afterSecondMove?.scale).toBeGreaterThan(afterFirstMove!.scale!);
    fireEvent.pointerUp(window);

    rot.focus();
    await user.keyboard("{ArrowRight}");
    expect(updates.at(-1)?.rotate).toBe(5);
  });

  it("isolates multi-device stacking contexts in duo/trio layouts so rear frames never bleed over front screens", () => {
    const props = createStripProps({
      layout: "duo",
    });
    const { container } = render(
      <StudioActionsContext.Provider value={{ refresh: vi.fn(async () => {}), toast: vi.fn() }}>
        <Strip {...props} />
      </StudioActionsContext.Provider>,
    );

    const isolatedLayers = Array.from(container.querySelectorAll('[style*="isolation: isolate"]'));
    expect(isolatedLayers.length).toBeGreaterThanOrEqual(2);
    expect((isolatedLayers[0] as HTMLElement).style.zIndex).toBe("1");
    expect((isolatedLayers[1] as HTMLElement).style.zIndex).toBe("2");
  });

  it("supports dragging device position in Lightbox, X/Y nudges, and adding floating callouts", async () => {
    const user = userEvent.setup();
    const onSceneTransform = vi.fn();
    const onSceneCallouts = vi.fn();
    const props = createStripProps({
      onSceneTransform,
      onSceneCallouts,
      sceneCallouts: {
        home: [
          {
            id: "c1",
            text: "Instant Sync",
            icon: "✨",
            x: 0.5,
            y: 0.4,
            pointerDirection: "bottom",
          },
        ],
      },
    });
    render(
      <StudioActionsContext.Provider value={{ refresh: vi.fn(async () => {}), toast: vi.fn() }}>
        <Strip {...props} />
      </StudioActionsContext.Provider>,
    );

    // Floating callout renders on the tile
    expect(screen.getByText(/Instant Sync/)).toBeInTheDocument();

    // Open Lightbox on slide 1
    const openButtons = screen.getAllByRole("button", { name: /Open full-size preview/i });
    await user.click(openButtons[0]!);

    // Drag device body
    const draggableDevice = screen.getByTestId("draggable-device-frame");
    const stage = draggableDevice.parentElement!;
    vi.spyOn(stage, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 800,
      right: 400,
      bottom: 800,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.pointerDown(draggableDevice, { clientX: 200, clientY: 400 });
    fireEvent.pointerMove(window, { clientX: 240, clientY: 320 });
    fireEvent.pointerUp(window);
    expect(onSceneTransform).toHaveBeenCalledWith(
      "home",
      expect.objectContaining({ offsetX: 0.1, offsetY: -0.1 }),
    );

    // Add a new callout via CalloutPopover in Lightbox
    await user.click(screen.getByTestId("callout-popover-trigger"));
    await user.type(screen.getByTestId("callout-input"), "Face ID Lock");
    await user.click(screen.getByTestId("callout-add-btn"));
    expect(onSceneCallouts).toHaveBeenCalledWith(
      "home",
      expect.arrayContaining([
        expect.objectContaining({ text: "Instant Sync" }),
        expect.objectContaining({ text: "Face ID Lock" }),
      ]),
    );
  });

  it("enables 2D/3D frame mixing on Android and iPad via SceneFramePopover", async () => {
    const user = userEvent.setup();
    const onSceneFrame = vi.fn();
    const androidSpec = {
      ...createMockDeviceSpec(),
      key: "pixel-10-pro",
      platform: "android" as const,
      frame: {
        url: "frames/pixel-10-pro.webp",
        geom: {
          width: 1410,
          height: 2968,
          screen: { x: 59, y: 60, width: 1280, height: 2856 },
          screenRadius: 178,
        },
      },
    };
    const props = createStripProps({
      spec: androidSpec,
      frameUrl: "frames/pixel-10-pro.webp",
      sceneFrames: { home: "pixel-10-pro-3d" },
      onSceneFrame,
    });
    const { container } = render(
      <StudioActionsContext.Provider value={{ refresh: vi.fn(async () => {}), toast: vi.fn() }}>
        <Strip {...props} />
      </StudioActionsContext.Provider>,
    );

    // Slide 1 renders with 3D perspective warp
    expect(container.querySelectorAll('[style*="matrix3d("]').length).toBe(1);

    // Slide 2 still 2D -> switch to Pixel 3D Left
    const frameButtons = screen.getAllByRole("button", { name: /^(2D|3D)$/ });
    await user.click(frameButtons[1]!);
    await user.click(screen.getByRole("button", { name: /Pixel 3D Left/i }));
    expect(onSceneFrame).toHaveBeenCalledWith("stats", "pixel-10-pro-3d-left");
  });
});

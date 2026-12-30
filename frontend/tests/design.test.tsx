import { act, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DesignMotionSwitch, DesignPicker } from "@/components/settings/design-picker";
import { DESIGNS, setDesign, setDesignMotion } from "@/lib/design";
import { ReturningPrompts } from "@/components/returning-prompts";
import { DESIGN_SCRIPT } from "@/lib/design-script";

vi.mock("@/components/progress/nickname-prompt", () => ({ NicknamePrompt: () => <p>nickname question</p> }));
// An account without a nickname: the daily reminder is never asked during the same visit.
vi.mock("@/components/progress/progress-chips", () => ({ useProgress: () => ({ data: { nickname_prompt: true } }) }));

const root = document.documentElement;
/** What the page does before it is painted, on a fresh load. */
const load = () => {
  delete root.dataset.design;
  delete root.dataset.motion;
  new Function(DESIGN_SCRIPT)();
};

beforeEach(() => {
  localStorage.removeItem("hsk.design");
  localStorage.removeItem("hsk.designMotion");
  act(() => {
    setDesign("simple");
    setDesignMotion(true);
  });
});

describe("choice of the design", () => {
  it("offers four designs, the current one first and chosen by default", () => {
    render(<DesignPicker />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(4);
    expect(radios[0]).toHaveAccessibleName(/Simple/);
    expect(radios[0]).toBeChecked();
    expect(root.dataset.design).toBeUndefined();
  });

  it("changes at once, is kept for the next visit, and can be changed back", () => {
    render(<DesignPicker />);
    fireEvent.click(screen.getByRole("radio", { name: /Lanternes/ }));
    expect(root.dataset.design).toBe("lanterns");
    expect(screen.getByRole("radio", { name: /Lanternes/ })).toBeChecked();
    load();
    expect(root.dataset.design).toBe("lanterns");
    fireEvent.click(screen.getByRole("radio", { name: /Simple/ }));
    load();
    expect(root.dataset.design).toBeUndefined();
  });

  it("ignores an unknown saved value", () => {
    localStorage.setItem("hsk.design", '"><script>');
    load();
    expect(root.dataset.design).toBeUndefined();
  });

  it("follows a change made in another tab", () => {
    render(<DesignPicker />);
    act(() => {
      localStorage.setItem("hsk.design", "pixel");
      window.dispatchEvent(new StorageEvent("storage", { key: "hsk.design" }));
    });
    expect(root.dataset.design).toBe("pixel");
    expect(screen.getByRole("radio", { name: /8 bits/ })).toBeChecked();
  });

  it("can stop the moving scenery, only offered by the designs that move", () => {
    render(<DesignMotionSwitch />);
    expect(screen.queryByRole("switch")).toBeNull();
    act(() => setDesign("lanterns"));
    fireEvent.click(screen.getByRole("switch", { name: "Décor animé" }));
    expect(root.dataset.motion).toBe("off");
    load();
    expect(root.dataset.motion).toBe("off");
  });
});

describe("prompt for learners who already had an account", () => {
  beforeEach(() => {
    localStorage.removeItem("hsk.design");
    localStorage.removeItem("hsk.designOffered");
  });

  it("offers the four designs once, and the nickname only at the next visit", () => {
    const first = render(<ReturningPrompts />);
    expect(screen.getByRole("dialog", { name: "Nouveau : choisis ton design" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    fireEvent.click(screen.getByRole("radio", { name: /8 bits/ }));
    expect(root.dataset.design).toBe("pixel");
    fireEvent.click(screen.getByRole("button", { name: "Continuer avec ce design" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("nickname question")).toBeNull();
    first.unmount();

    render(<ReturningPrompts />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("nickname question")).toBeInTheDocument();
    load();
    expect(root.dataset.design).toBe("pixel");
  });

  it.each(["Fermer", "Escape"])("closed with %s, it changes nothing and does not come back", (how) => {
    const first = render(<ReturningPrompts />);
    if (how === "Escape") fireEvent.keyDown(document, { key: "Escape" });
    else fireEvent.click(screen.getByRole("button", { name: how }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(root.dataset.design).toBeUndefined();
    first.unmount();
    render(<ReturningPrompts />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is not shown to someone who already chose in Settings", () => {
    localStorage.setItem("hsk.design", "lanterns");
    render(<ReturningPrompts />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("design styles", () => {
  const css = readFileSync("app/designs.css", "utf8");
  const globals = readFileSync("app/globals.css", "utf8");

  it("give every colour of the simple design, in light and dark", () => {
    const names = (block: string) => new Set([...block.matchAll(/^\s+--([a-z-]+):/gm)].map((m) => m[1]));
    const block = (source: string, start: string) => source.slice(source.indexOf(start)).split("\n}")[0];
    // The chart colours are shared; everything else must be decided by each design.
    const shared = (name: string) => name.startsWith("viz-") || name === "radius";
    const light = [...names(block(globals, ':root,\n[data-design="simple"]'))].filter((n) => !shared(n));
    expect(light.length).toBeGreaterThan(20);
    for (const design of DESIGNS.filter((d) => d !== "simple")) {
      const day = names(block(css, `\n[data-design="${design}"] {`));
      const night = names(block(css, `\n.dark[data-design="${design}"]`));
      for (const name of light) {
        expect(day, `${design} light: ${name}`).toContain(name);
        expect(night, `${design} dark: ${name}`).toContain(name);
      }
    }
  });

  it("never hide or move what a learner uses", () => {
    const rules = css.slice(0, css.indexOf("Previews (Settings)")).replace(/@media print[\s\S]*$/, "").replace(/\/\*[\s\S]*?\*\//g, "");
    // Outside the scenery (::before / ::after), no rule changes the layout.
    for (const [, selector, body] of rules.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/::(before|after)/.test(selector)) continue;
      expect(body.replace("position: relative", ""), selector.trim()).not.toMatch(/(^|[\s;])(display|visibility|position|width|height|margin|padding|order|float|top|left|font-size)\s*:/);
    }
  });
});

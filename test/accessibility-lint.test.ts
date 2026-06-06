import { describe, expect, it } from "vitest";
import { lintHtmlAccessibility } from "../src/index";

describe("accessibility-lint", () => {
  it("finds missing names, labels, heading jumps, and contrast issues", () => {
    const issues = lintHtmlAccessibility(`
      <main>
        <h1>Apply</h1>
        <h3>Details</h3>
        <img src="/chart.png">
        <input id="email" type="email">
        <button><svg></svg></button>
        <p style="color:#777;background:#888">low contrast</p>
      </main>
    `);

    expect(issues.map((issue) => issue.rule)).toEqual(
      expect.arrayContaining(["img-alt", "form-label", "button-name", "heading-order", "color-contrast"])
    );
  });
});

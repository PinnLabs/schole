import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import Home from "./page";
test("identifies Scholē in the landing page main heading", () => {
  render(<Home />);
  expect(screen.getByRole("main")).toContainElement(
    screen.getByRole("heading", { name: "Scholē", level: 1 }),
  );
});

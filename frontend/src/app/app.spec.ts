import { render, screen } from "@testing-library/angular";
import { it, expect } from "vitest";
import { App } from "./app";

it("given a fresh application, when rendered, then it identifies Bingo2", async () => {
  await render(App);
  expect(screen.getByRole("heading", { name: "Bingo2" })).toBeDefined();
});

import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { SpinWheelTool } from "../SpinWheelTool";

test("starts with One Piece characters", async () => {
  const screen = await render(<SpinWheelTool />);
  await expect.element(screen.getByRole("textbox", { name: "Edit list" })).toHaveValue("Luffy\nZoro\nNami\nUsopp\nSanji\nChopper\nRobin\nFranky\nBrook\nJinbe\nAce\nShanks");
});

test("edits, sorts, and duplicates wheel entries", async () => {
  const screen = await render(<SpinWheelTool />);
  const list = screen.getByRole("textbox", { name: "Edit list" });
  await list.fill("Zoe\nAmy\nZoe");
  await expect.element(screen.getByRole("img", { name: "Wheel with 3 entries" })).toBeVisible();
  await screen.getByRole("button", { name: "Sort" }).click();
  await expect.element(list).toHaveValue("Amy\nZoe\nZoe");
  await screen.getByRole("spinbutton", { name: "Number of duplicates" }).fill("2");
  await expect.element(screen.getByRole("img", { name: "Wheel with 6 entries" })).toBeVisible();
});

test("spins on click and reports the selected item", async () => {
  const screen = await render(<SpinWheelTool />);
  await screen.getByRole("textbox", { name: "Edit list" }).fill("Only choice");
  await screen.getByRole("button", { name: "Spin the wheel" }).click();
  await expect.element(screen.getByRole("status")).toHaveTextContent("Spinning…");
  await vi.waitFor(() => expect(screen.getByRole("status").element().textContent).toBe("Result: Only choice"), { timeout: 6000 });
});

test("shuffles the existing list without replacing its entries", async () => {
  const screen = await render(<SpinWheelTool />);
  const list = screen.getByRole("textbox", { name: "Edit list" });
  await list.fill("Alpha\nBeta\nGamma");
  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  try {
    await screen.getByRole("button", { name: "Shuffle" }).click();
    await expect.element(list).toHaveValue("Beta\nGamma\nAlpha");
  } finally {
    random.mockRestore();
  }
});

test("empty list cannot spin or shuffle", async () => {
  const screen = await render(<SpinWheelTool />);
  await screen.getByRole("textbox", { name: "Edit list" }).fill("");
  await expect.element(screen.getByRole("button", { name: "Spin the wheel" })).toBeDisabled();
  await expect.element(screen.getByRole("button", { name: "Shuffle" })).toBeDisabled();
});

test("clear removes all entries and disables spinning", async () => {
  const screen = await render(<SpinWheelTool />);
  await screen.getByRole("button", { name: "Clear" }).click();
  await expect.element(screen.getByRole("textbox", { name: "Edit list" })).toHaveValue("");
  await expect.element(screen.getByRole("button", { name: "Spin the wheel" })).toBeDisabled();
  await expect.element(screen.getByRole("status")).toHaveTextContent("Add items to spin");
});

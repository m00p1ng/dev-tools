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

test("clicking during a spin starts another spin with a new result", async () => {
  const screen = await render(<SpinWheelTool />);
  await screen.getByRole("textbox", { name: "Edit list" }).fill("First\nSecond");
  const random = vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValueOnce(0.99);
  try {
    const wheel = screen.getByRole("button", { name: "Spin the wheel" });
    await wheel.click();
    await expect.element(screen.getByRole("status")).toHaveTextContent("Spinning…");
    await expect.element(wheel).toBeEnabled();
    await wheel.click();
    await vi.waitFor(() => expect(screen.getByRole("status").element().textContent).toBe("Result: Second"), { timeout: 6000 });
  } finally {
    random.mockRestore();
  }
});

test("optionally excludes the selected item from future spins without editing the list", async () => {
  const screen = await render(<SpinWheelTool />);
  const list = screen.getByRole("textbox", { name: "Edit list" });
  await list.fill("Only choice");
  await screen.getByRole("checkbox", { name: "Remove result from future spins" }).click();
  await screen.getByRole("button", { name: "Spin the wheel" }).click();
  await vi.waitFor(() => expect(screen.getByRole("status").element().textContent).toBe("Result: Only choice"), { timeout: 6000 });
  await expect.element(list).toHaveValue("Only choice");
  await expect.element(screen.getByRole("button", { name: "Spin the wheel" })).toBeDisabled();
  await screen.getByRole("button", { name: "Restore removed items" }).click();
  await expect.element(screen.getByRole("button", { name: "Spin the wheel" })).toBeEnabled();
});

test("removes only the selected duplicate from future spins", async () => {
  const screen = await render(<SpinWheelTool />);
  const list = screen.getByRole("textbox", { name: "Edit list" });
  await list.fill("A\nB");
  await screen.getByRole("spinbutton", { name: "Number of duplicates" }).fill("2");
  await expect.element(screen.getByRole("img", { name: "Wheel with 4 entries" })).toBeVisible();
  await screen.getByRole("checkbox", { name: "Remove result from future spins" }).click();
  const random = vi.spyOn(Math, "random").mockReturnValue(0.99);
  try {
    await screen.getByRole("button", { name: "Spin the wheel" }).click();
    await vi.waitFor(() => expect(screen.getByRole("status").element().textContent).toBe("Result: B"), { timeout: 6000 });
  } finally {
    random.mockRestore();
  }
  await expect.element(list).toHaveValue("A\nB");
  const wheel = screen.getByRole("img", { name: "Wheel with 3 entries" });
  await expect.element(wheel).toBeVisible();
  expect(wheel.element().textContent).toBe("ABA");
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

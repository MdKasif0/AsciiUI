import { expect, test } from "@playwright/test";

test("About names both people, links their accounts and draws a portrait in characters", async ({ page }) => {
  await page.goto("/about/");
  for (const [name, x, github] of [["Md Kasif Uddin", "md_kasif_uddin", "MdKasif0"], ["Sarthak Bystander", "_sarthak_buddy", "sarthakbystander"]]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByRole("main").locator(`a[href="https://x.com/${x}"]`)).toHaveCount(1);
    await expect(page.getByRole("main").locator(`a[href="https://github.com/${github}"]`)).toHaveCount(1);
  }
  const button = page.getByRole("button", { name: "Draw Md Kasif Uddin's picture in characters" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("img", { name: /Md Kasif Uddin's profile picture/ })).toHaveCSS("mask-position", "0px 100%");
});

test("the header leads to About and marks it, on a computer and in the phone menu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator("#site-menu").getByRole("link", { name: "About" })).toHaveCSS("color", "rgb(246, 194, 28)");
});

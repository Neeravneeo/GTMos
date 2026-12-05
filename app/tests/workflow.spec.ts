import { test, expect } from "@playwright/test";
test("lead → draft → exact approval → reload → revision invalidation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Make the next move." }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Manual work is available." }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.screenshot({
    path: "test-results/overview-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: /Leads/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  const name = "Mira " + Date.now();
  const subject = `A thoughtful introduction for ${name}`;
  const messageField = page.getByRole("textbox", {
    name: "Message",
    exact: true,
  });
  const leadName = page.getByLabel("Name", { exact: true });
  await page
    .getByRole("button", { name: "Add lead", exact: true })
    .press("Enter");
  await expect(leadName).toBeFocused();
  await leadName.fill(name);
  await page.getByLabel("Company", { exact: true }).fill("Example Studio");
  const email = page.getByLabel("Email", { exact: true });
  await page.getByRole("button", { name: "Save lead", exact: true }).click();
  await expect(email).toBeFocused();
  await expect(email).toHaveJSProperty(
    "validationMessage",
    "Enter an email address or a LinkedIn profile URL.",
  );
  await email.fill("mira@example.com");
  await page.getByRole("button", { name: "Save lead", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Lead saved");
  const write = page.getByRole("button", { name: `Write message to ${name}` });
  await expect(write).toBeFocused();
  await write.press("Enter");
  await expect(
    page.getByRole("heading", { name: "New message" }),
  ).toBeFocused();
  await page.getByLabel("Subject", { exact: true }).fill(subject);
  await messageField.fill("Hello Mira, would a discovery call be useful?");
  await page.getByRole("button", { name: "Save draft for review" }).click();
  await expect(
    page.getByRole("heading", { name: "Final review" }),
  ).toBeFocused();
  await expect(page.locator(".approval")).toContainText("mira@example.com");
  await expect(page.locator(".approval")).toContainText(
    "Hello Mira, would a discovery call be useful?",
  );
  await page
    .getByLabel("I reviewed this exact content, recipient and time.")
    .check();
  await page
    .getByRole("button", {
      name: "Approve for non-sending schedule",
      exact: true,
    })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Approved for the non-sending schedule",
  );
  await page.getByRole("button", { name: /Schedule/ }).click();
  const record = page.locator(".schedule-record").filter({ hasText: subject });
  await expect(record).toContainText("Hello Mira");
  await page.reload();
  await page.getByRole("button", { name: /Schedule/ }).click();
  await expect(record).toContainText("mira@example.com");
  await record.getByRole("button", { name: "Review / revise" }).click();
  await messageField.fill("A revised message requiring new approval.");
  page.once("dialog", async (dialog) => {
    expect(dialog.message()).toBe("Discard unsaved message changes?");
    await dialog.dismiss();
  });
  await page.getByRole("button", { name: /Schedule/ }).click();
  await expect(messageField).toHaveValue(
    "A revised message requiring new approval.",
  );
  await expect(
    page.getByRole("button", {
      name: "Approve for non-sending schedule",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Save revision & clear approval" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Message revision 2" }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/review-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: /Schedule/ }).click();
  await expect(record).toHaveCount(0);
  await page.getByRole("button", { name: /Connections/ }).click();
  await expect(
    page.getByRole("heading", { name: "Not connected", exact: true }),
  ).toHaveCount(2);
  await expect(
    page.getByRole("heading", { name: "Not configured", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const navigation = page.getByRole("button", { name: "Navigation" });
  const review = page
    .getByRole("navigation")
    .getByRole("button", { name: /Review/ });
  await navigation.press("Enter");
  await review.press("Escape");
  await expect(navigation).toBeFocused();
  await expect(navigation).toHaveAttribute("aria-expanded", "false");
  await navigation.press("Enter");
  await review.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(navigation).toHaveAttribute("aria-expanded", "false");
  await expect(messageField).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/review-mobile.png",
    fullPage: true,
  });
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe(
    "BODY",
  );
});

// testspec.pdf — Login / Signup / Recovery screens (F1–F9)

import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  MockRepository,
  auth,
  componentsHeading,
  expectMessageAbove,
  logIn,
  newAccount,
  signUp,
  type TestAccount,
} from "./helpers.ts";

test.beforeEach(async ({ page }) => {
  await new MockRepository().install(page);
});

/** A page in a brand-new browser context: the browser does not know who the user is. */
async function freshBrowserPage(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await new MockRepository().install(page);
  return page;
}

/** Create `account` in its own browser context, leaving the test's page untouched. */
async function registerAccount(browser: Browser, baseURL: string | undefined, account: TestAccount) {
  const page = await freshBrowserPage(browser, baseURL);
  await signUp(page, account);
  await expect(componentsHeading(page)).toBeVisible();
  await page.context().close();
}

async function openForgotPassword(page: Page): Promise<void> {
  await page.goto("/");
  await expect(auth.loginHeading(page)).toBeVisible();
  await auth.forgotPassword(page).click();
  await expect(auth.forgotPasswordHeading(page)).toBeVisible();
}

test.describe("Signup", () => {
  test("F1: signing up with a username that already exists asks for another username", async ({
    page,
    browser,
    baseURL,
  }) => {
    const account = newAccount();
    await registerAccount(browser, baseURL, account);

    await signUp(page, { ...account, email: newAccount().email });

    const message = page.getByText(/already (exists|taken|in use)|choose (another|a different) username/i);
    await expectMessageAbove(message, auth.username(page));
    // Rejected: still on the signup form, not on the Components page.
    await expect(auth.signupHeading(page)).toBeVisible();
    await expect(componentsHeading(page)).toBeHidden();
  });

  test("F2: signing up with a new username and matching passwords goes to the Components page", async ({
    page,
  }) => {
    await signUp(page, newAccount());

    await expect(componentsHeading(page)).toBeVisible();
    await expect(auth.signupHeading(page)).toBeHidden();
  });

  test("F3: signing up with passwords that don't match shows a message above the first password field", async ({
    page,
  }) => {
    const account = newAccount();
    await signUp(page, account, `${account.password}-different`);

    const message = page.getByText(/passwords? (do not|don't|doesn't|does not) match/i);
    await expectMessageAbove(message, auth.password(page));
    await expect(auth.signupHeading(page)).toBeVisible();
    await expect(componentsHeading(page)).toBeHidden();
  });
});

test.describe("Login", () => {
  test("F4: a returning user the browser remembers goes straight to the Components page", async ({
    page,
  }) => {
    await signUp(page, newAccount());
    await expect(componentsHeading(page)).toBeVisible();

    // The login token must still be valid on a reload and in a new tab.
    await page.reload();
    await expect(componentsHeading(page)).toBeVisible();
    await expect(auth.loginHeading(page)).toBeHidden();

    const secondTab = await page.context().newPage();
    await new MockRepository().install(secondTab);
    await secondTab.goto("/");
    await expect(componentsHeading(secondTab)).toBeVisible();
    await expect(auth.loginHeading(secondTab)).toBeHidden();
  });

  test("F5: an existing user the browser doesn't know can log in and reach the Components page", async ({
    page,
    browser,
    baseURL,
  }) => {
    const account = newAccount();
    await registerAccount(browser, baseURL, account);

    await page.goto("/");
    await expect(auth.loginHeading(page)).toBeVisible();
    await expect(componentsHeading(page)).toBeHidden();

    await logIn(page, account.username, account.password);
    await expect(componentsHeading(page)).toBeVisible();
  });

  test("F6: clicking 'forgot password?' on the Login page opens the Forgot Password page", async ({
    page,
    browser,
    baseURL,
  }) => {
    await registerAccount(browser, baseURL, newAccount());

    await page.goto("/");
    await expect(auth.loginHeading(page)).toBeVisible();
    await auth.forgotPassword(page).click();

    await expect(auth.forgotPasswordHeading(page)).toBeVisible();
    await expect(auth.loginHeading(page)).toBeHidden();
  });
});

test.describe("Password recovery", () => {
  test("F7: an email with no account shows a message above the email field", async ({ page }) => {
    await openForgotPassword(page);

    await auth.email(page).fill(`nobody_${crypto.randomUUID()}@example.com`);
    await auth.submitRecovery(page).click();

    const message = page.getByText(/(doesn't|does not) exist|no account|not (found|registered)/i);
    await expectMessageAbove(message, auth.email(page));
  });

  test("F8: an email that belongs to a user triggers a password-reset email", async ({
    page,
    browser,
    baseURL,
  }) => {
    const account = newAccount();
    await registerAccount(browser, baseURL, account);
    await openForgotPassword(page);

    const resetRequest = page.waitForRequest(
      (request) =>
        request.method() !== "GET" &&
        /forgot|reset|recover/i.test(request.url()) &&
        (request.postData() ?? "").includes(account.email),
    );
    await auth.email(page).fill(account.email);
    await auth.submitRecovery(page).click();

    const response = await (await resetRequest).response();
    expect(response?.ok(), "reset email request succeeded").toBe(true);
    // No "doesn't exist" rejection for a registered email.
    await expect(page.getByText(/(doesn't|does not) exist|no account|not (found|registered)/i)).toBeHidden();
  });

  test("F9: setting a new password on the account recovery page replaces the old one", async ({
    page,
    browser,
    baseURL,
  }) => {
    const account = newAccount();
    const newPassword = `${account.password}-reset`;
    await registerAccount(browser, baseURL, account);

    await openForgotPassword(page);
    await auth.email(page).fill(account.email);
    await auth.submitRecovery(page).click();

    // If recovery is reached through an emailed link, open that link here instead.
    await expect(auth.recoveryHeading(page)).toBeVisible();
    await auth.newPassword(page).fill(newPassword);
    await auth.confirmNewPassword(page).fill(newPassword);
    await auth.submitRecovery(page).click();

    // Before: the old password worked. After: only the new one does.
    const oldLogin = await freshBrowserPage(browser, baseURL);
    await oldLogin.goto("/");
    await logIn(oldLogin, account.username, account.password);
    await expect(componentsHeading(oldLogin)).toBeHidden();
    await expect(auth.loginHeading(oldLogin)).toBeVisible();
    await oldLogin.context().close();

    const newLogin = await freshBrowserPage(browser, baseURL);
    await newLogin.goto("/");
    await logIn(newLogin, account.username, newPassword);
    await expect(componentsHeading(newLogin)).toBeVisible();
    await newLogin.context().close();
  });
});

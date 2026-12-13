/**
 * Selenium WebDriver E2E Test Suite - Internship Finder Web Frontend Login
 *
 * Run:
 *   npm test
 *   BASE_URL=http://localhost:3000 npm test
 */

const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');
const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const DEFAULT_FILE_URL = pathToFileURL(
  path.resolve(__dirname, '../../webapp/index.html')
).href;

const CONFIG = {
  baseUrl: process.env.BASE_URL || DEFAULT_FILE_URL,
  studentEmail: process.env.TEST_USER_EMAIL || 'ananya.sharma@college.edu',
  studentPassword: process.env.TEST_USER_PASSWORD || 'ValidPass@123',
  adminEmail: 'admin@pulseguard.com',
  headless: process.env.HEADLESS !== 'false',
  timeoutMs: Number(process.env.TEST_TIMEOUT_MS) || 10000,
};

const SELECTORS = {
  authBadge: By.css('.user-badge[data-screen="screen-auth"]'),
  authScreen: By.css('#screen-auth.active'),
  homeScreen: By.css('#screen-home.active'),
  adminScreen: By.css('#screen-admin.active'),
  adminNavItem: By.css('.nav-item[data-screen="screen-admin"]'),
  loginForm: By.id('loginForm'),
  emailInput: By.id('authIdInput'),
  passwordInput: By.css('#loginForm input[type="password"]'),
  submitButton: By.css('#loginForm button[type="submit"]'),
  tabLoginBtn: By.id('tabLoginBtn'),
  tabSignupBtn: By.id('tabSignupBtn'),
  loginFormBox: By.id('loginFormBox'),
  signupFormBox: By.id('signupFormBox'),
  demoStudentBtn: By.id('btnDemoStudent'),
  demoAdminBtn: By.id('btnDemoAdmin'),
  navProfileName: By.id('navProfileName'),
};

async function createDriver() {
  const options = new chrome.Options();
  if (CONFIG.headless) {
    options.addArguments('--headless=new');
  }
  options.addArguments(
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--window-size=1440,900'
  );

  return new Builder().forBrowser('chrome').setChromeOptions(options).build();
}

async function openLoginScreen(driver) {
  await driver.get(CONFIG.baseUrl);
  const badge = await driver.wait(until.elementLocated(SELECTORS.authBadge), CONFIG.timeoutMs);
  await badge.click();
  await driver.wait(until.elementLocated(SELECTORS.authScreen), CONFIG.timeoutMs);
  await driver.wait(until.elementLocated(SELECTORS.loginForm), CONFIG.timeoutMs);
}

async function fillLoginForm(driver, email, password) {
  const emailEl = await driver.wait(until.elementLocated(SELECTORS.emailInput), CONFIG.timeoutMs);
  const passwordEl = await driver.wait(until.elementLocated(SELECTORS.passwordInput), CONFIG.timeoutMs);

  await emailEl.clear();
  if (email !== null && email !== undefined && email !== '') {
    await emailEl.sendKeys(email);
  }

  await passwordEl.clear();
  if (password !== null && password !== undefined && password !== '') {
    await passwordEl.sendKeys(password);
  }

  return { emailEl, passwordEl };
}

async function submitLoginForm(driver) {
  const submitBtn = await driver.wait(until.elementLocated(SELECTORS.submitButton), CONFIG.timeoutMs);
  await driver.wait(until.elementIsEnabled(submitBtn), CONFIG.timeoutMs);
  await submitBtn.click();
}

describe('Web Frontend Login - E2E Selenium Suite', function () {
  this.timeout(30000);
  let driver;

  beforeEach(async function () {
    driver = await createDriver();
  });

  afterEach(async function () {
    if (driver) {
      await driver.quit();
    }
  });

  describe('1. Page Load & UI Elements', function () {
    it('TC-LOGIN-001: should render login screen with email, masked password, and submit button', async function () {
      await openLoginScreen(driver);

      const emailEl = await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.emailInput)), CONFIG.timeoutMs);
      const passwordEl = await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.passwordInput)), CONFIG.timeoutMs);
      const submitEl = await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.submitButton)), CONFIG.timeoutMs);

      assert.strictEqual(await emailEl.isDisplayed(), true, 'Email input should be visible');
      assert.strictEqual(await passwordEl.isDisplayed(), true, 'Password input should be visible');
      assert.strictEqual(await submitEl.isDisplayed(), true, 'Submit button should be visible');
      assert.strictEqual(await passwordEl.getAttribute('type'), 'password', 'Password should be masked');
    });

    it('TC-LOGIN-002: should toggle between Sign In and Create Account tabs', async function () {
      await openLoginScreen(driver);

      await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.tabSignupBtn)), CONFIG.timeoutMs).click();
      const signupBox = await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.signupFormBox)), CONFIG.timeoutMs);
      assert.strictEqual(await signupBox.isDisplayed(), true, 'Signup form should be visible');

      await driver.findElement(SELECTORS.tabLoginBtn).click();
      const loginBox = await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.loginFormBox)), CONFIG.timeoutMs);
      assert.strictEqual(await loginBox.isDisplayed(), true, 'Login form should be visible again');
    });

    it('TC-LOGIN-003: should display Demo Student and Demo Admin quick login buttons', async function () {
      await openLoginScreen(driver);

      const demoStudent = await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.demoStudentBtn)), CONFIG.timeoutMs);
      const demoAdmin = await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.demoAdminBtn)), CONFIG.timeoutMs);

      assert.strictEqual(await demoStudent.isDisplayed(), true, 'Demo Student button should be visible');
      assert.strictEqual(await demoAdmin.isDisplayed(), true, 'Demo Admin button should be visible');
    });
  });

  describe('2. Valid Authentication Flows', function () {
    it('TC-LOGIN-004: should login as student and redirect to Home dashboard', async function () {
      await openLoginScreen(driver);
      await fillLoginForm(driver, CONFIG.studentEmail, CONFIG.studentPassword);
      await submitLoginForm(driver);

      await driver.wait(until.elementLocated(SELECTORS.homeScreen), CONFIG.timeoutMs);
      const profileName = await driver.findElement(SELECTORS.navProfileName).getText();
      assert.strictEqual(profileName, 'ANANYA SHARMA');
    });

    it('TC-LOGIN-005: should submit login form when pressing Enter key in password field', async function () {
      await openLoginScreen(driver);
      const { passwordEl } = await fillLoginForm(driver, CONFIG.studentEmail, CONFIG.studentPassword);
      await passwordEl.sendKeys(Key.RETURN);

      await driver.wait(until.elementLocated(SELECTORS.homeScreen), CONFIG.timeoutMs);
      const homeActive = await driver.findElements(SELECTORS.homeScreen);
      assert.strictEqual(homeActive.length, 1);
    });

    it('TC-LOGIN-006: should trim leading and trailing whitespace from email on login', async function () {
      await openLoginScreen(driver);
      await fillLoginForm(driver, '  priya.patel@example.com  ', CONFIG.studentPassword);
      await submitLoginForm(driver);

      await driver.wait(until.elementLocated(SELECTORS.homeScreen), CONFIG.timeoutMs);
      const profileName = await driver.findElement(SELECTORS.navProfileName).getText();
      assert.strictEqual(profileName, 'PRIYA PATEL');
    });

    it('TC-LOGIN-007: should login as admin and navigate to Admin Portal', async function () {
      await openLoginScreen(driver);
      await fillLoginForm(driver, CONFIG.adminEmail, CONFIG.studentPassword);
      await submitLoginForm(driver);

      await driver.wait(until.elementLocated(SELECTORS.adminScreen), CONFIG.timeoutMs);
      const profileName = await driver.findElement(SELECTORS.navProfileName).getText();
      assert.strictEqual(profileName, 'Portal Administrator');
    });
  });

  describe('3. Negative & Validation Scenarios', function () {
    it('TC-LOGIN-008: should block submission when email is empty', async function () {
      await openLoginScreen(driver);
      const { emailEl } = await fillLoginForm(driver, '', CONFIG.studentPassword);
      await submitLoginForm(driver);

      const authActive = await driver.findElements(SELECTORS.authScreen);
      assert.strictEqual(authActive.length, 1, 'User should remain on auth screen');
      const validationMsg = await emailEl.getAttribute('validationMessage');
      assert.ok(validationMsg.length > 0, 'Expected native required validation message');
    });

    it('TC-LOGIN-009: should reject invalid email format on submission', async function () {
      await openLoginScreen(driver);
      const { emailEl } = await fillLoginForm(driver, 'not-an-email', CONFIG.studentPassword);
      await submitLoginForm(driver);

      const authActive = await driver.findElements(SELECTORS.authScreen);
      assert.strictEqual(authActive.length, 1, 'User should remain on auth screen');
      const validationMsg = await emailEl.getAttribute('validationMessage');
      assert.ok(validationMsg.length > 0, 'Expected email format validation message');
    });

    it('TC-LOGIN-010: should block submission when password is empty', async function () {
      await openLoginScreen(driver);
      const { passwordEl } = await fillLoginForm(driver, CONFIG.studentEmail, '');
      await submitLoginForm(driver);

      const authActive = await driver.findElements(SELECTORS.authScreen);
      assert.strictEqual(authActive.length, 1, 'User should remain on auth screen');
      const validationMsg = await passwordEl.getAttribute('validationMessage');
      assert.ok(validationMsg.length > 0, 'Expected password required validation message');
    });
  });

  describe('4. Quick Demo, Access Control & Responsive Checks', function () {
    it('TC-LOGIN-011: should authenticate via Demo Student button', async function () {
      await openLoginScreen(driver);
      await driver.findElement(SELECTORS.demoStudentBtn).click();

      await driver.wait(until.elementLocated(SELECTORS.homeScreen), CONFIG.timeoutMs);
      const homeActive = await driver.findElements(SELECTORS.homeScreen);
      assert.strictEqual(homeActive.length, 1);
    });

    it('TC-LOGIN-012: should authenticate via Demo Admin button and open Admin Portal', async function () {
      await openLoginScreen(driver);
      await driver.findElement(SELECTORS.demoAdminBtn).click();

      await driver.wait(until.elementLocated(SELECTORS.adminScreen), CONFIG.timeoutMs);
      const adminActive = await driver.findElements(SELECTORS.adminScreen);
      assert.strictEqual(adminActive.length, 1);
    });

    it('TC-LOGIN-013: should redirect non-admin user to auth screen when clicking Admin Portal', async function () {
      await driver.get(CONFIG.baseUrl);
      const adminNav = await driver.wait(until.elementLocated(SELECTORS.adminNavItem), CONFIG.timeoutMs);
      await adminNav.click();

      await driver.wait(until.elementLocated(SELECTORS.authScreen), CONFIG.timeoutMs);
      const prefilledEmail = await driver.findElement(SELECTORS.emailInput).getAttribute('value');
      assert.strictEqual(prefilledEmail, CONFIG.adminEmail);
    });

    it('TC-LOGIN-014: should render login form cleanly on mobile viewport (375x812)', async function () {
      await driver.manage().window().setRect({ width: 375, height: 812 });
      await openLoginScreen(driver);

      const formEl = await driver.wait(until.elementIsVisible(await driver.findElement(SELECTORS.loginForm)), CONFIG.timeoutMs);
      const rect = await formEl.getRect();
      const viewportWidth = await driver.executeScript('return document.documentElement.clientWidth;');
      assert.ok(rect.width > 0 && rect.width <= viewportWidth, `Login form width (${rect.width}) should fit within viewport (${viewportWidth})`);
    });
  });
});

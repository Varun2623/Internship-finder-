/**
 * Appium (WebdriverIO + UiAutomator2) E2E Test Suite
 * Target App: Internship Finder (com.example.pulseguard)
 *
 * Prerequisites:
 *   1. Start Appium server: appium
 *   2. Start Android Emulator or connect device with APK installed
 *   3. npm install
 *
 * Run:
 *   npm test
 *   APPIUM_HOST=127.0.0.1 APPIUM_PORT=4723 npm test
 */

const assert = require('assert');
const { remote } = require('webdriverio');

const CONFIG = {
  hostname: process.env.APPIUM_HOST || '127.0.0.1',
  port: Number(process.env.APPIUM_PORT) || 4723,
  path: process.env.APPIUM_PATH || '/',
  deviceName: process.env.ANDROID_DEVICE_NAME || 'Android Emulator',
  platformVersion: process.env.ANDROID_PLATFORM_VERSION || '14.0',
  appPackage: process.env.APP_PACKAGE || 'com.example.pulseguard',
  appActivity: process.env.APP_ACTIVITY || '.MainInternshipActivity',
  appPath: process.env.APP_PATH || undefined,
  validEmail: process.env.TEST_USER_EMAIL || 'rajesh.kumar@example.com',
  validPassword: process.env.TEST_USER_PASSWORD || 'password123',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@pulseguard.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
  waitMs: Number(process.env.TEST_TIMEOUT_MS) || 15000,
};

const SELECTORS = {
  appTitle: 'android=new UiSelector().text("Internship Finder")',
  welcomeHeader: 'android=new UiSelector().text("Welcome Back")',
  emailInput: 'android=new UiSelector().className("android.widget.EditText").instance(0)',
  passwordInput: 'android=new UiSelector().className("android.widget.EditText").instance(1)',
  togglePasswordBtn: '~Toggle Password',
  rememberMeCheckbox: 'android=new UiSelector().className("android.widget.CheckBox")',
  forgotPasswordBtn: 'android=new UiSelector().text("Forgot Password?")',
  loginBtn: 'android=new UiSelector().text("LOGIN")',
  signupLink: 'android=new UiSelector().textContains("Sign Up")',
  homeGreeting: 'android=new UiSelector().textContains("Recommended")',
  adminHeader: 'android=new UiSelector().textContains("Admin")',
};

function buildCapabilities() {
  const caps = {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': CONFIG.deviceName,
    'appium:platformVersion': CONFIG.platformVersion,
    'appium:appPackage': CONFIG.appPackage,
    'appium:appActivity': CONFIG.appActivity,
    'appium:noReset': false,
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 120,
  };

  if (CONFIG.appPath) {
    caps['appium:app'] = CONFIG.appPath;
  }
  return caps;
}

async function waitForDisplayed(driver, selector, timeout = CONFIG.waitMs) {
  const el = await driver.$(selector);
  await el.waitForDisplayed({ timeout });
  return el;
}

async function enterCredentials(driver, email, password) {
  const emailEl = await waitForDisplayed(driver, SELECTORS.emailInput);
  await emailEl.click();
  await emailEl.clearValue();
  if (email) {
    await emailEl.setValue(email);
  }

  const passwordEl = await waitForDisplayed(driver, SELECTORS.passwordInput);
  await passwordEl.click();
  await passwordEl.clearValue();
  if (password) {
    await passwordEl.setValue(password);
  }

  if (await driver.isKeyboardShown()) {
    await driver.hideKeyboard();
  }

  return { emailEl, passwordEl };
}

describe('Internship Finder Android App - Appium E2E Suite', function () {
  this.timeout(60000);
  let driver;

  beforeEach(async function () {
    driver = await remote({
      hostname: CONFIG.hostname,
      port: CONFIG.port,
      path: CONFIG.path,
      logLevel: 'warn',
      capabilities: buildCapabilities(),
    });
  });

  afterEach(async function () {
    if (driver) {
      await driver.deleteSession();
    }
  });

  describe('1. App Launch & Login Screen UI', function () {
    it('TC-APP-001: should launch app and display Internship Finder LoginScreen', async function () {
      const titleEl = await waitForDisplayed(driver, SELECTORS.appTitle);
      const welcomeEl = await waitForDisplayed(driver, SELECTORS.welcomeHeader);
      const loginBtn = await waitForDisplayed(driver, SELECTORS.loginBtn);

      assert.strictEqual(await titleEl.isDisplayed(), true);
      assert.strictEqual(await welcomeEl.isDisplayed(), true);
      assert.strictEqual(await loginBtn.isDisplayed(), true);
    });

    it('TC-APP-002: should toggle password visibility using Toggle Password icon', async function () {
      const { passwordEl } = await enterCredentials(driver, CONFIG.validEmail, CONFIG.validPassword);
      const toggleBtn = await waitForDisplayed(driver, SELECTORS.togglePasswordBtn);

      await toggleBtn.click();
      assert.strictEqual(await passwordEl.getText(), CONFIG.validPassword);

      await toggleBtn.click();
      const maskedAttr = await passwordEl.getAttribute('password');
      assert.strictEqual(maskedAttr, 'true');
    });

    it('TC-APP-003: should allow checking and unchecking Remember Me', async function () {
      const checkbox = await waitForDisplayed(driver, SELECTORS.rememberMeCheckbox);
      const initial = await checkbox.getAttribute('checked');

      await checkbox.click();
      const toggled = await checkbox.getAttribute('checked');
      assert.notStrictEqual(toggled, initial, 'Checkbox state should toggle on tap');
    });
  });

  describe('2. Valid Authentication & Role Navigation', function () {
    it('TC-APP-004: should login as student and navigate to HomeScreen', async function () {
      await enterCredentials(driver, CONFIG.validEmail, CONFIG.validPassword);
      const loginBtn = await waitForDisplayed(driver, SELECTORS.loginBtn);
      await loginBtn.click();

      const homeEl = await waitForDisplayed(driver, SELECTORS.homeGreeting);
      assert.strictEqual(await homeEl.isDisplayed(), true);
    });

    it('TC-APP-005: should login as admin and navigate to AdminScreen', async function () {
      await enterCredentials(driver, CONFIG.adminEmail, CONFIG.adminPassword);
      const loginBtn = await waitForDisplayed(driver, SELECTORS.loginBtn);
      await loginBtn.click();

      const adminEl = await waitForDisplayed(driver, SELECTORS.adminHeader);
      assert.strictEqual(await adminEl.isDisplayed(), true);
    });
  });

  describe('3. Negative & Input Validation Scenarios', function () {
    it('TC-APP-006: should remain on LoginScreen when submitting empty credentials', async function () {
      const loginBtn = await waitForDisplayed(driver, SELECTORS.loginBtn);
      await loginBtn.click();

      const welcomeEl = await waitForDisplayed(driver, SELECTORS.welcomeHeader);
      assert.strictEqual(await welcomeEl.isDisplayed(), true);
    });

    it('TC-APP-007: should reject invalid email format and remain on LoginScreen', async function () {
      await enterCredentials(driver, 'invalid-email-format', CONFIG.validPassword);
      await (await waitForDisplayed(driver, SELECTORS.loginBtn)).click();

      const welcomeEl = await waitForDisplayed(driver, SELECTORS.welcomeHeader);
      assert.strictEqual(await welcomeEl.isDisplayed(), true);
    });

    it('TC-APP-008: should reject SQL injection payload in email field safely', async function () {
      await enterCredentials(driver, "' OR '1'='1", 'TestPass@123');
      await (await waitForDisplayed(driver, SELECTORS.loginBtn)).click();

      const welcomeEl = await waitForDisplayed(driver, SELECTORS.welcomeHeader);
      assert.strictEqual(await welcomeEl.isDisplayed(), true);
    });
  });

  describe('4. Navigation, Lifecycle & Orientation', function () {
    it('TC-APP-009: should navigate to SignupScreen and return via Android back', async function () {
      const signupEl = await waitForDisplayed(driver, SELECTORS.signupLink);
      await signupEl.click();

      await driver.back();
      const welcomeEl = await waitForDisplayed(driver, SELECTORS.welcomeHeader);
      assert.strictEqual(await welcomeEl.isDisplayed(), true);
    });

    it('TC-APP-010: should preserve LoginScreen across landscape rotation and app backgrounding', async function () {
      await driver.setOrientation('LANDSCAPE');
      const welcomeLandscape = await waitForDisplayed(driver, SELECTORS.welcomeHeader);
      assert.strictEqual(await welcomeLandscape.isDisplayed(), true);

      await driver.setOrientation('PORTRAIT');
      await driver.background(2);
      const welcomeRestored = await waitForDisplayed(driver, SELECTORS.welcomeHeader);
      assert.strictEqual(await welcomeRestored.isDisplayed(), true);
    });
  });
});

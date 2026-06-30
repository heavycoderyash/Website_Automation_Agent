import { chromium } from 'playwright';

export class BrowserController {
  constructor() {
    this.browser = null;
    this.context = null;
    this.page = null;
  }

  async init() {
    this.browser = await chromium.launch({ headless: false });
    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 }
    });
    this.page = await this.context.newPage();
  }

  async navigate(url) {
    console.log(`\n🌐 Navigating to: ${url}`);
    await this.page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  }

  async takeScreenshot(path = 'screenshot.png') {
    // FIXED: Capture the full page so we can see forms lower down the screen
    await this.page.screenshot({ path, fullPage: true });
    console.log(`📸 Full-page screenshot saved to ${path}`);
  }

  async getInteractiveElements() {
    await this.page.waitForTimeout(2000); // Wait for animations to settle

    return await this.page.evaluate(() => {
      const interactives = document.querySelectorAll('input, textarea, button, [role="button"]');
      const elementList = [];

      interactives.forEach((el, index) => {
        // ULTIMATE VISIBILITY CHECK: Ignores Shadcn's hidden "Code" tabs and mobile menus
        if (!el.checkVisibility || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
          return; 
        }

        const generatedId = `element-${index}`;
        el.setAttribute('data-agent-id', generatedId);

        let labelText = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.innerText || '';
        const idAttr = el.getAttribute('id');
        if (idAttr) {
          const labelEl = document.querySelector(`label[for="${idAttr}"]`);
          if (labelEl) labelText = labelEl.textContent;
        }

        elementList.push({
          id: generatedId,
          tag: el.tagName.toLowerCase(),
          type: el.getAttribute('type') || 'text',
          description: labelText.trim().substring(0, 100)
        });
      });

      return elementList;
    });
  }

  async type(id, text) {
    const selector = `[data-agent-id="${id}"]`;
    console.log(`⌨️ Attempting to type "${text}" into ${id}`);
    
    const element = this.page.locator(selector).first();
    await element.scrollIntoViewIfNeeded();

    // 1. Force the click to pierce through any of Shadcn's decorative CSS wrappers
    await element.click({ force: true }); 
    
    // 2. Clear the field like a human (Select All -> Backspace)
    await this.page.keyboard.press('Meta+A'); // Use 'Control+A' if you are running this on Windows!
    await this.page.keyboard.press('Backspace');

    // 3. NUCLEAR OPTION: Type on the global keyboard into whatever is actively focused.
    // React cannot distinguish this from a real human typing.
    await this.page.keyboard.type(text, { delay: 100 });
    
    // 4. Tab away to trigger React Hook Form's validation (makes the error text go away)
    await this.page.keyboard.press('Tab');
  }

  async click(id) {
    const selector = `[data-agent-id="${id}"]`;
    console.log(`🖱️ Attempting to click ${id}`);
    
    const element = this.page.locator(selector).first();
    await element.scrollIntoViewIfNeeded();

    // Use force: true to bypass Shadcn's overlapping div structures
    await element.click({ force: true });
  }

  // Add these methods inside your BrowserController class

  // Universal Click (works on Canvas and normal elements)
  async clickXY(x, y) {
    console.log(`🖱️ Clicking coordinate [${x}, ${y}]`);
    await this.page.mouse.click(x, y);
    await this.page.waitForTimeout(500);
  }

  // Click and Drag (Essential for Excalidraw drawing)
  async drag(startX, startY, endX, endY) {
    console.log(`✏️ Dragging from [${startX}, ${startY}] to [${endX}, ${endY}]`);
    await this.page.mouse.move(startX, startY);
    await this.page.mouse.down();
    // Move in smaller steps to mimic human drawing, otherwise Excalidraw might ignore it
    await this.page.mouse.move(endX, endY, { steps: 10 }); 
    await this.page.mouse.up();
    await this.page.waitForTimeout(500);
  }

  // Universal text entry (just types into whatever is currently focused)
  async typeBlind(text) {
    console.log(`⌨️ Typing: "${text}"`);
    await this.page.keyboard.type(text, { delay: 50 });
  }

  async pressKey(key) {
    console.log(`🎹 Pressing key: ${key}`);
    await this.page.keyboard.press(key);
  }

  async close() {
    if (this.browser) await this.browser.close();
  }
}
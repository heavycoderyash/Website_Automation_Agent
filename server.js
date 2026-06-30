import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import { chromium } from 'playwright';
import { decideNextAction } from './agent.js'; 

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Middleware to serve static files and parse JSON bodies
app.use(express.static('public'));
app.use(express.json());

app.post('/api/run-agent', async (req, res) => {
    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Transfer-Encoding', 'chunked');

    const sendLog = (status, message, images = []) => {
        res.write(JSON.stringify({ status, message, images }) + '\n');
    };

    let browser;
    try {
        sendLog('STARTING', 'Initializing Playwright Engine...');
        const screenshotDir = path.join(__dirname, 'public', 'screenshots');
        await fs.mkdir(screenshotDir, { recursive: true });

        const targetUrl = req.body.url || 'https://ui.shadcn.com/docs/forms/react-hook-form';
        const taskGoal = req.body.goal || "Complete the primary task on this page.";

        // Headless must be true for backend execution
        browser = await chromium.launch({ headless: true }); 
        const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
        const page = await context.newPage();

        // 1. NAVIGATE
        sendLog('NAVIGATING', `Navigating to ${targetUrl}...`);
        await page.goto(targetUrl, { waitUntil: 'networkidle' });
        
        const initialScreenshot = path.join(screenshotDir, '00-initial.png');
        await page.screenshot({ path: initialScreenshot, fullPage: true });
        sendLog('PERCEPTION', 'Initial page state captured.', ['/screenshots/00-initial.png']);

        // 2. DYNAMIC DOM PARSING
        sendLog('SCANNING', 'Extracting interactive visual elements...');
        await page.waitForTimeout(2000); 
        
        const elements = await page.evaluate(() => {
            const interactives = document.querySelectorAll('input, textarea, button, [role="button"], [role="radio"], [role="checkbox"]');
            const elementList = [];
            
            interactives.forEach((el, index) => {
                if (!el.checkVisibility || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return; 
                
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
                    type: el.getAttribute('type') || el.getAttribute('role') || 'text',
                    description: labelText.trim().substring(0, 100)
                });
            });
            return elementList;
        });

        // 3. AI REASONING
        const viewportSize = page.viewportSize();
        sendLog('REASONING', `Asking LLM to fulfill goal: "${taskGoal}"...`);
        const actions = await decideNextAction(elements, viewportSize, targetUrl, taskGoal);
        sendLog('AI_DECISION', `LLM generated ${actions.length} structured actions.`);

        // 4. DYNAMIC UNIVERSAL EXECUTION LOOP
        let stepCount = 1;
        const capturedImages = ['/screenshots/00-initial.png'];

        for (const step of actions) {
            if (step.action === 'done') {
                sendLog('SUCCESS', 'Agent determined task is fully complete.');
                break;
            }
            
            // Standard DOM Actions (Forms)
            if (step.action === 'type_id') {
                sendLog('ACTION', `Typing "${step.value}" into [${step.id}]`);
                const element = page.locator(`[data-agent-id="${step.id}"]`).first();
                await element.scrollIntoViewIfNeeded();
                await element.click({ force: true });
                await page.keyboard.press('Meta+A'); // Windows users may need 'Control+A'
                await page.keyboard.press('Backspace');
                await page.keyboard.type(step.value, { delay: 50 });
            } 
            else if (step.action === 'click_id') {
                sendLog('ACTION', `Clicking element [${step.id}]`);
                const element = page.locator(`[data-agent-id="${step.id}"]`).first();
                await element.scrollIntoViewIfNeeded();
                await element.click({ force: true });
            }
            // Canvas / Mouse / Keyboard Actions (Excalidraw, Games)
            else if (step.action === 'click_xy') {
                sendLog('ACTION', `Clicking coordinate [X:${step.x}, Y:${step.y}]`);
                await page.mouse.click(step.x, step.y);
            }
            else if (step.action === 'drag') {
                sendLog('ACTION', `Dragging from [X:${step.startX}, Y:${step.startY}] to [X:${step.endX}, Y:${step.endY}]`);
                await page.mouse.move(step.startX, step.startY);
                await page.mouse.down();
                await page.mouse.move(step.endX, step.endY, { steps: 10 });
                await page.mouse.up();
            }
            else if (step.action === 'press_key') {
                sendLog('ACTION', `Pressing keyboard key: [${step.key}]`);
                await page.keyboard.press(step.key);
            }
            
            await page.waitForTimeout(1000); 
            
            // Capture visual proof
            const screenshotName = `0${stepCount}-action.png`;
            await page.screenshot({ path: path.join(screenshotDir, screenshotName), fullPage: true });
            capturedImages.push(`/screenshots/${screenshotName}`);
            
            // Update frontend gallery
            sendLog('UPDATE', `Action complete. Visual state updated.`, capturedImages);
            stepCount++;
        }

        sendLog('SUCCESS', 'Execution cycle complete.', capturedImages);

    } catch (error) {
        sendLog('ERROR', error.message);
    } finally {
        if (browser) await browser.close();
        res.end(); 
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`\n🚀 Nexus AI Server running at http://localhost:${PORT}`);
});
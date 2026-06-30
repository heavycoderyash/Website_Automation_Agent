
# 🌐 Universal Web Agent OS (Nexus)

![Version](https://img.shields.io/badge/version-2.0.0-green.svg)
![Vanilla JS](https://img.shields.io/badge/Vanilla_JS-Strict-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-Headless-2EAD33?logo=playwright&logoColor=white)
![OpenAI](https://img.shields.io/badge/LLM-gpt--4o-412991?logo=openai&logoColor=white)

An autonomous, LLM-driven browser automation agent capable of generalized computer use. 

**Nexus** uses a dynamic Perception-Reasoning-Action loop. It maps the visual DOM on the fly, reasons about the user's goal using an LLM, and executes human-like interactions.

## 🚀 Key Features

* **Dynamic DOM Perception:** Injects transient identifiers (`data-agent-id`) into interactive elements at runtime, making it immune to website UI/UX updates.
* **Universal Action Space:** Capable of standard DOM manipulation (clicking, typing) as well as coordinate-based control (`click_xy`, `drag`) to interact with black-box canvas applications like Excalidraw.
* **React Virtual DOM Bypass:** Simulates global physical keystrokes (`pressSequentially`, `Meta+A`, `Backspace`) to guarantee compatibility with synthetic event managers like React Hook Form.
* **Cyber-Terminal UI:** A lightweight, dependency-free Vanilla JS frontend that streams real-time execution logs and visual artifacts using Server-Sent Events (Chunked Transfer Encoding).
* **Zero-Configuration Intelligence:** If a goal requires data but none is provided, the agent autonomously invents contextually appropriate dummy data to complete the task.

## 🧠 Architecture: The Agentic Loop

The system operates on a continuous, three-phase cognitive loop:

1. **Perception (Playwright):** The server navigates to the target URL, waits for network idle states, and filters out invisible elements using deep `checkVisibility` heuristics. It constructs a minified JSON representation of the interactive viewport.
2. **Reasoning (OpenAI API):** The LLM receives the DOM state, the viewport dimensions, and the target goal. It outputs a strict, structured JSON array of action commands.
3. **Execution (Express/Playwright):** The backend parses the LLM's commands, mapping transient IDs back to live browser nodes or mapping coordinates to Playwright's virtual mouse, executing the actions, and capturing visual state proofs.

## 🛠️ Tech Stack

* **Frontend:** Vanilla HTML, CSS, and JavaScript.
* **Backend:** Node.js + Express.
* **Browser Engine:** Playwright (Chromium).
* **Intelligence:** `gpt-4o` (via OpenAI / GitHub Models SDK).

## 💻 Installation & Setup

1. **Clone the repository and initialize the project:**
   ```bash
   git clone https://github.com/heavycoderyash/Website_Automation_Agent
   cd Website-Automation-Agent
   npm install
2. **Install Playwright Browsers:**
    ```bash
    npx playwright install chromium
3. **Configure Environment Variables:**
Create a `.env` file in the root directory and add your API credentials:
```env
Use either a standard OpenAI key or a GitHub Models PAT
OPENAI_API_KEY=your_api_key_here
BASE_URL=[https://models.github.ai/inference](https://models.github.ai/inference)
MODEL=gpt-4o

```


4. **Boot the Nexus Engine:**
```bash
node server.js

```


5. **Access the OS:**
Open your browser and navigate to `http://localhost:3000`.

## 📂 Project Structure

```text
/Website-Automation-Agent
├── .env                    
├── package.json            
├── server.js               # Express backend & Playwright orchestrator
├── agent.js                # LLM integration & prompt engineering
└── public/                 # Static frontend assets
    ├── index.html          
    ├── style.css           
    ├── script.js           
    └── screenshots/        # Directory for dynamic visual artifact captures
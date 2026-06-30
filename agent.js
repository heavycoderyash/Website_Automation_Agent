import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({ 
  baseURL: process.env.BASE_URL,
  apiKey: process.env.OPENAI_API_KEY 
});

export async function decideNextAction(elements, viewportSize, url, goal) {
  const prompt = `
    You are an autonomous Universal Web Agent.
    Current URL: ${url}
    Viewport Size: ${viewportSize.width}x${viewportSize.height}
    
    YOUR GOAL: "${goal}"
    
    INSTRUCTIONS:
    1. If the goal requires filling a form and NO specific data is provided, YOU MUST INVENT realistic dummy data to complete the process.
    2. Analyze the interactive elements below. 
    3. Determine the sequence of actions needed to achieve the goal.
    
    ACTION SPACE (You must ONLY output a JSON object containing an "actions" array using these commands):
    - { "action": "click_id", "id": "element-X" } : Clicks a parsed DOM element.
    - { "action": "type_id", "id": "element-X", "value": "text" } : Clears and types into a parsed DOM element.
    - { "action": "press_key", "key": "Enter" | "Tab" | "Escape" } : Presses a keyboard key.
    - { "action": "click_xy", "x": 100, "y": 200 } : Clicks a specific screen coordinate (use this for canvas or unparsed UI).
    - { "action": "drag", "startX": 100, "startY": 100, "endX": 200, "endY": 200 } : Clicks and drags. Use multiple of these to DRAW on a canvas.
    - { "action": "done" } : Use this ONLY when the goal is fully achieved.

    CURRENT DOM STATE:
    ${JSON.stringify(elements, null, 2)}
    
    Note on Drawing (Excalidraw): If the goal is to draw something (like a car) on a canvas, use the 'drag' command multiple times to draw lines connecting specific coordinates within the center of the viewport (e.g., center is around x:600, y:350).
  `;

  const response = await openai.chat.completions.create({
    model: process.env.MODEL, 
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.2 // Slightly higher temperature so it can invent creative dummy data
  });

  try {
    const parsed = JSON.parse(response.choices[0].message.content);
    return parsed.actions && Array.isArray(parsed.actions) ? parsed.actions : [];
  } catch (error) {
    console.error("Failed to parse LLM response:", error);
    return [];
  }
}
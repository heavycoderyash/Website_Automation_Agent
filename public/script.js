const startBtn = document.getElementById('start-btn');
const urlInput = document.getElementById('target-url');
const goalInput = document.getElementById('target-goal');
const terminal = document.getElementById('terminal-output');
const gallery = document.getElementById('gallery');

function addLog(message, type = 'process') {
    const time = new Date().toLocaleTimeString();
    const div = document.createElement('div');
    div.className = `log ${type}`;
    div.innerHTML = `<span class="time">[${time}]</span> <span>${message}</span>`;
    terminal.appendChild(div);
    terminal.scrollTop = terminal.scrollHeight;
}

startBtn.addEventListener('click', async () => {
    const url = urlInput.value.trim() || 'https://ui.shadcn.com/docs/forms/react-hook-form';
    const goal = goalInput.value.trim() || 'Complete the primary task on this page. Invent data if needed.';

    startBtn.disabled = true;
    startBtn.innerText = 'EXECUTING...';
    terminal.innerHTML = '';
    gallery.innerHTML = '';
    
    addLog(`Booting local agent environment targeting: ${url}`, 'system');

    try {
        const response = await fetch('/api/run-agent', { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, goal })
        });

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            const chunks = decoder.decode(value).split('\n').filter(Boolean);
            for (const chunk of chunks) {
                const data = JSON.parse(chunk);
                
                addLog(`[${data.status}] ${data.message}`, data.status === 'ERROR' ? 'error' : 'process');

                if (data.images && data.images.length > 0) {
                    gallery.innerHTML = ''; 
                    data.images.forEach((src, idx) => {
                        const img = document.createElement('img');
                        // Add a cache-busting query parameter so the browser updates the image instantly
                        img.src = `${src}?t=${new Date().getTime()}`;
                        img.alt = `Execution Step ${idx + 1}`;
                        gallery.appendChild(img);
                    });
                }
            }
        }
    } catch (error) {
        addLog(`NETWORK ERROR: ${error.message}`, 'error');
    } finally {
        startBtn.disabled = false;
        startBtn.innerText = 'EXECUTE';
        addLog('Execution cycle terminated.', 'system');
    }
});
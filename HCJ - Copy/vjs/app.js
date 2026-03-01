// vjs/app.js

// Stores exam results sent via postMessage (needed for iframe mode)
let examResults = null;

const views = {
    login: `
        <div class="min-h-screen bg-gradient-main">
          <div class="card w-450">
            <h1 class="title-blue text-center">Online Test Portal</h1>
            <div class="input-group">
                <label>Candidate Name</label>
                <input type="text" id="candidateName" class="input-field" value="Keerthana B">
            </div>
            <div class="input-group">
                <label>Roll No.</label>
                <input type="text" id="rollNo" class="input-field">
            </div>
            <div class="input-group">
                <label>Email</label>
                <input type="email" id="candidateEmail" class="input-field">
            </div>
            <div class="input-group">
                <label>Exam Code</label>
                <input type="text" id="examCode" class="input-field">
            </div>
            <div class="btn-container">
              <button onclick="handleLogin('embedded')" class="btn btn-purple">Login (Embedded)</button>
              <button onclick="handleLogin('iframe')" class="btn btn-blue">Login (Iframe)</button>
            </div>
          </div>
        </div>`,

    proctored: `
        <div class="main-wrapper">
            <div id="proview-container"></div>
            
            <div id="instructionOverlay" class="centered-overlay">
              <div class="card text-center" style="max-width: 400px;">
                <h2 class="title-blue">Instructions</h2>
                <p style="margin-bottom: 20px;">Ensure your camera is on and you are in a quiet room.</p>
                <button onclick="startTest()" class="btn btn-blue">Start Examination</button>
              </div>
            </div>

            <div id="testContainer" style="display: none;">
                <div id="render-target"></div>
            </div>
        </div>`,

    result: `
        <div class="min-h-screen bg-gradient-main">
          <div class="card text-center" style="width: 420px;">
            <h1 style="color: #15803d; font-size: 2rem; font-weight: 700; margin-bottom: 28px; line-height: 1.3;">Test Submitted<br>Successfully</h1>
            <div id="summary-content" style="text-align: left; margin: 24px 0;"></div>
            <p style="color: #6b7280; font-size: 0.95rem; margin-top: 28px; line-height: 1.6;">
              Thank you for writing the examination.<br>
              You may close this window.
            </p>
          </div>
        </div>`
};

function router() {
    const root = document.getElementById('app-root');
    const path = window.location.hash.replace('#', '') || 'login';
    root.innerHTML = views[path];
    if (path === 'result') renderResultSummary();
}

async function handleLogin(mode) {
    const roll = document.getElementById('rollNo').value;
    const email = document.getElementById('candidateEmail').value;

    if (!roll || !email) return alert("Please fill details");

    try {
        // Unified Proctoring Initialization for BOTH buttons
        await Proview.init({
            dsn: 'da3d7a7c-e6b0-4d2d-b4b9-8b3b46336f6d@proview.io/92',
            attendee_identifier: roll,
            workflow_identifier: 'wft001'
        });

        // Register global error handler (single handler — replaces any previous one)
        Proview.onError((err) => {
            console.error('Proview error:', err);
            if (err.type === 'critical') {
                // Critical errors impact core proctoring — surface to the user
                alert(`Proview critical error [${err.code}]: ${err.message}`);
            } else {
                // Warnings are non-blocking; log them for diagnostics
                console.warn(`Proview warning [${err.code}]: ${err.message}`);
            }
        });

        Proview.setAttendee({ email: email, identifier: roll });
        console.log("Proview session intializing");

        // Save choice for later
        localStorage.setItem('uiMode', mode);

        // SPA navigation
        window.location.hash = 'proctored';

        // Start proctoring session in background
        initProviewSession();
        console.log("Proview session intialized");
    } catch (e) {
        alert('Proctoring init failed: ' + e.message);
    }
}

function initProviewSession() {
    if (typeof Proview !== 'undefined' && Proview.session) {
        Proview.session.start();
    } else {
        setTimeout(initProviewSession, 300);
    }
}

function startTest() {
    document.getElementById('instructionOverlay').style.display = 'none';
    document.getElementById('testContainer').style.display = 'block';

    const mode = localStorage.getItem('uiMode');
    const target = document.getElementById('render-target');

    // Conditional Rendering based on the button clicked earlier
    if (mode === 'iframe') {
        target.innerHTML = `<iframe src="test.html" class="full-page-frame"></iframe>`;
    }
    else {
        // Embedded mode: inject content and trigger logic
        fetch('test.html')
            .then(res => res.text())
            .then(html => {
                target.innerHTML = html;
                loadScript('../vjs/test.js', () => {
                    if (typeof bootstrapTest === 'function') {
                        bootstrapTest();
                    }
                });
            });

        function loadScript(src, cb) {
            const s = document.createElement('script');
            s.src = src;
            s.onload = cb;
            document.body.appendChild(s);
        }
    }
}

function renderResultSummary() {
    // Use stored results from postMessage (iframe mode) or fall back to parent ExamState (embedded mode)
    const total = examResults?.total ?? ExamState.questions.length;
    const answered = examResults?.answered ?? ExamState.questions.filter(q => q.answered).length;
    const unanswered = total - answered;
    const target = document.getElementById('summary-content');
    if (target) {
        target.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 14px 0; border-bottom: 1px solid #e5e7eb;">
                <span style="font-weight: 600; font-size: 1rem; color: #111827;">Total Questions</span>
                <span style="font-weight: 700; font-size: 1.1rem; color: #111827;">${total}</span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 14px 0; border-bottom: 1px solid #e5e7eb;">
                <span style="font-weight: 600; font-size: 1rem; color: #16a34a;">Answered</span>
                <span style="font-weight: 700; font-size: 1.1rem; color: #16a34a;">${answered}</span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 14px 0;">
                <span style="font-weight: 600; font-size: 1rem; color: #dc2626;">Unanswered</span>
                <span style="font-weight: 700; font-size: 1.1rem; color: #dc2626;">${unanswered}</span>
            </div>
        `;
    }
}

// Global listener for the submission signal
window.addEventListener('message', (e) => {
    if (e.data?.type === 'SUBMIT_TEST') {
        // Store the results sent from the iframe's ExamState
        examResults = {
            total: e.data.total ?? ExamState.questions.length,
            answered: e.data.answered ?? ExamState.questions.filter(q => q.answered).length
        };
        Proview.session.stop(() => {
            window.location.hash = 'result';
        });
    }
});

window.addEventListener('hashchange', router);
window.addEventListener('load', router);
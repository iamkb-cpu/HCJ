// vjs/test.js

function renderUI() {
    const q = ExamState.questions[ExamState.currentQuestionIndex];

    document.getElementById('qHeader').innerText = `Question ${ExamState.currentQuestionIndex + 1}`;
    document.getElementById('qText').innerText = q.text;
    document.getElementById('flagBtn').innerText = q.flagged ? 'Unflag' : 'Flag for Review';

    const optionsDiv = document.getElementById('dynamicOptions');
    optionsDiv.innerHTML = '';

    if (q.type === 'mcq') {
        q.options.forEach(opt => {
            const checked = q.userAnswer === opt ? 'checked' : '';
            optionsDiv.innerHTML += `
                <label style="display: flex; align-items: center; gap: 10px; padding: 8px 0; cursor: pointer;">
                    <input type="radio" name="mcq" onchange="ExamState.markAnswered('${opt}'); renderUI();" ${checked}> 
                    <span>${opt}</span>
                </label>`;
        });
    } else if (q.type === 'oneword') {
        optionsDiv.innerHTML = `
            <input type="text" class="input-field" placeholder="Type your answer..." 
            value="${q.userAnswer || ''}" oninput="ExamState.markAnswered(this.value); updatePalette();">`;
    } else if (q.type === 'match') {
        q.pairs.forEach(pair => {
            optionsDiv.innerHTML += `
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 12px;">
                    <span style="width: 150px;">${pair.left}</span>
                    <select class="input-field" style="flex: 1;" onchange="ExamState.markAnswered(this.value, '${pair.left}'); renderUI();">
                        <option value="">Select Option</option>
                        ${q.pairs.map(p => `<option value="${p.right}" ${q.userAnswer[pair.left] === p.right ? 'selected' : ''}>${p.right}</option>`).join('')}
                    </select>
                </div>`;
        });
    }

    const isLast = ExamState.currentQuestionIndex === ExamState.questions.length - 1;
    document.getElementById('prevBtn').disabled = ExamState.currentQuestionIndex === 0;
    document.getElementById('nextBtn').style.display = isLast ? 'none' : 'block';
    document.getElementById('submitBtn').style.display = isLast ? 'block' : 'none';

    updatePalette();
}

function updatePalette() {
    const palette = document.getElementById('palette');
    palette.innerHTML = '';

    ExamState.questions.forEach((q, i) => {
        const btn = document.createElement('button');
        btn.innerText = i + 1;
        btn.onclick = () => goTo(i);
        btn.className = 'palette-btn';

        if (i === ExamState.currentQuestionIndex) {
            btn.classList.add('btn-blue');
        } else if (q.flagged) {
            btn.classList.add('bg-flagged');
        } else if (q.answered) {
            btn.classList.add('bg-answered');
        } else if (q.visited) {
            btn.classList.add('bg-visited');
        } else {
            btn.classList.add('bg-not-visited');
        }
        palette.appendChild(btn);
    });
}

function next() {
    if (ExamState.currentQuestionIndex < ExamState.questions.length - 1) {
        ExamState.currentQuestionIndex++;
        ExamState.questions[ExamState.currentQuestionIndex].visited = true;
        renderUI();
    }
}

function previous() {
    if (ExamState.currentQuestionIndex > 0) {
        ExamState.currentQuestionIndex--;
        renderUI();
    }
}

function toggleFlag() {
    ExamState.toggleFlag();
    renderUI();
}

function goTo(index) {
    ExamState.currentQuestionIndex = index;
    ExamState.questions[index].visited = true;
    renderUI();
}

function submitTest() {
    if (confirm("Submit test?")) {
        const total = ExamState.questions.length;
        const answered = ExamState.questions.filter(q => q.answered).length;
        window.parent.postMessage({ type: 'SUBMIT_TEST', total, answered }, '*');
    }
}

function bootstrapTest() {
    renderUI();
    ExamState.startTimer((time) => {
        const mins = Math.floor(time / 60);
        const secs = String(time % 60).padStart(2, '0');
        document.getElementById('timerText').innerText = `${mins}:${secs}`;
        document.getElementById('timerBar').style.width =
            `${(time / ExamState.totalTime) * 100}%`;
    });
}
if (window !== window.parent) {
    bootstrapTest();
}

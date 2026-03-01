// vjs/examstate.js
const ExamState = {
    totalTime: 45 * 60,
    timeLeft: 45 * 60,
    timerId: null,
    currentQuestionIndex: 0,
    
    // Updated question bank without video
    questions: [
        { type: 'mcq', text: 'What does CPU stand for?', options: ['Central Process Unit', 'Central Processing Unit', 'Central Program Unit'], userAnswer: null, answered: false, visited: true, flagged: false },
        { type: 'mcq', text: 'Which device stores data permanently?', options: ['RAM', 'Cache', 'Hard Disk', 'Register'], userAnswer: null, answered: false, visited: false, flagged: false },
        { type: 'oneword', text: 'Full form of RAM?', userAnswer: '', answered: false, visited: false, flagged: false },
        { type: 'match', text: 'Match the following:', pairs: [{ left: 'Input Device', right: 'Keyboard' }, { left: 'Output Device', right: 'Monitor' }, { left: 'Storage Device', right: 'Hard Disk' }], userAnswer: {}, answered: false, visited: false, flagged: false }
    ],

    startTimer(updateCallback) {
        if (this.timerId) return;
        this.timerId = setInterval(() => {
            if (this.timeLeft > 0) {
                this.timeLeft--;
                updateCallback(this.timeLeft);
            } else {
                clearInterval(this.timerId);
            }
        }, 1000);
    },

    toggleFlag() {
        const q = this.questions[this.currentQuestionIndex];
        q.flagged = !q.flagged;
    },

    markAnswered(value, matchKey = null) {
        const q = this.questions[this.currentQuestionIndex];
        q.visited = true;
        if (q.type === 'match' && matchKey) {
            q.userAnswer[matchKey] = value;
            q.answered = q.pairs.every(p => q.userAnswer[p.left] && q.userAnswer[p.left] !== '');
        } else {
            q.userAnswer = value;
            q.answered = q.type === 'oneword' ? value.trim().length > 0 : !!value;
        }
    }
};
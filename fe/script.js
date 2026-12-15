/**
 * MCQ Quiz App - Logic & Parser
 */

class QuizApp {
    constructor() {
        this.questions = [];
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.userAnswers = [];
        this.isQuizFinished = false;
        this.mode = null; // null | 'mcq' | 'fill'

        // UI Elements
        this.screens = {
            start: document.getElementById('start-screen'),
            quiz: document.getElementById('quiz-screen'),
            result: document.getElementById('result-screen')
        };
        
        this.modeStep = document.getElementById('mode-step');
        this.inputStep = document.getElementById('input-step');
        this.modeCards = document.querySelectorAll('.mode-card');
        this.changeModeBtn = document.getElementById('change-mode-btn');
        this.selectedModeLabel = document.getElementById('selected-mode-label');
        this.inputStepTitle = document.getElementById('input-step-title');
        this.inputStepDesc = document.getElementById('input-step-desc');
        this.startBtnText = document.getElementById('start-btn-text');

        this.mdInput = document.getElementById('md-input');
        this.startBtn = document.getElementById('start-btn');
        this.fileInput = document.getElementById('file-input');
        this.browseBtn = document.getElementById('browse-btn');
        
        this.questionText = document.getElementById('question-text');
        this.optionsContainer = document.getElementById('options-container');
        this.questionNumber = document.getElementById('question-number');
        this.scoreTracker = document.getElementById('score-tracker');
        this.progressFill = document.getElementById('progress-fill');
        
        this.prevBtn = document.getElementById('prev-btn');
        this.nextBtn = document.getElementById('next-btn');
        
        this.finalScore = document.getElementById('final-score');
        this.statTotal = document.getElementById('stat-total');
        this.statCorrect = document.getElementById('stat-correct');
        this.statWrong = document.getElementById('stat-wrong');
        this.restartBtn = document.getElementById('restart-btn');
        this.redoWrongBtn = document.getElementById('redo-wrong-btn');

        this.initEventListeners();
        this.initDragAndDrop();
    }

    initEventListeners() {
        this.modeCards.forEach(card => {
            card.addEventListener('click', () => this.selectMode(card.dataset.mode));
        });
        this.changeModeBtn.addEventListener('click', () => this.showModeSelection());
        this.startBtn.addEventListener('click', () => this.handleStart());
        this.browseBtn.addEventListener('click', () => this.fileInput.click());
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        this.nextBtn.addEventListener('click', () => this.goNext());
        this.prevBtn.addEventListener('click', () => this.goPrev());
        this.restartBtn.addEventListener('click', () => this.resetQuiz());
        this.redoWrongBtn.addEventListener('click', () => this.startRedoWrong());
    }

    initDragAndDrop() {
        const dropZone = this.screens.start;
        
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
            }, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => {
                dropZone.classList.add('drag-active');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => {
                dropZone.classList.remove('drag-active');
            }, false);
        });

        dropZone.addEventListener('drop', (e) => {
            if (!this.mode) {
                alert('Vui lòng chọn chế độ (Trắc nghiệm hoặc Điền nghĩa) trước khi thả file.');
                return;
            }
            const dt = e.dataTransfer;
            const file = dt.files[0];
            if (file) this.handleFileSelect({ target: { files: [file] } });
        }, false);
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            this.mdInput.value = event.target.result;
            // Reset input value to allow re-selecting the same file
            e.target.value = '';
            // Provide visual feedback
            this.handleStart();
        };
        reader.onerror = () => {
            e.target.value = '';
            alert('Không thể đọc file. Vui lòng thử lại.');
        };
        reader.readAsText(file);
    }

    selectMode(mode) {
        this.mode = mode === 'fill' ? 'fill' : 'mcq';

        if (this.mode === 'fill') {
            this.selectedModeLabel.textContent = 'Chế độ: Điền nghĩa (Tự luận)';
            this.inputStepTitle.textContent = 'Dán danh sách từ vựng';
            this.inputStepDesc.textContent = 'Hỗ trợ dạng "1. từ: nghĩa" (phan1_tuluan.md), bảng Markdown (phan1.md) hoặc file trắc nghiệm.';
            this.mdInput.placeholder = 'Ví dụ:\n1. abide by (v, /əˈbaɪd baɪ/): tuân thủ, tuân theo\n2. participant (n): người tham gia';
            this.startBtnText.textContent = 'Bắt đầu điền nghĩa';
        } else {
            this.selectedModeLabel.textContent = 'Chế độ: Trắc nghiệm (A, B, C, D)';
            this.inputStepTitle.textContent = 'Dán câu hỏi trắc nghiệm';
            this.inputStepDesc.textContent = 'Dán nội dung từ file Markdown (.md) của bạn vào đây để tạo bài trắc nghiệm.';
            this.mdInput.placeholder = 'Dán nội dung (Ví dụ: ### Câu 1: ... A. ... B. ... Đáp án: A) hoặc kéo thả file .md vào đây...';
            this.startBtnText.textContent = 'Tạo bài Quiz';
        }

        this.modeStep.classList.add('hidden');
        this.inputStep.classList.remove('hidden');
        setTimeout(() => this.mdInput.focus(), 0);
    }

    showModeSelection() {
        this.mode = null;
        this.inputStep.classList.add('hidden');
        this.modeStep.classList.remove('hidden');
    }

    handleStart() {
        if (!this.mode) {
            alert('Vui lòng chọn chế độ học trước.');
            return;
        }
        const rawText = this.mdInput.value.trim();
        if (!rawText) {
            alert('Vui lòng dán nội dung Markdown vào ô văn bản.');
            return;
        }

        this.questions = this.mode === 'fill'
            ? this.parseFillQuestions(rawText)
            : this.parseMarkdown(rawText);
        
        if (this.questions.length === 0) {
            const msg = this.mode === 'fill'
                ? 'Không tìm thấy từ vựng/câu hỏi hợp lệ để điền nghĩa. Hỗ trợ bảng Markdown (phan1.md), file trắc nghiệm (phan1_quiz.md), hoặc dạng "từ: nghĩa".'
                : 'Không tìm thấy câu hỏi nào hợp lệ trong nội dung của bạn. Hãy kiểm tra lại định dạng (Câu X: ... Đáp án: X)';
            alert(msg);
            return;
        }

        this.startQuiz();
    }

    parseMarkdown(text) {
        const questions = [];
        
        // Normalize text: Replace fancy characters, normalize line endings
        text = text.replace(/[：]/g, ':').replace(/\r\n/g, '\n');
        
        // Split into potential blocks: double newlines, headers, or question markers
        // We avoid splitting at simple bold text that doesn't look like a question start
        let questionBlocks = text.split(/(?:\n\s*(?=\n|#+|(?:\*\*|)?(?:Câu|Question|Q|C|Ques|Part|Module|Unit)\s*\d+))/i);
        
        // Filter out empty blocks
        questionBlocks = questionBlocks.filter(b => b.trim().length > 0);
        
        questionBlocks.forEach(block => {
            const lines = block.split('\n').map(l => l.trim()).filter(l => l !== '');
            if (lines.length < 2) return;

            let qText = '';
            const options = [];
            let correctAnswer = '';
            let correctAnswerValue = ''; // Store value if it's not a single letter
            let foundOptions = false;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                
                // Detection for options: A. text, [A] text, A) text, - A. text, etc.
                const optMatch = line.match(/^(?:[-*•]\s*)?([A-E])[.)\s\]\-]+(.+)/i);
                
                if (optMatch) {
                    foundOptions = true;
                    options.push({
                        letter: optMatch[1].toUpperCase(),
                    text: optMatch[2].replace(/\*\*/g, '').trim()
                    });
                    continue;
                }

                // Detection for answer: "Đáp án: A", "Answer: A", or even "Đáp án: 2"
                const ansMatch = line.match(/(?:Đáp án|Answer|Correct|Result|Key|Ans|Chọn)[:\s-*]+(.+)/i);
                if (ansMatch) {
                    let val = ansMatch[1].replace(/[*#_]/g, '').trim();
                    // Handle cases like "A. text" or "A) text" in the answer line
                    const subMatch = val.match(/^([A-E])[.)\s\-]/i);
                    if (subMatch) val = subMatch[1];

                    if (val.length === 1 && val.match(/[A-E]/i)) {
                        correctAnswer = val.toUpperCase();
                    } else {
                        correctAnswerValue = val;
                    }
                    continue;
                }

                // If it's not an option or answer, and we haven't found options yet, it's part of the question text
                if (!foundOptions) {
                    // Remove prefixes like "Câu 1:", "1.", "###", etc. from the first line
                    let cleanedLine = line;
                    if (i === 0) {
                        cleanedLine = line.replace(/^(?:#+\s*|(?:\*\*|))?(?:Câu|Question|Q|C|Ques|Part|Module|Unit)\s*\d*\s*[:.-]?\s*/i, '')
                                           .replace(/^\d+\s*[:.-]\s*/, '')
                                           .replace(/[*#_]/g, '');
                    } else {
                        cleanedLine = line.replace(/[*#_]/g, '');
                    }
                    
                    cleanedLine = cleanedLine.trim();
                    if (cleanedLine) {
                       qText += (qText ? ' ' : '') + cleanedLine;
                    }
                } else if (!correctAnswer) {
                    // If we found options but the line is NOT an option or answer keyword, check if it's a bolded answer like **A**
                    const boldAnsMatch = line.match(/\*\*([A-E])\*\*/);
                    if (boldAnsMatch) correctAnswer = boldAnsMatch[1].toUpperCase();
                }
            }

            // If we have a value but no letter, try to match the value to an option's text
            if (!correctAnswer && correctAnswerValue) {
                const match = options.find(opt => opt.text.toLowerCase() === correctAnswerValue.toLowerCase());
                if (match) correctAnswer = match.letter;
            }

            // Final check for unlabelled answers (just a single letter on a line after options)
            if (!correctAnswer && foundOptions) {
                for (let i = lines.length - 1; i >= 0; i--) {
                    const line = lines[i].trim();
                    if (line.match(/^[A-E]$/i)) {
                        correctAnswer = line.toUpperCase();
                        break;
                    }
                }
            }

            if (qText && options.length >= 2 && correctAnswer) {
                questions.push({
                    text: qText,
                    options: options,
                    answer: correctAnswer
                });
            }
        });

        return questions;
    }

    /**
     * Parse vocabulary lists, Markdown tables, or MCQ blocks into fill-in-the-meaning questions.
     */
    parseFillQuestions(text) {
        const normalized = text.replace(/[：]/g, ':').replace(/\r\n/g, '\n');
        const lines = normalized.split('\n').map(l => l.trim()).filter(Boolean);

        // 1. Markdown table (e.g. phan1.md: | STT | Từ | Phiên âm | Loại | Nghĩa | ... |)
        const tableLines = lines.filter(l => l.startsWith('|') && l.includes('|'));
        if (tableLines.length >= 2) {
            const rows = tableLines
                .map(l => l.replace(/^\||\|$/g, '').split('|').map(c => c.trim()))
                .filter(cols => cols.length >= 2 && !cols.every(c => /^:?-{2,}:?$/.test(c)));

            if (rows.length >= 2) {
                let wordIdx = 0;
                let meaningIdx = 1;
                let posIdx = -1;
                let ipaIdx = -1;
                let startRow = 0;

                const headerLower = rows[0].map(c => c.toLowerCase());
                const looksLikeHeader = headerLower.some(h =>
                    h.includes('từ') || h.includes('word') || h.includes('nghĩa') || h.includes('stt')
                );

                if (looksLikeHeader) {
                    startRow = 1;
                    const foundWord = headerLower.findIndex(h =>
                        h === 'từ' || h.includes('từ/') || h.includes('từ vựng') || h.includes('word')
                    );
                    const foundMeaning = headerLower.findIndex(h => h.includes('nghĩa') || h.includes('meaning'));
                    const foundPos = headerLower.findIndex(h => h.includes('loại'));
                    const foundIpa = headerLower.findIndex(h => h.includes('phiên âm') || h.includes('ipa'));

                    if (foundWord !== -1) wordIdx = foundWord;
                    if (foundMeaning !== -1) meaningIdx = foundMeaning;
                    posIdx = foundPos;
                    ipaIdx = foundIpa;
                } else if (rows[0].length >= 5 && /^\d+$/.test(rows[0][0])) {
                    wordIdx = 1;
                    ipaIdx = 2;
                    posIdx = 3;
                    meaningIdx = 4;
                }

                const tableQuestions = [];
                for (let i = startRow; i < rows.length; i++) {
                    const cols = rows[i];
                    const word = cols[wordIdx];
                    const meaning = cols[meaningIdx];
                    if (!word || !meaning) continue;

                    const metaParts = [];
                    if (posIdx !== -1 && cols[posIdx]) metaParts.push(cols[posIdx]);
                    if (ipaIdx !== -1 && cols[ipaIdx]) metaParts.push(cols[ipaIdx]);
                    const prompt = metaParts.length > 0
                        ? `Nhập nghĩa tiếng Việt của từ "${word}" (${metaParts.join(' - ')})`
                        : `Nhập nghĩa tiếng Việt của từ "${word}"`;

                    tableQuestions.push({ type: 'fill', text: prompt, answer: meaning });
                }
                if (tableQuestions.length > 0) return tableQuestions;
            }
        }

        // 2. MCQ Markdown format (e.g. cauhoi_quiz.md / phan1_quiz.md)
        const mcqQuestions = this.parseMarkdown(normalized);
        if (mcqQuestions.length > 0) {
            return mcqQuestions.map(q => {
                const correctOpt = q.options.find(o => o.letter === q.answer);
                return {
                    type: 'fill',
                    text: q.text,
                    answer: correctOpt ? correctOpt.text : q.answer
                };
            });
        }

        // 3. 4-line vocabulary block format (e.g. cauhoi.md: Từ / Loại / IPA / Nghĩa)
        const has4LineHeader = lines.length >= 4 && lines[0].toLowerCase().includes('từ');
        const firstIpaIdx = has4LineHeader ? 6 : 2;
        if (lines.length >= firstIpaIdx + 2 && lines.length % 4 === 0 && lines[firstIpaIdx].startsWith('/')) {
            const blockQuestions = [];
            const startIdx = has4LineHeader ? 4 : 0;
            for (let i = startIdx; i + 3 < lines.length; i += 4) {
                const word = lines[i];
                const pos = lines[i + 1];
                const ipa = lines[i + 2];
                const meaning = lines[i + 3];
                if (word && meaning) {
                    blockQuestions.push({
                        type: 'fill',
                        text: `Nhập nghĩa tiếng Việt của từ "${word}" (${pos} - ${ipa})`,
                        answer: meaning
                    });
                }
            }
            if (blockQuestions.length > 0) return blockQuestions;
        }

        // 4. Simple "word : meaning" or "word - meaning" lines
        const pairQuestions = [];
        for (const line of lines) {
            const match = line.match(/^(?:\d+[.)]\s*)?(.+?)\s*(?::| - |–)\s*(.+)$/);
            if (match) {
                const word = match[1].replace(/[*#`]/g, '').trim();
                const meaning = match[2].replace(/[*#`]/g, '').trim();
                if (word && meaning) {
                    pairQuestions.push({
                        type: 'fill',
                        text: `Nhập nghĩa tiếng Việt của từ "${word}"`,
                        answer: meaning
                    });
                }
            }
        }
        return pairQuestions;
    }

    normalizeMeaningText(text) {
        return text
            .normalize('NFC')
            .toLowerCase()
            .replace(/\([^)]*\)/g, ' ')
            .replace(/[.!?'"`~]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    checkFillAnswer(userInput, expectedMeaning) {
        const normalizedInput = this.normalizeMeaningText(userInput);
        if (!normalizedInput) return false;

        const fullNormalized = this.normalizeMeaningText(expectedMeaning);
        if (normalizedInput === fullNormalized) return true;

        // Strip parenthetical notes BEFORE splitting so commas inside (...) don't break parts
        const withoutParens = expectedMeaning.replace(/\([^)]*\)/g, ' ');
        const acceptedParts = withoutParens
            .split(/[,;/]/)
            .map(part => this.normalizeMeaningText(part))
            .filter(Boolean);

        return acceptedParts.some(part => part === normalizedInput);
    }


    startQuiz() {
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.userAnswers = new Array(this.questions.length).fill(null);
        this.isQuizFinished = false;
        
        this.switchScreen('quiz');
        this.renderQuestion();
    }

    switchScreen(screenName) {
        Object.values(this.screens).forEach(s => s.classList.remove('active'));
        this.screens[screenName].classList.add('active');
        window.scrollTo(0, 0);
    }

    renderQuestion() {
        const question = this.questions[this.currentQuestionIndex];
        const userAnswer = this.userAnswers[this.currentQuestionIndex];
        
        this.questionText.textContent = question.text;
        this.questionNumber.textContent = `Câu hỏi ${this.currentQuestionIndex + 1}/${this.questions.length}`;
        this.scoreTracker.textContent = `Đúng: ${this.score}`;
        
        const progress = ((this.currentQuestionIndex + 1) / this.questions.length) * 100;
        this.progressFill.style.width = `${progress}%`;

        this.optionsContainer.innerHTML = '';
        if (question.type === 'fill') {
            this.renderFillQuestion(question, userAnswer);
        } else {
            question.options.forEach(opt => {
                const btn = document.createElement('button');
                btn.className = 'option-btn';
                if (userAnswer === opt.letter) btn.classList.add('selected');
                
                // If already answered this question, show feedback
                if (userAnswer !== null) {
                    btn.classList.add('disabled');
                    if (opt.letter === question.answer) btn.classList.add('correct');
                    else if (userAnswer === opt.letter) btn.classList.add('wrong');
                }

                btn.innerHTML = `
                    <span class="letter">${opt.letter}</span>
                    <span class="option-text">${opt.text}</span>
                `;

                btn.onclick = () => this.handleOptionClick(opt.letter);
                this.optionsContainer.appendChild(btn);
            });
        }

        // Update nav buttons
        this.prevBtn.disabled = this.currentQuestionIndex === 0;
        this.nextBtn.textContent = this.currentQuestionIndex === this.questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo';
    }

    renderFillQuestion(question, userAnswer) {
        const container = document.createElement('div');
        container.className = 'fill-container';

        const inputGroup = document.createElement('div');
        inputGroup.className = 'fill-input-group';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'fill-input';
        input.placeholder = 'Nhập nghĩa tiếng Việt rồi nhấn Enter...';
        input.autocomplete = 'off';

        const submitBtn = document.createElement('button');
        submitBtn.type = 'button';
        submitBtn.className = 'primary-btn fill-submit-btn';
        submitBtn.textContent = 'Kiểm tra';

        if (userAnswer !== null) {
            input.value = userAnswer.input;
            input.disabled = true;
            input.classList.add(userAnswer.isCorrect ? 'correct' : 'wrong');
            submitBtn.disabled = true;
        } else {
            submitBtn.onclick = () => this.handleFillSubmit(input.value);
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.handleFillSubmit(input.value);
                }
            });
        }

        inputGroup.appendChild(input);
        inputGroup.appendChild(submitBtn);
        container.appendChild(inputGroup);

        if (userAnswer !== null) {
            const feedback = document.createElement('div');
            feedback.className = `fill-feedback ${userAnswer.isCorrect ? 'correct' : 'wrong'}`;

            const title = document.createElement('div');
            title.className = 'fill-feedback-title';
            title.textContent = userAnswer.isCorrect ? 'Chính xác!' : 'Chưa đúng';

            const answerLine = document.createElement('div');
            answerLine.className = 'fill-feedback-answer';
            answerLine.textContent = `Đáp án đúng: ${question.answer}`;

            feedback.appendChild(title);
            feedback.appendChild(answerLine);

            if (!userAnswer.isCorrect) {
                const overrideBtn = document.createElement('button');
                overrideBtn.type = 'button';
                overrideBtn.className = 'override-btn';
                overrideBtn.textContent = 'Vẫn tính đúng (đồng nghĩa)';
                overrideBtn.onclick = () => this.overrideFillCorrect();
                feedback.appendChild(overrideBtn);
            }

            container.appendChild(feedback);
        }

        this.optionsContainer.appendChild(container);
        if (userAnswer === null) {
            setTimeout(() => input.focus(), 0);
        } else {
            setTimeout(() => this.nextBtn.focus(), 0);
        }
    }

    handleFillSubmit(rawInput) {
        if (this.userAnswers[this.currentQuestionIndex] !== null) return;
        const trimmed = rawInput.trim();
        if (!trimmed) return;

        const question = this.questions[this.currentQuestionIndex];
        const isCorrect = this.checkFillAnswer(trimmed, question.answer);
        this.userAnswers[this.currentQuestionIndex] = { input: trimmed, isCorrect };
        if (isCorrect) this.score++;

        this.renderQuestion();
    }

    overrideFillCorrect() {
        const current = this.userAnswers[this.currentQuestionIndex];
        if (!current || current.isCorrect) return;
        current.isCorrect = true;
        this.score++;
        this.renderQuestion();
    }

    handleOptionClick(letter) {
        if (this.userAnswers[this.currentQuestionIndex] !== null) return;

        this.userAnswers[this.currentQuestionIndex] = letter;
        const correct = this.questions[this.currentQuestionIndex].answer;
        
        if (letter === correct) {
            this.score++;
        }

        this.renderQuestion();
    }

    goNext() {
        if (this.currentQuestionIndex < this.questions.length - 1) {
            this.currentQuestionIndex++;
            this.renderQuestion();
        } else {
            this.showResults();
        }
    }

    goPrev() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.renderQuestion();
        }
    }

    showResults() {
        this.isQuizFinished = true;
        this.finalScore.textContent = `${this.score}/${this.questions.length}`;
        this.statTotal.textContent = this.questions.length;
        this.statCorrect.textContent = this.score;
        this.statWrong.textContent = this.questions.length - this.score;
        
        // Show/hide redo wrong button
        const wrongCount = this.questions.length - this.score;
        this.redoWrongBtn.style.display = wrongCount > 0 ? 'block' : 'none';

        const percentage = (this.score / this.questions.length) * 100;
        const msg = document.getElementById('result-message');
        if (percentage >= 80) msg.textContent = "Tuyệt vời! Bạn là một bậc thầy kiến thức.";
        else if (percentage >= 50) msg.textContent = "Khá tốt! Hãy ôn tập thêm một chút nữa nhé.";
        else msg.textContent = "Cố gắng lên! Bạn cần dành thêm thời gian học tập.";

        this.switchScreen('result');
    }

    startRedoWrong() {
        const wrongQuestions = this.questions.filter((q, index) => {
            const ans = this.userAnswers[index];
            if (q.type === 'fill') return !ans || !ans.isCorrect;
            return ans !== q.answer;
        });

        if (wrongQuestions.length > 0) {
            this.questions = wrongQuestions;
            this.startQuiz();
        }
    }

    copyResults() {
        const text = `Kết quả Quiz: ${this.score}/${this.questions.length} (${Math.round(this.score/this.questions.length*100)}%)`;
        navigator.clipboard.writeText(text).then(() => {
            const btn = document.getElementById('copy-btn');
            const originalText = btn.innerHTML;
            btn.innerHTML = '<span>Đã sao chép!</span>';
            setTimeout(() => btn.innerHTML = originalText, 2000);
        });
    }

    resetQuiz() {
        this.switchScreen('start');
        this.mdInput.value = '';
        this.showModeSelection();
    }
}

// Initialize App via index.html scripts to avoid double instantiation

let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let hasValidated = false;
const quizBox = document.getElementById('quiz-box');

// Função profissional para ir buscar os dados ao ficheiro dados.json externo
async function loadQuizData() {
    try {
        const response = await fetch('dados.json');
        const rawJSONQuestions = await response.json();
        
        // Aplica a transformação dinâmica dos formatos exigidos
        questions = rawJSONQuestions.map(q => {
            if (q.question.toLowerCase().includes("sigla")) {
                return {
                    ...q,
                    type: "RESPOSTA CURTA",
                    correctAnswer: "FM",
                    rationale: "O Artigo 109.º dita o uso estrito da sigla 'FM' (Falta de Material) no sistema eletrónico."
                };
            }
            
            if (q.number === 3 || q.number === 10 || q.number === 17) {
                let isTrue = q.number !== 10;
                let updatedQuestion = isTrue 
                    ? "Verdadeiro ou Falso: No 1.º Ciclo é expressamente proibido o uso de smartphones em todo o espaço escolar."
                    : "Verdadeiro ou Falso: É permitido realizar até duas fichas de avaliação sumativa no mesmo dia letivo.";
                
                return {
                    ...q,
                    question: updatedQuestion,
                    type: "VERDADEIRO / FALSO",
                    options: [
                        {"text": "Verdadeiro", "isCorrect": isTrue, "rationale": isTrue ? q.options.find(o=>o.isCorrect).rationale : "Falso. O Artigo 125.º limita estritamente a um máximo de UMA ficha de avaliação por dia."},
                        {"text": "Falso", "isCorrect": !isTrue, "rationale": isTrue ? q.options.find(o=>o.isCorrect).rationale : "Correto! O Artigo 125.º proíbe a realização de mais do que uma ficha por dia."}
                    ]
                };
            }

            if (q.number === 2 || q.number === 12) {
                return {
                    ...q,
                    question: q.question + " (Selecione as 2 opções válidas)",
                    type: "CAIXAS DE VERIFICAÇÃO",
                    options: [
                        {"text": "Conselho Geral", "isCorrect": q.number === 2, "rationale": "O Conselho Geral define a direção estratégica."},
                        {"text": "Diretor do Agrupamento", "isCorrect": true, "rationale": "O Diretor detém a gestão executiva e nomeia coordenadores (Art. 26.º)."},
                        {"text": "Conselho Pedagógico", "isCorrect": q.number === 2, "rationale": "Órgão de coordenação pedagógica."},
                        {"text": "Associação de Estudantes", "isCorrect": false, "rationale": "Não é um órgão formal de administração e gestão."}
                    ]
                };
            }

            if (q.number === 25) {
                return {
                    ...q,
                    type: "CORRESPONDÊNCIA",
                    question: "Associe corretamente cada Serviço Escolar à sua respetiva função regulamentar:",
                    pairs: [
                        { item: "Ação Social Escolar (ASE)", correct: "Auxílios económicos e seguro", userAns: "" },
                        { item: "Conselho Administrativo", correct: "Orçamento e aprovação de contas", userAns: "" },
                        { item: "Portaria Principal", correct: "Controlo magnético e entradas", userAns: "" }
                    ],
                    pool: ["Auxílios económicos e seguro", "Orçamento e aprovação de contas", "Controlo magnético e entradas"],
                    rationale: "Os serviços estão distribuídos conforme as suas competências regimentais: ASE gere a vulnerabilidade económica, o C.A. delibera finanças e a Portaria executa a segurança física."
                };
            }

            return { ...q, type: "MÚLTIPLA ESCOLHA" };
        });

        renderQuestion();
    } catch (error) {
        quizBox.innerHTML = `<div class="question-text" style="color:var(--error)">Erro ao carregar a base de dados do quiz. Garante que o ficheiro dados.json está no repositório.</div>`;
    }
}

function renderQuestion() {
    hasValidated = false;
    if (currentQuestionIndex >= questions.length) {
        renderResults();
        return;
    }

    const q = questions[currentQuestionIndex];
    const progressPercent = (currentQuestionIndex / questions.length) * 100;

    let html = `
        <div class="progress-header">
            <span>Questão ${currentQuestionIndex + 1} de ${questions.length}</span>
            <span>${Math.round(progressPercent)}% Concluído</span>
        </div>
        <div class="progress-bar-bg"><div class="progress-bar-fill" style="width: ${progressPercent}%"></div></div>
        
        <span class="question-tag">${q.type}</span>
        <div class="question-text">${q.question}</div>
        <div class="hint-box">💡 <strong>Dica:</strong> ${q.hint || 'Analise as opções com base no Regulamento Interno.'}</div>
    `;

    if (q.type === "RESPOSTA CURTA") {
        html += `
            <input type="text" id="short-text-input" class="text-input" placeholder="Escreve aqui em maiúsculas (ex: AA)..." oninput="enableSubmitBtn()">
        `;
    } else if (q.type === "CORRESPONDÊNCIA") {
        html += `<div class="options-list">`;
        q.pairs.forEach((pair, idx) => {
            html += `
                <div class="match-row" id="match-row-${idx}">
                    <span class="match-label"><strong>${pair.item}</strong></span>
                    <select class="match-select" id="match-select-${idx}" onchange="checkMatchInputs()">
                        <option value="">-- Selecione o Par --</option>
                        ${q.pool.map(p => `<option value="${p}">${p}</option>`).join('')}
                    </select>
                </div>
            `;
        });
        html += `</div>`;
    } else {
        html += `<div class="options-list">`;
        q.options.forEach((opt, idx) => {
            let inputType = (q.type === "CAIXAS DE VERIFICAÇÃO") ? "checkbox" : "radio";
            html += `
                <label class="option-item" data-idx="${idx}">
                    <input type="${inputType}" name="quiz-opt" value="${idx}" onclick="enableSubmitBtn()">
                    <span>${opt.text}</span>
                </label>
            `;
        });
        html += `</div>`;
    }

    html += `
        <div class="rationale-box" id="rationale-container"></div>
        <button id="action-button" class="action-btn" disabled onclick="handleAction()">Validar Resposta</button>
    `;

    quizBox.innerHTML = html;
}

function enableSubmitBtn() {
    if (hasValidated) return;
    document.getElementById('action-button').disabled = false;
}

function checkMatchInputs() {
    if (hasValidated) return;
    let allSelected = true;
    const q = questions[currentQuestionIndex];
    q.pairs.forEach((_, idx) => {
        if (document.getElementById(`match-select-${idx}`).value === "") allSelected = false;
    });
    document.getElementById('action-button').disabled = !allSelected;
}

function handleAction() {
    if (!hasValidated) {
        validateResponse();
    } else {
        currentQuestionIndex++;
        renderQuestion();
    }
}

function validateResponse() {
    hasValidated = true;
    const q = questions[currentQuestionIndex];
    const btn = document.getElementById('action-button');
    const rationaleContainer = document.getElementById('rationale-container');
    let isUserCorrect = false;
    let feedbackText = "";

    if (q.type === "RESPOSTA CURTA") {
        const inputEl = document.getElementById('short-text-input');
        inputEl.disabled = true;
        isUserCorrect = (inputEl.value.trim().toUpperCase() === q.correctAnswer.toUpperCase());
        feedbackText = q.rationale;
        inputEl.style.borderColor = isUserCorrect ? "var(--success)" : "var(--error)";
    } else if (q.type === "CORRESPONDÊNCIA") {
        let perfectMatch = true;
        q.pairs.forEach((pair, idx) => {
            const selectEl = document.getElementById(`match-select-${idx}`);
            selectEl.disabled = true;
            if (selectEl.value === pair.correct) {
                document.getElementById(`match-row-${idx}`).classList.add('correct');
            } else {
                document.getElementById(`match-row-${idx}`).classList.add('wrong');
                perfectMatch = false;
            }
        });
        isUserCorrect = perfectMatch;
        feedbackText = q.rationale;
    } else if (q.type === "CAIXAS DE VERIFICAÇÃO") {
        const checkedBoxes = document.querySelectorAll('input[name="quiz-opt"]:checked');
        let userSelectedIdxs = Array.from(checkedBoxes).map(cb => parseInt(cb.value));
        
        document.querySelectorAll('input[name="quiz-opt"]').forEach(i => i.disabled = true);
        
        isUserCorrect = q.options.every((opt, idx) => {
            if (opt.isCorrect) return userSelectedIdxs.includes(idx);
            return !userSelectedIdxs.includes(idx);
        });

        q.options.forEach((opt, idx) => {
            const el = document.querySelector(`.option-item[data-idx="${idx}"]`);
            if (opt.isCorrect) el.classList.add('correct');
            if (userSelectedIdxs.includes(idx) && !opt.isCorrect) el.classList.add('wrong');
        });
        
        feedbackText = q.options.find(o => o.isCorrect).rationale;
    } else {
        const selectedInput = document.querySelector('input[name="quiz-opt"]:checked');
        const selectedIdx = parseInt(selectedInput.value);
        isUserCorrect = q.options[selectedIdx].isCorrect;
        feedbackText = q.options[selectedIdx].rationale;

        document.querySelectorAll('input[name="quiz-opt"]').forEach(i => i.disabled = true);

        q.options.forEach((opt, idx) => {
            const el = document.querySelector(`.option-item[data-idx="${idx}"]`);
            if (opt.isCorrect) el.classList.add('correct');
            if (idx === selectedIdx && !opt.isCorrect) el.classList.add('wrong');
        });
    }

    rationaleContainer.innerHTML = `<strong>Explicação:</strong> ${feedbackText}`;
    rationaleContainer.style.background = isUserCorrect ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)";
    rationaleContainer.style.borderLeft = `4px solid ${isUserCorrect ? 'var(--success)' : 'var(--error)'}`;
    rationaleContainer.style.display = "block";

    if (isUserCorrect) score++;
    btn.innerText = "Avançar para a Próxima";
}

function renderResults() {
    const finalPercent = Math.round((score / questions.length) * 100);
    let performanceMsg = "";

    if (finalPercent === 100) performanceMsg = "Excelente! Demonstra um domínio absoluto e cirúrgico do Regulamento Interno.";
    else if (finalPercent >= 75) performanceMsg = "Muito Bom! Conhece de forma sólida as regras estruturais e de convivência escolar.";
    else if (finalPercent >= 50) performanceMsg = "Suficiente. Recomenda-se uma leitura atenta do normativo institucional.";
    else performanceMsg = "Necessita de Melhoria. Recomenda-se rever os artigos associados à assiduidade e segurança.";

    quizBox.innerHTML = `
        <div class="results-screen">
            <div class="question-tag" style="background:rgba(16,185,129,0.15); color:var(--success)">Quiz Concluído</div>
            <div class="question-text" style="margin-bottom:10px;">Resultado da Avaliação</div>
            <p style="color:var(--text-muted); margin-bottom:30px;">Regulamento Interno - Agrupamento Álvaro Velho</p>
            
            <div class="score-circle">${finalPercent}%</div>
            <p style="font-weight:600; margin-bottom:8px;">Acertou ${score} de ${questions.length} questões</p>
            <div class="feedback-msg">${performanceMsg}</div>
            
            <button class="action-btn" onclick="restartQuiz()">Reiniciar Aplicação</button>
        </div>
    `;
}

function restartQuiz() {
    currentQuestionIndex = 0;
    score = 0;
    renderQuestion();
}

// Inicia a aplicação carregando os dados externos
loadQuizData();
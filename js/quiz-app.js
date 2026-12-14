(function () {
  "use strict";

  // Set the countdown duration and the circumference of the SVG progress ring.
  const QUESTION_SECONDS = 30;
  const TIMER_CIRCUMFERENCE = 100.531;

  // Cache the screens and controls used by the quiz.
  const startScreen = document.querySelector("#start-screen");
  const quizScreen = document.querySelector("#quiz-screen");
  const scoreScreen = document.querySelector("#score-screen");
  const reviewScreen = document.querySelector("#review-screen");
  const progressLabel = document.querySelector("#progress-label");
  const progressFill = document.querySelector("#progress-fill");
  const questionTimer = document.querySelector("#question-timer");
  const timerRingProgress = document.querySelector("#timer-ring-progress");
  const timerValue = document.querySelector("#timer-value");
  const choiceA = document.querySelector("#choice-a");
  const choiceB = document.querySelector("#choice-b");
  const submitButton = document.querySelector("#submit-answer");
  const retakeButton = document.querySelector("#retake-quiz");
  const viewResultsButton = document.querySelector("#view-results");
  const backToScoreButton = document.querySelector("#back-to-score");
  const retakeFromResultsButton = document.querySelector("#retake-from-results");
  const scoreDisplay = document.querySelector("#score-display");
  const scoreMessage = document.querySelector("#score-message");
  const resultsList = document.querySelector("#results-list");
  const startButton = document.querySelector("#start-quiz");
  const startError = document.querySelector("#start-error");

  const screens = [startScreen, quizScreen, scoreScreen, reviewScreen];

  // Track the current quiz attempt and its active timer.
  const state = {
    currentQuestion: 0,
    selectedChoice: null,
    score: 0,
    answers: [],
    questions: [],
    timerId: null,
    timerEndsAt: 0
  };

  // Create a chart option with its label, visible title, and render function.
  function option(name, title, render) {
    return { name, title, render };
  }

  // Randomize whether the deceptive chart is shown as A or B.
  function shufflePair(pair) {
    return Math.random() < 0.5 ? pair : [pair[1], pair[0]];
  }

  // Build the six question pairs from the shared data and chart renderers.
  function buildQuestions(data, charts) {
    const questionDefinitions = [
      {
        category: "Cherry-picked time window",
        deceptive: option("A cropped 2021–2025 military-spending line", "Germany's military spending", (target) =>
          charts.renderTimeWindow(target, data.germanyMilitarySpending, true)
        ),
        ethical: option("A full 2000–2025 military-spending line", "Germany's military spending", (target) =>
          charts.renderTimeWindow(target, data.germanyMilitarySpending, false)
        )
      },
      {
        category: "Truncated axis",
        deceptive: option("A bar chart whose axis begins at 80 billion dollars", "Germany's military spending", (target) =>
          charts.renderTruncatedBars(target, data.spendingComparison, true)
        ),
        ethical: option("A bar chart whose axis begins at zero", "Germany's military spending", (target) =>
          charts.renderTruncatedBars(target, data.spendingComparison, false)
        )
      },
      {
        category: "Base-rate neglect",
        deceptive: option("A percentage-only military-spending comparison", "Military spending change by country", (target) =>
          charts.renderBaseRateBars(target, data.baseRateComparison)
        ),
        ethical: option("A chart that includes 2021 bases and 2025 levels", "Military spending change by country", (target) =>
          charts.renderDumbbell(target, data.baseRateComparison)
        )
      },
      {
        category: "Raw counts where rates are needed",
        deceptive: option("A chart of estimated net population change", "Population change by country", (target) =>
          charts.renderPopulationRawCounts(target, data.populationComparison)
        ),
        ethical: option("A chart of cumulative population-growth rates", "Population change by country", (target) =>
          charts.renderPopulationRates(target, data.populationComparison)
        )
      },
      {
        category: "Inverted axis",
        deceptive: option("A GDP-growth line whose vertical scale runs backward", "Germany GDP growth", (target) =>
          charts.renderGdpGrowth(target, data.germanyGdpGrowth, true)
        ),
        ethical: option("A GDP-growth line with a conventional vertical scale", "Germany GDP growth", (target) =>
          charts.renderGdpGrowth(target, data.germanyGdpGrowth, false)
        )
      },
      {
        category: "Unsupported causal claim",
        deceptive: option("A scatterplot that claims military spending causes GDP growth to fall", "Germany: military spending and GDP growth", (target) =>
          charts.renderAssociation(target, data.germanAssociation, true)
        ),
        ethical: option("A scatterplot that describes an association without claiming cause", "Germany: military spending and GDP growth", (target) =>
          charts.renderAssociation(target, data.germanAssociation, false)
        )
      }
    ];

    return questionDefinitions.map((question) => {
      const randomizedOptions = shufflePair([
        { ...question.deceptive, isDeceptive: true },
        { ...question.ethical, isDeceptive: false }
      ]);
      return {
        category: question.category,
        options: randomizedOptions,
        correctChoice: randomizedOptions[0].isDeceptive ? "A" : "B"
      };
    });
  }

  // Display one screen while hiding the other quiz screens.
  function showScreen(activeScreen) {
    screens.forEach((screen) => {
      screen.hidden = screen !== activeScreen;
    });
  }

  // Reset all values that belong to a single quiz attempt.
  function resetAttempt() {
    state.currentQuestion = 0;
    state.selectedChoice = null;
    state.score = 0;
    state.answers = [];
    state.questions = [];
  }

  // Replace a failed chart render with a readable error message.
  function showChartError(target, message) {
    const container = document.querySelector(target);
    container.replaceChildren();
    const error = document.createElement("div");
    error.className = "chart-error";
    error.textContent = message;
    container.append(error);
  }

  // Populate one A/B option and render its chart.
  function renderOption(button, target, optionData, letter) {
    button.classList.remove("selected");
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", `Visualization ${letter}: ${optionData.title}. ${optionData.name}`);
    button.querySelector(".quiz-chart-title").textContent = optionData.title;
    button.querySelector(".sr-only").textContent = `Choose visualization ${letter}: ${optionData.name}`;

    const container = document.querySelector(target);
    container.replaceChildren();
    try {
      optionData.render(target);
    } catch (error) {
      console.error(`Unable to render visualization ${letter}`, error);
      showChartError(target, "This visualization could not be rendered.");
    }
  }

  // Reflect the current A/B selection in both buttons and the submit control.
  function updateSelection() {
    [choiceA, choiceB].forEach((button) => {
      const isSelected = button.dataset.choice === state.selectedChoice;
      button.classList.toggle("selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });

    const canSubmit = Boolean(state.selectedChoice);
    submitButton.disabled = !canSubmit;
    submitButton.setAttribute("aria-disabled", String(!canSubmit));
  }

  // Update the timer number, ring progress, and threshold color.
  function updateTimer(secondsRemaining) {
    const seconds = Math.max(0, Math.min(QUESTION_SECONDS, secondsRemaining));
    const progress = seconds / QUESTION_SECONDS;
    const status = seconds <= 5 ? "is-critical" : seconds <= 10 ? "is-warning" : "is-safe";

    timerValue.textContent = String(seconds);
    timerRingProgress.style.strokeDashoffset = String(TIMER_CIRCUMFERENCE * (1 - progress));
    questionTimer.classList.remove("is-safe", "is-warning", "is-critical");
    questionTimer.classList.add(status);
    questionTimer.setAttribute("aria-label", `${seconds} ${seconds === 1 ? "second" : "seconds"} remaining`);
  }

  // Stop the active interval before changing screens or questions.
  function stopTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
    state.timerEndsAt = 0;
  }

  // Begin a fresh 30-second countdown for the current question.
  function startTimer() {
    stopTimer();
    state.timerEndsAt = Date.now() + QUESTION_SECONDS * 1000;
    updateTimer(QUESTION_SECONDS);
    state.timerId = window.setInterval(() => {
      const secondsRemaining = Math.max(0, Math.ceil((state.timerEndsAt - Date.now()) / 1000));
      updateTimer(secondsRemaining);
      if (secondsRemaining === 0) {
        expireQuestion();
      }
    }, 100);
  }

  // Render the current question pair and reset its selection state.
  function renderQuestion() {
    const question = state.questions[state.currentQuestion];
    const questionNumber = state.currentQuestion + 1;
    state.selectedChoice = null;

    progressLabel.textContent = `Question ${questionNumber} of ${state.questions.length}`;
    progressFill.style.width = `${(questionNumber / state.questions.length) * 100}%`;

    renderOption(choiceA, "#chart-a", question.options[0], "A");
    renderOption(choiceB, "#chart-b", question.options[1], "B");
    updateSelection();
    startTimer();
  }

  // Save the user's selected chart before enabling submission.
  function selectChoice(event) {
    state.selectedChoice = event.currentTarget.dataset.choice;
    updateSelection();
  }

  // Show the score for the completed attempt.
  function showScore() {
    stopTimer();
    showScreen(scoreScreen);
    scoreDisplay.textContent = `${state.score} / ${state.questions.length}`;

    if (state.score === state.questions.length) {
      scoreMessage.textContent = "Perfect score. You spotted every deceptive visualization.";
    } else if (state.score >= 4) {
      scoreMessage.textContent = "Strong result. You identified most of the deceptive visualizations.";
    } else {
      scoreMessage.textContent = "Try again and look closely at the scale, context, and claim each chart makes.";
    }
  }

  // Build the question-by-question result list.
  function renderResultsList() {
    resultsList.replaceChildren();

    state.answers.forEach((answer) => {
      const item = document.createElement("li");
      item.className = `result-item ${answer.isCorrect ? "is-correct" : "is-incorrect"}`;

      const question = document.createElement("p");
      question.className = "result-question";
      question.textContent = `Question ${answer.number}: Which of these is a deceptive visualization?`;

      const category = document.createElement("p");
      category.className = "result-category";
      category.textContent = `Category: ${answer.category}`;

      const status = document.createElement("p");
      status.className = "result-status";
      status.textContent = answer.timedOut ? "Time expired" : answer.isCorrect ? "Correct" : "Incorrect";

      item.append(question, category, status);
      resultsList.append(item);
    });
  }

  // Show the detailed answer review.
  function showReview() {
    stopTimer();
    renderResultsList();
    showScreen(reviewScreen);
  }

  // Record a submitted or expired question and advance the quiz.
  function finishQuestion(selectedChoice, timedOut = false) {
    const current = state.questions[state.currentQuestion];
    const isCorrect = !timedOut && selectedChoice === current.correctChoice;
    state.answers.push({
      number: state.currentQuestion + 1,
      category: current.category,
      isCorrect,
      timedOut
    });

    if (isCorrect) {
      state.score += 1;
    }

    if (state.currentQuestion === state.questions.length - 1) {
      showScore();
      return;
    }

    state.currentQuestion += 1;
    renderQuestion();
  }

  // Treat an expired countdown as an unanswered, incorrect question.
  function expireQuestion() {
    if (state.timerId === null || quizScreen.hidden || !state.questions.length) {
      return;
    }
    stopTimer();
    finishQuestion(null, true);
  }

  // Submit the selected option unless the countdown has already expired.
  function submitAnswer() {
    if (state.timerEndsAt && Date.now() >= state.timerEndsAt) {
      expireQuestion();
      return;
    }
    if (!state.selectedChoice) {
      return;
    }
    stopTimer();
    finishQuestion(state.selectedChoice);
  }

  // Return to the start screen without leaving an active timer running.
  function returnToStartScreen() {
    stopTimer();
    resetAttempt();
    startError.hidden = true;
    showScreen(startScreen);
    updateTimer(QUESTION_SECONDS);
  }

  // Create and display a new quiz attempt after the start button is pressed.
  function startQuiz() {
    if (!window.d3 || !window.DeceptionData || !window.DeceptionCharts) {
      startError.hidden = false;
      return;
    }

    stopTimer();
    resetAttempt();
    state.questions = buildQuestions(window.DeceptionData, window.DeceptionCharts);
    startError.hidden = true;
    showScreen(quizScreen);
    renderQuestion();
  }

  // Connect page controls to the quiz flow.
  startButton.addEventListener("click", startQuiz);
  choiceA.addEventListener("click", selectChoice);
  choiceB.addEventListener("click", selectChoice);
  submitButton.addEventListener("click", submitAnswer);
  retakeButton.addEventListener("click", returnToStartScreen);
  retakeFromResultsButton.addEventListener("click", returnToStartScreen);
  viewResultsButton.addEventListener("click", showReview);
  backToScoreButton.addEventListener("click", showScore);

  // Initialize the timer display before the first question begins.
  updateTimer(QUESTION_SECONDS);
})();

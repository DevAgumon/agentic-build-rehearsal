const ORIGINAL_PLAN = Object.freeze([
  { day: "Mon", title: "Frame the problem", detail: "Define outcome and non-goals", minutes: 40 },
  { day: "Tue", title: "Build the core flow", detail: "One complete happy path", minutes: 90 },
  { day: "Wed", title: "Write interface copy", detail: "States, labels and empty case", minutes: 45 },
  { day: "Thu", title: "Test and refine", detail: "Keyboard, mobile and errors", minutes: 60 },
  { day: "Fri", title: "Ship and reflect", detail: "Public check and decision notes", minutes: 45 }
]);

export const SCENARIOS = Object.freeze([
  {
    id: "missed",
    label: "Missed Tuesday",
    title: "Recover the core flow without skipping review",
    reason: "The build moves to Wednesday, copy is compressed, and the final test and ship checkpoints remain intact.",
    constraints: ["Ship date kept", "Review kept", "No overlap"],
    changes: {
      Tue: { title: "Recovery buffer", detail: "No catch-up work scheduled", minutes: 0 },
      Wed: { title: "Build the core flow", detail: "One complete happy path", minutes: 75 },
      Thu: { title: "Copy, test and refine", detail: "Prioritize visible states", minutes: 70 }
    }
  },
  {
    id: "short",
    label: "Only 30 minutes",
    title: "Protect the outcome by cutting polish first",
    reason: "Tuesday keeps a single working path. Optional copy polish moves later instead of expanding the deadline.",
    constraints: ["Core flow kept", "30 min limit", "Polish deferred"],
    changes: {
      Tue: { title: "Build the thinnest path", detail: "Static data and one interaction", minutes: 30 },
      Wed: { title: "Finish flow and write copy", detail: "Complete states before styling", minutes: 70 }
    }
  },
  {
    id: "travel",
    label: "Thursday travel",
    title: "Move verification earlier and keep ship day calm",
    reason: "Testing moves to Wednesday, Thursday becomes a no-work day, and Friday retains only deployment and reflection.",
    constraints: ["Travel respected", "Test before ship", "Friday unchanged"],
    changes: {
      Wed: { title: "Copy and test", detail: "Validate the complete flow early", minutes: 75 },
      Thu: { title: "Travel day", detail: "No scheduled work", minutes: 0 }
    }
  }
]);

export function getOriginalPlan() {
  return ORIGINAL_PLAN.map((item) => ({ ...item }));
}

export function buildProposal(scenarioId) {
  const scenario = SCENARIOS.find((item) => item.id === scenarioId);
  if (!scenario) {
    throw new Error(`Unknown scenario: ${scenarioId}`);
  }

  const plan = getOriginalPlan().map((item) => {
    const change = scenario.changes[item.day];
    return change ? { ...item, ...change, changed: true } : { ...item, changed: false };
  });

  return { scenario, plan };
}

function renderPlan(target, plan) {
  target.replaceChildren(
    ...plan.map((item) => {
      const row = document.createElement("div");
      row.className = `plan-row${item.changed ? " changed" : ""}`;
      row.innerHTML = `
        <span class="day">${item.day}</span>
        <span class="task"><strong>${item.title}</strong><small>${item.detail}</small></span>
        <span class="duration">${item.minutes === 0 ? "Open" : `${item.minutes} min`}</span>
      `;
      return row;
    })
  );
}

function initializeApp() {
  const beforePlan = document.querySelector("#before-plan");
  const afterPlan = document.querySelector("#after-plan");
  const scenarioList = document.querySelector("#scenario-list");
  const proposalTitle = document.querySelector("#proposal-title");
  const proposalReason = document.querySelector("#proposal-reason");
  const constraintList = document.querySelector("#constraint-list");
  const proposalStatus = document.querySelector("#proposal-status");
  const acceptButton = document.querySelector("#accept-button");
  const undoButton = document.querySelector("#undo-button");

  let activeProposal = null;
  let accepted = false;

  const original = getOriginalPlan();
  renderPlan(beforePlan, original);
  renderPlan(afterPlan, original);

  for (const scenario of SCENARIOS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "scenario-button";
    button.textContent = scenario.label;
    button.dataset.scenario = scenario.id;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      activeProposal = buildProposal(scenario.id);
      accepted = false;

      for (const item of scenarioList.querySelectorAll("button")) {
        item.setAttribute("aria-pressed", String(item === button));
      }

      renderPlan(beforePlan, original);
      renderPlan(afterPlan, activeProposal.plan);
      proposalTitle.textContent = activeProposal.scenario.title;
      proposalReason.textContent = activeProposal.scenario.reason;
      constraintList.replaceChildren(
        ...activeProposal.scenario.constraints.map((constraint) => {
          const chip = document.createElement("span");
          chip.className = "chip";
          chip.textContent = `✓ ${constraint}`;
          return chip;
        })
      );
      proposalStatus.textContent = "Preview";
      acceptButton.disabled = false;
      undoButton.disabled = true;
    });
    scenarioList.append(button);
  }

  acceptButton.addEventListener("click", () => {
    if (!activeProposal) return;
    accepted = true;
    renderPlan(beforePlan, activeProposal.plan);
    proposalStatus.textContent = "Accepted";
    acceptButton.disabled = true;
    undoButton.disabled = false;
  });

  undoButton.addEventListener("click", () => {
    if (!activeProposal || !accepted) return;
    accepted = false;
    renderPlan(beforePlan, original);
    renderPlan(afterPlan, activeProposal.plan);
    proposalStatus.textContent = "Preview";
    acceptButton.disabled = false;
    undoButton.disabled = true;
  });
}

if (typeof document !== "undefined") {
  initializeApp();
}

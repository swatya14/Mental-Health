(() => {
  "use strict";
  const form = document.getElementById("predict-form");
  const submitBtn = document.getElementById("submit-btn");
  const navLinks = document.getElementById("navLinks");
  const menuToggle = document.getElementById("menuToggle");
  const stressInput = document.getElementById("stress_level");
  const stressGroup = document.getElementById("stress_level_group");
  const states = ["idle", "loading", "result", "error"];

  menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.textContent = open ? "×" : "☰";
  });
  document.querySelectorAll(".nav-links a").forEach((a) =>
    a.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.textContent = "☰";
    }),
  );

  stressGroup.querySelectorAll("button").forEach((button) =>
    button.addEventListener("click", () => {
      stressGroup
        .querySelectorAll("button")
        .forEach((b) => b.classList.remove("selected"));
      button.classList.add("selected");
      stressInput.value = button.dataset.value;
      clearError(stressInput);
    }),
  );

  function showState(name) {
    states.forEach(
      (s) => (document.getElementById(`state-${s}`).hidden = s !== name),
    );
  }
  function clearError(input) {
    const field = input.closest(".field");
    if (!field) return;
    field.classList.remove("invalid");
    const msg = field.querySelector(".error-msg");
    if (msg) msg.textContent = "";
  }
  function setError(input, message) {
    const field = input.closest(".field");
    if (!field) return;
    field.classList.add("invalid");
    const msg = field.querySelector(".error-msg");
    if (msg) msg.textContent = message;
  }
  form.querySelectorAll("input,select").forEach((el) => {
    el.addEventListener("input", () => clearError(el));
    el.addEventListener("change", () => clearError(el));
  });
  function getPayload() {
    const fd = new FormData(form);
    return {
      age: fd.get("age") === "" ? NaN : Number.parseInt(fd.get("age"), 10),
      gender: fd.get("gender"),
      country: String(fd.get("country") || "").trim(),
      academic_level: fd.get("academic_level"),
      most_used_platform: fd.get("most_used_platform"),
      purpose_of_use: fd.get("purpose_of_use"),
      avg_daily_usage_hours:
        fd.get("avg_daily_usage_hours") === ""
          ? NaN
          : Number.parseFloat(fd.get("avg_daily_usage_hours")),
      daily_unlocks:
        fd.get("daily_unlocks") === ""
          ? NaN
          : Number.parseInt(fd.get("daily_unlocks"), 10),
      study_hours:
        fd.get("study_hours") === ""
          ? NaN
          : Number.parseFloat(fd.get("study_hours")),
      physical_activity_hours:
        fd.get("physical_activity_hours") === ""
          ? NaN
          : Number.parseFloat(fd.get("physical_activity_hours")),
      sleep_hours_per_night:
        fd.get("sleep_hours_per_night") === ""
          ? NaN
          : Number.parseFloat(fd.get("sleep_hours_per_night")),
      stress_level: fd.get("stress_level"),
    };
  }
  function validate(p) {
    let valid = true;
    const numeric = [
      ["age", 10, 100, "Age must be between 10 and 100."],
      ["avg_daily_usage_hours", 0, 24, "Enter a value from 0 to 24."],
      [
        "daily_unlocks",
        0,
        Number.MAX_SAFE_INTEGER,
        "Enter zero or a positive whole number.",
      ],
      ["study_hours", 0, 24, "Enter a value from 0 to 24."],
      ["physical_activity_hours", 0, 24, "Enter a value from 0 to 24."],
      ["sleep_hours_per_night", 0, 24, "Enter a value from 0 to 24."],
    ];
    numeric.forEach(([key, min, max, msg]) => {
      const el = document.getElementById(key),
        value = p[key];
      if (
        !Number.isFinite(value) ||
        value < min ||
        value > max ||
        (key === "daily_unlocks" && !Number.isInteger(value))
      ) {
        setError(el, msg);
        valid = false;
      }
    });
    [
      "gender",
      "country",
      "academic_level",
      "most_used_platform",
      "purpose_of_use",
    ].forEach((key) => {
      const el = document.getElementById(key);
      if (!p[key] || !String(p[key]).trim()) {
        setError(el, "This field is required.");
        valid = false;
      }
    });
    if (!p.stress_level) {
      setError(stressInput, "Please choose a stress level.");
      valid = false;
    }
    return valid;
  }
  function renderError(title, message) {
    document.getElementById("error-label").textContent = title;
    document.getElementById("error-copy").textContent = message;
    showState("error");
  }
  function renderResult(score) {
    const safe = Math.max(0, Math.min(10, score));
    document.getElementById("score-number").textContent =
      Number(score).toFixed(2);
    let band, context;
    if (safe < 4) {
      band = "Signal: strained";
      context =
        "Your responses suggest elevated strain in the patterns represented by this model. Consider reflecting on rest, screen time, and support.";
    } else if (safe < 7) {
      band = "Signal: balanced";
      context =
        "Your reported rhythm falls in the model's middle range. There may be opportunities to support rest, movement, and recovery.";
    } else {
      band = "Signal: strong";
      context =
        "Your reported habits fall in the model's higher range. Keep noticing which routines help you feel well.";
    }
    document.getElementById("score-band").textContent = band;
    document.getElementById("score-context").textContent = context;
    const ring = document.querySelector(".score-ring");
    ring.style.background = `conic-gradient(#55ad84 ${safe * 10}%, #e2efe6 ${safe * 10}% 100%)`;
    showState("result");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    form.querySelectorAll(".field").forEach((f) => {
      f.classList.remove("invalid");
      const m = f.querySelector(".error-msg");
      if (m) m.textContent = "";
    });
    const payload = getPayload();
    if (!validate(payload)) {
      form
        .querySelector(".field.invalid input, .field.invalid select")
        ?.focus();
      return;
    }
    submitBtn.disabled = true;
    submitBtn.textContent = "Generating your signal…";
    showState("loading");
    try {
      // The FastAPI app serves this frontend and the API from the same origin.
      const response = await fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 422 && Array.isArray(body.detail)) {
          body.detail.forEach((err) => {
            const key = err.loc?.[err.loc.length - 1];
            const el = document.getElementById(key);
            if (el) setError(el, err.msg || "Invalid value.");
          });
          renderError(
            "Please check your answers",
            "Some fields were rejected by the API. Review the highlighted fields and try again.",
          );
        } else
          renderError(
            "Prediction failed",
            body.detail || `Server returned ${response.status}.`,
          );
        return;
      }
      if (typeof body.predicted_mental_health_score !== "number") {
        renderError(
          "Unexpected response",
          "The server did not return a valid prediction score.",
        );
        return;
      }
      renderResult(body.predicted_mental_health_score);
    } catch (error) {
      renderError(
        "Can't reach the server",
        "The MindNest API could not be reached. Start the backend using the instructions in README.md.",
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = "Generate my wellness signal <span>→</span>";
    }
  });
  document.getElementById("reset-btn").addEventListener("click", () => {
    setTimeout(() => {
      stressGroup
        .querySelectorAll("button")
        .forEach((b) => b.classList.remove("selected"));
      stressInput.value = "";
      showState("idle");
      form
        .querySelectorAll(".field")
        .forEach((f) => f.classList.remove("invalid"));
    }, 0);
  });
  document
    .getElementById("again-btn")
    .addEventListener("click", () =>
      document.getElementById("check").scrollIntoView({ behavior: "smooth" }),
    );
  document
    .getElementById("retry-btn")
    .addEventListener("click", () => showState("idle"));
})();

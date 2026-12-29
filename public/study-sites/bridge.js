/**
 * Rotorcraft Academy — Interactive Study Site Bridge
 *
 * Provides the window.notebookAppApi contract expected by Gemini Notebook
 * Interactive Sites, persists per-student state in localStorage, syncs
 * progress/height with the parent React shell via postMessage, and routes
 * in-page anchor links smoothly when embedded in an auto-sized iframe.
 */
(function () {
  var params = new URLSearchParams(window.location.search);
  var subjectCode = (params.get("subject") || "UNKNOWN").toUpperCase();
  var userId = params.get("uid") || "guest";
  var storageKey = "rotorcraft_study_site_state::" + userId + "::" + subjectCode;

  function postToParent(payload) {
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(
          Object.assign({ source: "rotorcraft-study-site", subject: subjectCode }, payload),
          window.location.origin
        );
      } catch (_err) {
        // Ignore cross-origin postMessage errors if opened standalone
      }
    }
  }

  function readState() {
    try {
      var raw = window.localStorage.getItem(storageKey);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_err) {
      return {};
    }
  }

  function writeState(state) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state || {}));
    } catch (_err) {
      // Ignore quota/storage errors
    }
  }

  function extractProgressMetrics(state) {
    var checkedCount = 0;
    var totalTopics = 0;
    var quizAnsweredCount = 0;

    if (state && typeof state === "object") {
      if (Array.isArray(state.checkedTopics)) {
        checkedCount = state.checkedTopics.length;
      }
      if (state.quizAnswers && typeof state.quizAnswers === "object") {
        quizAnsweredCount = Object.keys(state.quizAnswers).length;
      }
    }

    // Count rendered checkboxes in checklist if present
    var checklistInputs = document.querySelectorAll('#syllabus-checklist input[type="checkbox"]');
    if (checklistInputs && checklistInputs.length > 0) {
      totalTopics = checklistInputs.length;
    }

    return {
      checkedCount: checkedCount,
      totalTopics: totalTopics,
      quizAnsweredCount: quizAnsweredCount,
    };
  }

  var lastSentHeight = 0;
  function reportHeight() {
    var body = document.body;
    var html = document.documentElement;
    if (!body || !html) return;
    var height = Math.max(
      body.scrollHeight,
      body.offsetHeight,
      html.scrollHeight,
      html.offsetHeight
    );
    if (height > 0 && Math.abs(height - lastSentHeight) >= 4) {
      lastSentHeight = height;
      postToParent({ type: "ROTORCRAFT_STUDY_SITE_HEIGHT", height: height });
    }
  }

  // Expose the Gemini Notebook Site persistence & lifecycle API
  window.notebookAppApi = {
    getAppState: async function () {
      return readState();
    },
    setAppState: async function (nextState) {
      writeState(nextState);
      var metrics = extractProgressMetrics(nextState);
      postToParent({
        type: "ROTORCRAFT_STUDY_SITE_STATE",
        state: nextState,
        checkedCount: metrics.checkedCount,
        totalTopics: metrics.totalTopics,
        quizAnsweredCount: metrics.quizAnsweredCount,
      });
      setTimeout(reportHeight, 50);
    },
    notifyAppReady: function () {
      var currentState = readState();
      var metrics = extractProgressMetrics(currentState);
      postToParent({
        type: "ROTORCRAFT_STUDY_SITE_READY",
        checkedCount: metrics.checkedCount,
        totalTopics: metrics.totalTopics,
        quizAnsweredCount: metrics.quizAnsweredCount,
      });
      reportHeight();
      setTimeout(reportHeight, 250);
      setTimeout(reportHeight, 800);
    },
  };

  function setupObservers() {
    if (typeof ResizeObserver !== "undefined" && document.body) {
      var ro = new ResizeObserver(function () {
        reportHeight();
      });
      ro.observe(document.body);
      ro.observe(document.documentElement);
    }

    window.addEventListener("resize", reportHeight);
    window.addEventListener("load", function () {
      reportHeight();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(reportHeight);
      }
    });

    // Smoothly delegate in-page hash anchor clicks (#sec-01 etc.) to parent scroll when embedded
    document.addEventListener("click", function (e) {
      var anchor = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!anchor) return;
      var href = anchor.getAttribute("href");
      if (!href || href.length < 2) return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;

      if (window.parent && window.parent !== window) {
        e.preventDefault();
        var rect = target.getBoundingClientRect();
        postToParent({
          type: "ROTORCRAFT_STUDY_SITE_SCROLL_TO",
          offsetTop: rect.top + window.scrollY,
        });
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupObservers);
  } else {
    setupObservers();
  }
})();

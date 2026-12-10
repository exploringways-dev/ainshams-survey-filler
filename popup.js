// Runs in the page's MAIN world so it can read Kendo UI DropDownList data. Must be self-contained.
async function fillRatings(mode) {
  const pick = () =>
    mode === "random" ? [4, 5][Math.floor(Math.random() * 2)] : Number(mode);

  const numFrom = (s) => {
    const m = String(s || "").trim().match(/^(\d{1,2})\b/);
    return m ? Number(m[1]) : null;
  };

  function numberOf(el) {
    const candidates = [
      el.value,
      el.getAttribute("data-value"),
      el.getAttribute("aria-label"),
      el.labels && el.labels[0] && el.labels[0].textContent,
      el.closest("label") && el.closest("label").textContent,
      el.textContent,
    ];
    for (const c of candidates) {
      const n = numFrom(c);
      if (n !== null) return n;
    }
    return null;
  }

  function choose(options, rating) {
    const nums = options.map(numberOf);
    const labelled =
      nums.every((n) => n !== null) && new Set(nums).size === options.length;
    if (labelled) {
      const i = nums.indexOf(rating);
      return i >= 0 ? options[i] : null;
    }
    return options.length === 5 ? options[rating - 1] : null;
  }

  function select(el) {
    el.click();
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    const mark = el.closest("label") || el;
    mark.style.outline = "2px solid #4caf50";
  }

  function getVisualDropdown(inputEl) {
    return (
      inputEl.closest(".k-dropdown") ||
      (inputEl.offsetParent === null ? inputEl.parentElement : inputEl)
    );
  }

  // Attempts to auto-select if a Kendo DropDownList has only 1 real item (excluding optionLabel "Select")
  async function tryAutoPickKendo(dropdown) {
    if (dropdown.value) return true;
    const $ = window.jQuery || window.$;
    if (!$) return false;

    const ddl = $(dropdown).data("kendoDropDownList");
    if (!ddl) return false;

    // If the Kendo dataSource hasn't fetched from /Questionnaires/GetInstructorCourseTAs yet, fetch it now
    if (ddl.dataSource && ddl.dataSource.data().length === 0) {
      try {
        await ddl.dataSource.read();
      } catch (_) {
        return false;
      }
    }

    const items = ddl.dataSource ? ddl.dataSource.data() : [];
    if (items.length === 1) {
      const valField = ddl.options.dataValueField || "Id";
      ddl.value(items[0][valField]);
      ddl.trigger("change");
      dropdown.dispatchEvent(new Event("change", { bubbles: true }));
      return !!dropdown.value;
    }
    return false;
  }

  // Finds any unselected dropdown referenced in a question's onchange, auto-picking if only 1 choice exists
  async function resolveDropdown(group, checkedCache) {
    for (const el of group) {
      const onchange = el.getAttribute("onchange") || "";
      const matches = [...onchange.matchAll(/\$\(['"](#[^'"]+)['"]\)/g)];
      for (const m of matches) {
        if (onchange.includes(`0>0?${m[0]}`)) continue;
        const selector = m[1];
        const container = el.closest(".row.card-shadow, .col-md-12, form") || document;
        const dropdown = container.querySelector(selector) || document.querySelector(selector);
        if (!dropdown) continue;

        if (!dropdown.value) {
          if (!checkedCache.has(dropdown)) {
            const picked = await tryAutoPickKendo(dropdown);
            checkedCache.set(dropdown, picked);
          }
          if (!dropdown.value) return dropdown;
        }
      }
    }
    return null;
  }

  const groups = [];

  const byName = {};
  document.querySelectorAll('input[type="radio"]').forEach((r) => {
    if (r.name) (byName[r.name] = byName[r.name] || []).push(r);
  });
  Object.values(byName).forEach((g) => groups.push(g));

  document.querySelectorAll('[role="radiogroup"]').forEach((rg) => {
    const opts = [...rg.querySelectorAll('[role="radio"]')];
    if (opts.length) groups.push(opts);
  });

  // Clear previous orange outlines before re-evaluating
  document.querySelectorAll("[data-asu-missing-dd]").forEach((el) => {
    el.style.outline = "";
    el.removeAttribute("data-asu-missing-dd");
  });

  let filled = 0, skipped = 0, needTA = 0;
  const missingVisuals = [];
  const checkedCache = new Map();

  for (const g of groups) {
    if (g.length < 3 || g.length > 10) continue;

    const missingDd = await resolveDropdown(g, checkedCache);
    if (missingDd) {
      needTA++;
      const vis = getVisualDropdown(missingDd);
      if (vis && !missingVisuals.includes(vis)) missingVisuals.push(vis);
      continue;
    }

    const target = choose(g, pick());
    if (target) { select(target); filled++; } else { skipped++; }
  }

  const autoPicked = [...checkedCache.values()].filter(Boolean).length;

  // Highlight any dropdown that still has multiple choices; otherwise scroll to Send
  if (missingVisuals.length > 0) {
    missingVisuals.forEach((vis) => {
      vis.style.outline = "2px solid #ff9800";
      vis.style.borderRadius = "4px";
      vis.setAttribute("data-asu-missing-dd", "1");
    });
    missingVisuals[0].scrollIntoView({ behavior: "smooth", block: "center" });
    missingVisuals[0].focus({ preventScroll: true });
  } else if (filled > 0) {
    const submitBtn =
      document.querySelector('button[onclick*="ValidateQuestionnaire"], button[type="submit"], input[type="submit"]') ||
      [...document.querySelectorAll("button, input[type='button'], a.btn")].find((el) =>
        /send|submit|save|إرسال|حفظ/i.test(el.textContent || el.value || "")
      );
    if (submitBtn) {
      submitBtn.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  return { filled, skipped, needTA, autoPicked };
}

document.querySelectorAll("button[data-v]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const status = document.getElementById("status");
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        world: "MAIN",
        func: fillRatings,
        args: [btn.dataset.v],
      });
      const total = results.reduce(
        (a, r) => ({
          filled: a.filled + (r.result ? r.result.filled : 0),
          skipped: a.skipped + (r.result ? r.result.skipped : 0),
          needTA: a.needTA + (r.result ? r.result.needTA : 0),
          autoPicked: a.autoPicked + (r.result ? r.result.autoPicked : 0),
        }),
        { filled: 0, skipped: 0, needTA: 0, autoPicked: 0 }
      );
      status.textContent = `Filled ${total.filled}` +
        (total.autoPicked ? ` (auto-picked ${total.autoPicked} TA)` : "") +
        (total.skipped ? `, skipped ${total.skipped}` : "") +
        (total.needTA
          ? `. ${total.needTA} question(s) left blank: pick a TA from the highlighted dropdown, then click again.`
          : "");
    } catch (e) {
      status.textContent = "Can't run on this page.";
    }
  });
});
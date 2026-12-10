// Runs inside the page (every frame). Must be self-contained.
function fillRatings(mode) {
  const pick = () =>
    mode === "random" ? [4, 5][Math.floor(Math.random() * 2)] : Number(mode);

  const numFrom = (s) => {
    const m = String(s || "").trim().match(/^(\d{1,2})\b/);
    return m ? Number(m[1]) : null;
  };

  // Try several places a number label might live.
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
    el.scrollIntoView({ block: "center" });
    el.click();
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    const mark = el.closest("label") || el;
    mark.style.outline = "2px solid #4caf50";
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

  
  const taEl = document.querySelector("#TA");
  const TAEmpty = !!taEl && !taEl.value;

  let filled = 0, skipped = 0, needTA = 0;
  groups.forEach((g) => {
    if (g.length < 3 || g.length > 10) return; 
    if (TAEmpty && g.some((el) => (el.getAttribute("onchange") || "").includes("#TA"))) {
      needTA++;
      return;
    }
    const target = choose(g, pick());
    if (target) { select(target); filled++; } else { skipped++; }
  });
  return { filled, skipped, needTA };
}

document.querySelectorAll("button[data-v]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const status = document.getElementById("status");
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: fillRatings,
        args: [btn.dataset.v],
      });
      const total = results.reduce(
        (a, r) => ({
          filled: a.filled + (r.result ? r.result.filled : 0),
          skipped: a.skipped + (r.result ? r.result.skipped : 0),
          needTA: a.needTA + (r.result ? r.result.needTA : 0),
        }),
        { filled: 0, skipped: 0, needTA: 0 }
      );
      status.textContent = `Filled ${total.filled}` +
        (total.skipped ? `, skipped ${total.skipped}` : "") +
        (total.needTA
          ? `. ${total.needTA} TA question(s) left blank: choose a TA first, then click again.`
          : "");
    } catch (e) {
      status.textContent = "Can't run on this page.";
    }
  });
});

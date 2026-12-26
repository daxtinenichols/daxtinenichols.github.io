/* "Send feedback" for every site. build_site.py writes this file to /feedback.js with the
   Supabase config filled in, and tools/add_feedback.py adds <script src="/feedback.js" defer>
   to the pages. It puts a "Send feedback" link next to each footer's Privacy link (and next to
   "About, privacy and credits" in the More-from-us cards), opening a small private form.
   Messages go to the same feedback table as the tree's "Still have a question?" box.
   Where it came from: question = "<site> · <page title>", page = address without query string. */
(() => {
  const CFG = {"supabaseUrl": "https://gnooccdpghgnveuhnjwv.supabase.co", "supabaseKey": "sb_publishable_W6J5oJkZsWHwUC_ANjXPyQ_yCNq7vl9"};
  if (!CFG.supabaseUrl || !CFG.supabaseKey || window.__tolFeedback) return;
  window.__tolFeedback = true;

  const SITES = [
    ["/first-mass/", "Your First Mass"],
    ["/parish-studio/", "Parish Website Studio"],
    ["/parish-scheduler/", "Parish Scheduler"],
    ["/church-finder/", "Church Finder"],
    ["/thorn-bush/", "The Thorn Bush"],
    ["/questions/", "Tree of Life question page"],
    ["/about/", "About page"],
    ["/", "Tree of Life"]
  ];
  const site = () => (SITES.find(([p]) => location.pathname.startsWith(p)) || [, "Tree of Life"])[1];
  // never send query strings (they can carry a town search); keep the hash only when it is a question id
  const where = () => location.origin + location.pathname + (/^#[a-z0-9-]{1,80}$/.test(location.hash) ? location.hash : "");
  const title = () => (document.querySelector(".entry h2, article h1, main h1")?.textContent || document.title || "").trim().replace(/\s+/g, " ");
  const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ""; localStorage.setItem(k, v); } catch (e) { return ""; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const css = `
.fb-link{cursor:pointer}
.fb-dlg{border:0;border-radius:14px;padding:0;max-width:min(30rem,calc(100vw - 32px));width:100%;background:#faf6ee;color:#2b2622;
  box-shadow:0 24px 60px -20px rgba(60,42,20,.45);font:16px/1.45 "Source Sans 3",system-ui,-apple-system,sans-serif}
.fb-dlg::backdrop{background:rgba(40,32,24,.38)}
.fb-dlg form{display:grid;gap:12px;padding:22px 22px 20px;position:relative}
.fb-dlg h2{margin:0;font:600 1.35rem/1.2 "Cormorant Garamond",Georgia,serif;color:#2b2622}
.fb-dlg p{margin:0;color:#6c6358;font-size:.94rem}
.fb-dlg label{display:grid;gap:6px;font-size:.92rem;color:#6c6358}
.fb-dlg textarea,.fb-dlg input[type=email]{width:100%;box-sizing:border-box;min-height:44px;border:1px solid #e5dccb;border-radius:8px;padding:10px;
  background:#fffdf8;color:#2b2622;font:inherit}
.fb-dlg textarea{min-height:110px;resize:vertical}
.fb-dlg textarea:focus-visible,.fb-dlg input:focus-visible,.fb-dlg button:focus-visible{outline:2px solid #4d6d51;outline-offset:1px}
.fb-dlg .fb-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.fb-dlg button{min-height:44px;padding:0 18px;border-radius:999px;font-family:inherit;font-size:.95rem;font-weight:600;line-height:1;cursor:pointer}
.fb-dlg .fb-send{background:#4d6d51;color:#fbf8f1;border:1px solid #4d6d51}
.fb-dlg .fb-cancel{background:none;color:#6c6358;border:1px solid #e5dccb}
.fb-dlg button[disabled]{opacity:.6;cursor:progress}
.fb-dlg output{font-size:.92rem;color:#4d6d51;flex-basis:100%}
.fb-dlg .fb-hint a{color:inherit;text-underline-offset:3px}
.fb-dlg .fb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none}`;

  let dlg;
  function build() {
    const st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);
    dlg = document.createElement("dialog");
    dlg.className = "fb-dlg";
    dlg.setAttribute("aria-labelledby", "fb-h");
    dlg.innerHTML = `
      <form method="dialog" novalidate>
        <h2 id="fb-h">Send us feedback</h2>
        <p id="fb-intro"></p>
        <label for="fb-msg">Your message
          <textarea id="fb-msg" maxlength="3000" required></textarea>
        </label>
        <label for="fb-email">Your email, if you'd like a reply (optional)
          <input type="email" id="fb-email" maxlength="120" autocomplete="email">
        </label>
        <p class="fb-hint">Your email is never shown or shared. <a href="/about/#privacy">Privacy</a></p>
        <input type="checkbox" class="fb-hp" id="fb-hp" tabindex="-1" aria-hidden="true">
        <div class="fb-row">
          <button type="submit" class="fb-send">Send</button>
          <button type="button" class="fb-cancel">Close</button>
          <output id="fb-out" aria-live="polite"></output>
        </div>
      </form>`;
    document.body.appendChild(dlg);
    dlg.querySelector(".fb-cancel").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
    dlg.querySelector("form").addEventListener("submit", send);
  }

  function open(e) {
    e.preventDefault();
    if (!dlg) build();
    dlg.querySelector("#fb-intro").textContent =
      `Something wrong, confusing or missing on ${site()}? An idea? Tell us. It comes to us privately, and we read every message.`;
    dlg.querySelector("#fb-email").value = remember("tol-email");
    dlg.querySelector("#fb-out").textContent = "";
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    dlg.querySelector("#fb-msg").focus();
  }

  async function send(e) {
    e.preventDefault();
    const out = dlg.querySelector("#fb-out"), btn = dlg.querySelector(".fb-send");
    const text = dlg.querySelector("#fb-msg").value.trim(), email = dlg.querySelector("#fb-email").value.trim();
    if (dlg.querySelector("#fb-hp").checked) return;
    if (!text) { out.textContent = "Write your message first."; return; }
    btn.disabled = true; out.textContent = "Sending…";
    try {
      const r = await fetch(`${CFG.supabaseUrl}/rest/v1/feedback`, {
        method: "POST",
        headers: { apikey: CFG.supabaseKey, ...(CFG.supabaseKey.startsWith("eyJ") ? { Authorization: `Bearer ${CFG.supabaseKey}` } : {}),
          "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ node: null, question: [site(), title()].filter((x, i, l) => x && (i === 0 || x !== l[0])).join(" · ").slice(0, 300), message: text.slice(0, 3000),
          email: email.slice(0, 120) || null, page: where().slice(0, 300) })
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        out.textContent = d.message === "busy" ? "Lots of messages right now. Please try again in a minute." : "That didn't send. Please try again in a moment.";
        return;
      }
      dlg.querySelector("#fb-msg").value = "";
      if (email) remember("tol-email", email);
      out.textContent = email ? "Thank you. It's on its way, and we'll reply by email." : "Thank you. It's on its way.";
    } catch (err) {
      out.textContent = "That didn't send. Please check your connection and try again.";
    } finally { btn.disabled = false; }
  }

  // add "· Send feedback" after each footer Privacy link and each "About, privacy and credits" card link
  function place() {
    // footer Privacy links where the page has them; otherwise (the tree's questions) the More-from-us About link
    let spots = [...document.querySelectorAll('a[href$="/about/#privacy"]')].filter(a => a.textContent.trim() === "Privacy" && !a.closest("#suggest, .tol-hint, .fb-dlg"));
    if (!spots.length) spots = [...document.querySelectorAll('.fam-about a[href$="/about/"]')];
    for (const a of spots) {
      if (a.dataset.fb || a.classList.contains("fb-link") || a.closest(".fb-dlg")) continue;
      a.dataset.fb = "1";
      const link = document.createElement("a");
      link.href = "#feedback";
      link.className = "fb-link";
      link.textContent = "Send feedback";
      link.addEventListener("click", open);
      a.after(document.createTextNode(" · "), link);
    }
  }
  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; place(); }); } };
  place();
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
})();

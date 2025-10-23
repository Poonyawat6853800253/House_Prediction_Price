// static/script.js (v4)
(function () {
  const $ = (id) => document.getElementById(id);
  const on = (el, ev, fn) => el && el.addEventListener(ev, fn);

  const setText = (id, value) => {
    const el = $(id);
    if (el) el.textContent = value ?? "-";
  };
  const toUSD = (num) =>
    Number.isFinite(num)
      ? num.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 })
      : "-";

  function updateAuthLinks() {
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    const loginLogoutLink = $("loginLogoutLink");
    const signupAccountLink = $("signupAccountLink");

    if (loginLogoutLink) {
      if (isLoggedIn) {
        loginLogoutLink.textContent = "ออกจากระบบ";
        loginLogoutLink.href = "#";
        loginLogoutLink.onclick = (e) => {
          e.preventDefault();
          localStorage.clear();
          alert("ออกจากระบบเรียบร้อย");
          window.location.href = "/login";
        };
      } else {
        loginLogoutLink.textContent = "เข้าสู่ระบบ";
        loginLogoutLink.href = "/login";
        loginLogoutLink.onclick = null;
      }
    }
    if (signupAccountLink) {
      if (isLoggedIn) {
        signupAccountLink.textContent = "บัญชีของฉัน";
        signupAccountLink.href = "/user-account";
      } else {
        signupAccountLink.textContent = "สมัครสมาชิก";
        signupAccountLink.href = "/signup";
      }
    }
  }

  // --- เปลี่ยนส่วนนี้ใน script.js ---
  function initLogin() {
    // เดิม: if (!window.location.pathname.includes("/login")) return;
    const p = window.location.pathname;
    if (!(p === "/" || p.startsWith("/login"))) return; // รองรับทั้ง "/" และ "/login"

    const form = document.getElementById("loginForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = document.getElementById("username")?.value?.trim() || "";
      const password = document.getElementById("password")?.value?.trim() || "";
      if (!username || !password) {
        alert("กรุณากรอกชื่อผู้ใช้และรหัสผ่าน");
        return;
      }
      try {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "เข้าสู่ระบบไม่สำเร็จ");
          return;
        }
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("user_id", data.user_id || "");
        localStorage.setItem("username", data.username || username);
        localStorage.setItem("email", data.email || "");
        window.location.href = "/home";
      } catch (err) {
        console.error("Login error", err);
        alert("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
      }
    });
  }

  // -------------------- SIGNUP PAGE --------------------
  function initSignup() {
    if (!window.location.pathname.includes("/signup")) return;
    const form = $("signupForm");
    if (!form) return;

    on(form, "submit", async (e) => {
      e.preventDefault();
      const username = $("username")?.value?.trim() || "";
      const email = $("email")?.value?.trim() || "";
      const password = $("password")?.value?.trim() || "";
      const accepted = $("termsCheckbox")?.checked;

      if (!username || username.length < 3) return alert("กรุณากรอกชื่อผู้ใช้ (อย่างน้อย 3 ตัวอักษร)");
      if (!email) return alert("กรุณากรอกอีเมล");
      if (!password || password.length < 6) return alert("กรุณากรอกรหัสผ่าน (อย่างน้อย 6 ตัวอักษร)");
      if (!accepted) return alert("กรุณายอมรับเงื่อนไขและนโยบายก่อนสมัคร");

      try {
        const res = await fetch("/api/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "สมัครสมาชิกไม่สำเร็จ");
          return;
        }
        alert("สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ");
        window.location.href = "/login";
      } catch (err) {
        console.error("Signup error", err);
        alert("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
      }
    });
  }

  // -------------------- HOME (/home) --------------------
  function initHome() {
    if (!window.location.pathname.includes("/home")) return;
    const form = $("searchForm") || $("predictionForm");
    if (!form) return;

    on(form, "submit", async (e) => {
      e.preventDefault();

      const inputs = {
        OverallQual: $("OverallQual")?.value ?? "",
        GrLivArea: $("GrLivArea")?.value ?? "",
        TotalBsmtSF: $("TotalBsmtSF")?.value ?? "",
        LotArea: $("LotArea")?.value ?? "",
        GarageCars: $("GarageCars")?.value ?? "",
        FullBath: $("FullBath")?.value ?? "",
        BedroomAbvGr: $("BedroomAbvGr")?.value ?? "",
        Neighborhood: $("Neighborhood")?.value ?? "",
        Fireplaces: $("Fireplaces")?.value ?? "",
      };
      const desiredRange = $("price_range")?.value ?? "";

      const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
      if (!isLoggedIn) {
        const go = confirm("กรุณาเข้าสู่ระบบก่อนใช้งานฟีเจอร์ทำนายราคา\nไปหน้าเข้าสู่ระบบตอนนี้หรือไม่?");
        if (go) window.location.href = "/login";
        return;
      }

      try {
        const res = await fetch("/api/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ features: inputs, price_range: desiredRange }),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          alert(data.error || "การทำนายราคาล้มเหลว");
          return;
        }

        const params = new URLSearchParams();
        for (const k in inputs) {
          if (inputs[k] !== "" && inputs[k] != null) params.append(k, String(inputs[k]));
        }
        params.append("predicted_price", String(data.predicted_price));
        params.append("price_range", data.desired_range || desiredRange || "");
        params.append("matches_budget", String(data.matches_budget));
        params.append("imputed_flags", encodeURIComponent(JSON.stringify(data.imputed_flags || {})));
        params.append("imputer_features", encodeURIComponent(JSON.stringify(data.imputer_features || {})));

        window.location.href = `/results?${params.toString()}`;
      } catch (err) {
        console.error("Predict error", err);
        alert("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
      }
    });
  }

  // -------------------- RESULTS --------------------
  function initResults() {
    if (!window.location.pathname.includes("results")) return;

    const p = new URLSearchParams(window.location.search);
    let flags = {};
    let imputed = {};
    try { flags = JSON.parse(decodeURIComponent(p.get("imputed_flags") || "{}")); } catch {}
    try { imputed = JSON.parse(decodeURIComponent(p.get("imputer_features") || "{}")); } catch {}

    const setTextWithFlag = (id, key, rawValue) => {
      const el = $(id);
      if (!el) return;
      const userVal = rawValue ?? "";
      const value = userVal !== "" && userVal != null ? userVal : (imputed?.[key] ?? "");
      const wasImputed = !!flags?.[key];
      el.textContent = (value !== "" ? value : "-") + (wasImputed ? " (imputed)" : "");
    };

    setTextWithFlag("OverallQualResult1", "OverallQual", p.get("OverallQual"));
    setTextWithFlag("GrLivAreaResult1", "GrLivArea", p.get("GrLivArea"));
    setTextWithFlag("TotalBsmtSFResult1", "TotalBsmtSF", p.get("TotalBsmtSF"));
    setTextWithFlag("LotAreaResult1", "LotArea", p.get("LotArea"));
    setTextWithFlag("GarageCarsResult1", "GarageCars", p.get("GarageCars"));
    setTextWithFlag("FullBathResult1", "FullBath", p.get("FullBath"));
    setTextWithFlag("BedroomAbvGrResult1", "BedroomAbvGr", p.get("BedroomAbvGr"));
    setTextWithFlag("NeighborhoodResult1", "Neighborhood", p.get("Neighborhood"));
    setTextWithFlag("FireplacesResult1", "Fireplaces", p.get("Fireplaces"));

    setText("budgetDisplay", p.get("price_range") || "N/A");

    const pp = parseFloat(p.get("predicted_price"));
    const ppEl = $("predictedPriceDisplay");
    if (ppEl && !Number.isNaN(pp)) ppEl.textContent = toUSD(pp);

    const matchEl = $("budgetMatchDisplay");
    const mb = p.get("matches_budget");
    if (matchEl) {
      if (mb === "true") { matchEl.textContent = "Yes 👍"; matchEl.style.color = "green"; }
      else if (mb === "false") { matchEl.textContent = "No 👎"; matchEl.style.color = "red"; }
      else { matchEl.textContent = "-"; matchEl.style.color = ""; }
    }

    // Feedback
    const sendBtn = $("send-comment-btn");
    const likeBtn = $("like-btn");
    const dislikeBtn = $("dislike-btn");
    const commentText = $("comment-textarea");

    function sendFeedback(feedbackData) {
      const payload = {
        predicted_price: p.get("predicted_price"),
        user_id: localStorage.getItem("user_id"),
        price_range: p.get("price_range"),
        OverallQual: p.get("OverallQual") ?? imputed?.OverallQual ?? null,
        GrLivArea: p.get("GrLivArea") ?? imputed?.GrLivArea ?? null,
        TotalBsmtSF: p.get("TotalBsmtSF") ?? imputed?.TotalBsmtSF ?? null,
        LotArea: p.get("LotArea") ?? imputed?.LotArea ?? null,
        GarageCars: p.get("GarageCars") ?? imputed?.GarageCars ?? null,
        Fireplaces: p.get("Fireplaces") ?? imputed?.Fireplaces ?? null,
        BedroomAbvGr: p.get("BedroomAbvGr") ?? imputed?.BedroomAbvGr ?? null,
        FullBath: p.get("FullBath") ?? imputed?.FullBath ?? null,
        Neighborhood: p.get("Neighborhood") ?? imputed?.Neighborhood ?? null,
        comment: feedbackData.comment || null,
        rating: feedbackData.rating || null,
      };

      fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.message) {
            alert("ขอบคุณสำหรับ Feedback!");
            if (feedbackData.comment && commentText) commentText.value = "";
            if (likeBtn) likeBtn.disabled = true;
            if (dislikeBtn) dislikeBtn.disabled = true;
          } else {
            alert("Error: " + (data.error || "ไม่สามารถส่ง Feedback ได้"));
          }
        })
        .catch((err) => {
          console.error("Feedback API Error:", err);
          alert("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
        });
    }

    on(sendBtn, "click", () => {
      const txt = commentText?.value?.trim() || "";
      if (!txt) return alert("กรุณาใส่ความคิดเห็นก่อนส่ง!");
      sendFeedback({ comment: txt });
    });
    on(likeBtn, "click", () => sendFeedback({ rating: "like" }));
    on(dislikeBtn, "click", () => sendFeedback({ rating: "dislike" }));
  }

  // -------------------- USER ACCOUNT --------------------
  function initUserAccount() {
    if (!window.location.pathname.includes("/user-account")) return;
    setText("usernameDisplay", localStorage.getItem("username") || "Not logged in");
    setText("emailDisplay", localStorage.getItem("email") || "N/A");
  }

  document.addEventListener("DOMContentLoaded", () => {
    updateAuthLinks();
    initLogin();
    initSignup();
    initHome();
    initResults();
    initUserAccount();
  });
})();

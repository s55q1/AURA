const themeToggle = document.querySelector("[data-theme-toggle]");
const langToggle = document.querySelector("[data-lang-toggle]");
const root = document.documentElement;
const body = document.body;

const setTheme = (mode) => {
  body.setAttribute("data-theme", mode);
  localStorage.setItem("aura-theme", mode);
};

const storedTheme = localStorage.getItem("aura-theme");
if (storedTheme) {
  setTheme(storedTheme);
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const current = body.getAttribute("data-theme") || "light";
    setTheme(current === "dark" ? "light" : "dark");
  });
}

// Language Toggle - translations loaded from translations.js

const setLanguage = (lang) => {
  body.setAttribute("data-lang", lang);
  body.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  body.setAttribute("lang", lang);
  document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  document.documentElement.setAttribute("lang", lang);
  localStorage.setItem("aura-lang", lang);
  
  // Update all translatable elements
  if (typeof translations !== 'undefined') {
    document.querySelectorAll("[data-translate]").forEach((el) => {
      const key = el.getAttribute("data-translate");
      if (translations[lang] && translations[lang][key]) {
        el.textContent = translations[lang][key];
      }
    });
    
    // Update placeholders
    document.querySelectorAll("[data-translate-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-translate-placeholder");
      if (translations[lang] && translations[lang][key]) {
        el.placeholder = translations[lang][key];
      }
    });
  }
  
  // Update language toggle button
  document.querySelectorAll("[data-lang]").forEach((el) => {
    if (el.getAttribute("data-lang") === lang) {
      el.style.display = "inline";
    } else {
      el.style.display = "none";
    }
  });
};

const storedLang = localStorage.getItem("aura-lang") || "ar";
setLanguage(storedLang);

if (langToggle) {
  langToggle.addEventListener("click", () => {
    const current = body.getAttribute("data-lang") || "ar";
    setLanguage(current === "ar" ? "en" : "ar");
  });
}

document.addEventListener("click", (event) => {
  const button = event.target.closest(".btn");
  if (!button) return;

  const ripple = document.createElement("span");
  const rect = button.getBoundingClientRect();
  ripple.className = "ripple";
  ripple.style.width = ripple.style.height = `${Math.max(rect.width, rect.height)}px`;
  ripple.style.left = `${event.clientX - rect.left - rect.width / 2}px`;
  ripple.style.top = `${event.clientY - rect.top - rect.height / 2}px`;
  button.appendChild(ripple);
  ripple.addEventListener("animationend", () => ripple.remove());
});

const animateNumbers = () => {
  document.querySelectorAll("[data-count]").forEach((node) => {
    const target = parseInt(node.dataset.count, 10);
    const suffix = node.dataset.suffix || "";
    // Display numbers immediately
    node.textContent = `${target}${suffix}`;
    // Optional: Add a quick animation effect
    node.style.opacity = "0";
    node.style.transform = "translateY(10px)";
    setTimeout(() => {
      node.style.transition = "opacity 0.3s, transform 0.3s";
      node.style.opacity = "1";
      node.style.transform = "translateY(0)";
    }, 50);
  });
};

animateNumbers();

const dispatchButtons = document.querySelectorAll("[data-dispatch]");
const toast = document.querySelector("[data-toast]");
dispatchButtons.forEach((dispatchButton) => {
  dispatchButton.addEventListener("click", () => {
    dispatchButton.textContent = "تم الإرسال";
    dispatchButton.setAttribute("disabled", "true");
    dispatchButton.classList.remove("alert");
    dispatchButton.classList.add("secondary");
    if (toast) {
      toast.classList.add("active");
      toast.textContent = "تم إرسال الفريق الطبي إلى الموقع المحدد.";
      setTimeout(() => toast.classList.remove("active"), 2800);
    }
  });
});

const dashboardFeed = document.querySelectorAll("[data-camera-card]");
if (dashboardFeed.length && body.dataset.page === "dashboard") {
  setInterval(() => {
    dashboardFeed.forEach((card) => {
      const badge = card.querySelector(".badge");
      const subtitle = card.querySelector(".section-subtitle");
      
      // لا تغير بطاقات "تنبيه" أو "اشتباه" أو "تنبيه أكيد"
      if (badge && subtitle) {
        const text = subtitle.textContent || subtitle.getAttribute("data-translate") || "";
        if (text.includes("تنبيه") || text.includes("اشتباه") || badge.textContent.includes("تنبيه") || badge.textContent.includes("اشتباه")) {
          return; // لا تغير هذه البطاقات
        }
      }
      
      // تغيير البطاقات الأخرى فقط
      if (badge && !badge.textContent.includes("تنبيه") && !badge.textContent.includes("اشتباه")) {
        const status = Math.random() > 0.92 ? "alert" : "normal";
        badge.className = `badge ${status}`;
        badge.textContent = status === "alert" ? "تنبيه" : "طبيعي";
      }
    });
  }, 5000);
}

const mapDots = document.querySelectorAll("[data-map-dot]");
const mapCard = document.querySelector("[data-map-card]");

mapDots.forEach((dot) => {
  dot.addEventListener("click", () => {
    if (!mapCard) return;
    const label = dot.dataset.label;
    const time = dot.dataset.time;
    const image = dot.dataset.image;
    mapCard.querySelector("img").src = image;
    mapCard.querySelector("[data-map-label]").textContent = label;
    mapCard.querySelector("[data-map-time]").textContent = time;
    mapCard.style.left = `${dot.offsetLeft + 20}px`;
    mapCard.style.top = `${dot.offsetTop - 20}px`;
    mapCard.classList.add("active");
  });
});

document.addEventListener("click", (event) => {
  if (!mapCard || event.target.closest("[data-map-dot]") || event.target.closest("[data-map-card]")) return;
  mapCard.classList.remove("active");
});


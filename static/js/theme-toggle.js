(function () {
    const themes = ["light", "dark", "red", "blue"];

    function normalizeTheme(theme) {
        return themes.includes(theme) ? theme : "light";
    }

    // [FOUC 방지] DOM 파싱 전 HTML 태그에 테마 즉시 적용
    const initialTheme = normalizeTheme(localStorage.getItem("theme") || "light");
    if (initialTheme === "light") {
        document.documentElement.removeAttribute("data-theme");
    } else {
        document.documentElement.setAttribute("data-theme", initialTheme);
    }

    function formatLabel(theme) {
        return theme.charAt(0).toUpperCase() + theme.slice(1);
    }

    function updateLabel(theme) {
        const el = document.getElementById("theme-label");
        if (el) {
            el.textContent = formatLabel(theme);
        }
    }

    function updateActive(theme) {
        document.querySelectorAll("#theme-menu li").forEach((item) => {
            item.classList.toggle("active", item.dataset.theme === theme);
        });
    }

    function applyTheme(theme) {
        const safeTheme = normalizeTheme(theme);

        if (safeTheme === "light") {
            document.documentElement.removeAttribute("data-theme");
        } else {
            document.documentElement.setAttribute("data-theme", safeTheme);
        }

        localStorage.setItem("theme", safeTheme);
        updateLabel(safeTheme);
        updateActive(safeTheme);
    }

    function getSavedTheme() {
        return normalizeTheme(localStorage.getItem("theme") || "light");
    }

    document.addEventListener("DOMContentLoaded", function () {
        const currentTheme = getSavedTheme();
        updateLabel(currentTheme);
        updateActive(currentTheme);

        const dropdown = document.querySelector(".theme-dropdown");
        const button = document.getElementById("theme-toggle");
        const menu = document.getElementById("theme-menu");

        if (!dropdown || !button || !menu) return;

        button.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopImmediatePropagation();
            dropdown.classList.toggle("open");
        });

        menu.querySelectorAll("li").forEach((item) => {
            item.addEventListener("click", function (e) {
                e.preventDefault();
                e.stopImmediatePropagation();
                applyTheme(item.dataset.theme);
                dropdown.classList.remove("open");
            });
        });

        document.addEventListener("click", function (e) {
            if (!dropdown.contains(e.target)) {
                dropdown.classList.remove("open");
            }
        });
    });
})();
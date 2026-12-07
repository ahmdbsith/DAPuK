(function () {
  try {
    var stored = localStorage.getItem("theme") || localStorage.getItem("dapuk-theme");
    if (stored === "dark") document.documentElement.classList.add("dark");
    else if (stored === "light") document.documentElement.classList.remove("dark");
  } catch (error) {
    /* localStorage tidak tersedia */
  }
})();

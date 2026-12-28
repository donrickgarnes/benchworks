document.querySelectorAll(".copy").forEach(function (btn) {
  btn.addEventListener("click", async function () {
    var el = btn.parentElement.querySelector("[data-addr]");
    var text = el ? el.textContent.trim() : "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      var old = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(function () { btn.textContent = old; }, 1500);
    } catch (e) {
      btn.textContent = "Select & copy manually";
    }
  });
});

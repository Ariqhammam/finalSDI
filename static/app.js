(() => {
  const body = document.body;
  const sidebarToggle = document.querySelector("[data-sidebar-toggle]");
  sidebarToggle?.addEventListener("click", () => body.classList.toggle("sidebar-open"));
  document.addEventListener("click", (event) => {
    if (body.classList.contains("sidebar-open") && !event.target.closest(".sidebar") && !event.target.closest("[data-sidebar-toggle]")) {
      body.classList.remove("sidebar-open");
    }
  });

  document.querySelectorAll("[data-dismiss-flash]").forEach((button) => {
    button.addEventListener("click", () => button.closest(".flash-message")?.remove());
  });

  const grid = document.getElementById("productGrid");
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!grid) return;
      document.querySelectorAll("[data-view]").forEach((item) => item.classList.toggle("active", item === button));
      grid.classList.toggle("list-view", button.dataset.view === "list");
    });
  });

  const toolSelect = document.getElementById("toolSelect");
  const selectedPreview = document.getElementById("selectedPreview");
  const previewEmpty = document.getElementById("previewEmpty");
  const qty = document.getElementById("quantityInput");
  const updateToolPreview = () => {
    if (!toolSelect || !selectedPreview) return;
    const option = toolSelect.selectedOptions[0];
    if (!option?.value) {
      selectedPreview.hidden = true;
      if (previewEmpty) previewEmpty.hidden = false;
      if (qty) { qty.removeAttribute("max"); qty.value = 1; }
      return;
    }
    selectedPreview.hidden = false;
    if (previewEmpty) previewEmpty.hidden = true;
    const values = { previewImage: option.dataset.image, previewName: option.dataset.name,
      previewCode: option.dataset.code, previewCategory: option.dataset.category };
    Object.entries(values).forEach(([id, value]) => {
      const node = document.getElementById(id);
      if (!node || !value) return;
      if (id === "previewImage") {
        node.src = value;
        node.alt = "Foto " + option.dataset.name;
      } else node.textContent = value;
    });
    const stock = Number(option.dataset.stock || 0);
    const stockLabel = document.getElementById("previewStock");
    if (stockLabel) stockLabel.textContent = stock + " unit";
    if (qty) {
      qty.max = stock;
      qty.value = Math.min(Math.max(Number(qty.value || 1), 1), stock);
      const help = document.getElementById("quantityHelp");
      if (help) help.textContent = "Maksimal " + stock + " unit tersedia.";
    }
  };
  toolSelect?.addEventListener("change", updateToolPreview);
  document.getElementById("borrowForm")?.addEventListener("reset", () => setTimeout(updateToolPreview, 0));
  updateToolPreview();

  const borrowDate = document.getElementById("borrowDate");
  const returnDate = document.getElementById("returnDate");
  borrowDate?.addEventListener("change", () => {
    if (!returnDate) return;
    returnDate.min = borrowDate.value;
    if (returnDate.value && returnDate.value < borrowDate.value) returnDate.value = borrowDate.value;
  });

  const csrfToken = document.querySelector("meta[name=csrf-token]")?.content || "";
  document.querySelectorAll('form[method="post"]').forEach((form) => { if (!form.querySelector("[name=csrf_token]")) { const input=document.createElement("input"); input.type="hidden"; input.name="csrf_token"; input.value=csrfToken; form.appendChild(input); } });
  let returnAction = "";
  const returnModalElement = document.getElementById("returnModal");
  const returnModal = returnModalElement && window.bootstrap ? bootstrap.Modal.getOrCreateInstance(returnModalElement) : null;
  document.querySelectorAll("[data-return-url]").forEach((button) => {
    button.addEventListener("click", () => {
      returnAction = button.dataset.returnUrl || "";
      const text = document.getElementById("returnModalText");
      if (text) text.textContent = "Konfirmasi bahwa " + button.dataset.tool + " telah diterima kembali dari " + button.dataset.borrower + ". Stok alat akan ditambahkan kembali.";
      returnModal?.show();
    });
  });
  document.querySelector("[data-confirm-return]")?.addEventListener("click", () => {
    if (!returnAction) return;
    const form = document.createElement("form");
    form.method = "post";
    form.action = returnAction;
    const csrf=document.createElement("input"); csrf.type="hidden"; csrf.name="csrf_token"; csrf.value=csrfToken; form.appendChild(csrf);
    document.body.appendChild(form);
    form.submit();
  });
})();

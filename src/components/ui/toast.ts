export const TOAST_MS = 4000;

/**
 * ponytail: a one-off imperative toast, not a primitive (R17). It lives on <body> because its
 * callers outlive it differently: ExpenseModal's hosts unmount the modal the moment `onSave`
 * resolves, and Add Budget keeps its modal open, so z-[90] sits above Modal's z-[80].
 * The live region goes in empty and is filled a tick later, so screen readers announce it.
 */
export function showToast(text: string) {
  document.querySelectorAll("[data-toast]").forEach((n) => n.remove());
  const el = document.createElement("div");
  el.setAttribute("role", "status");
  el.dataset.toast = "";
  el.className =
    "fixed inset-x-4 bottom-6 z-[90] mx-auto w-fit rounded-2xl bg-cta px-5 py-3 text-center text-sm font-medium text-cta-fg shadow-lg";
  document.body.appendChild(el);
  setTimeout(() => { el.textContent = text; }, 0);
  setTimeout(() => el.remove(), TOAST_MS);
}

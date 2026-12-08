export const TOAST_MS = 4000;

/**
 * The app's shared confirmation toast: an imperative live region, so it can outlive the caller.
 * ExpenseModal's hosts unmount the modal the moment `onSave` resolves, so it cannot be a child of
 * the caller's tree. It goes inside the topmost open aria-modal dialog when there is one, because
 * a screen reader confined to that dialog ignores anything outside it (Add Budget stays open after
 * creating a category); otherwise on <body>. `pointer-events-none` keeps it from swallowing taps on
 * the controls it overlaps. The live region goes in empty and is filled a tick later, so screen
 * readers announce it.
 */
export function showToast(text: string) {
  document.querySelectorAll("[data-toast]").forEach((n) => n.remove());
  const el = document.createElement("div");
  el.setAttribute("role", "status");
  el.dataset.toast = "";
  const dialogs = document.querySelectorAll('[aria-modal="true"]');
  const dialog = dialogs[dialogs.length - 1];
  // Over a dialog it goes to the top: at the bottom it covers the dialog's Save and Cancel row.
  el.className = `pointer-events-none fixed inset-x-4 ${dialog ? "top-6" : "bottom-6"} z-[90] mx-auto w-fit rounded-2xl bg-cta px-5 py-3 text-center text-sm font-medium text-cta-fg shadow-lg`;
  (dialog ?? document.body).appendChild(el);
  setTimeout(() => { el.textContent = text; }, 0);
  setTimeout(() => el.remove(), TOAST_MS);
}

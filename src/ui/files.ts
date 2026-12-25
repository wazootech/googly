/** OpenText receives the text and name of a file the person chose. */
export type OpenText = (text: string, name: string) => void;

/** acceptFiles opens SVGs that are picked, dropped or pasted on the page. */
export function acceptFiles(picker: HTMLInputElement, open: OpenText): void {
  const read = async (file: File | undefined) => {
    if (file) open(await file.text(), file.name.replace(/\.svg$/i, ""));
  };
  picker.addEventListener("change", () => {
    void read(picker.files?.[0]);
    // Lets the person choose the same file again after editing it.
    picker.value = "";
  });
  window.addEventListener("dragover", (event) => {
    event.preventDefault();
    document.body.dataset.dropping = "";
  });
  window.addEventListener("dragleave", (event) => {
    if (!event.relatedTarget) delete document.body.dataset.dropping;
  });
  window.addEventListener("drop", (event) => {
    event.preventDefault();
    delete document.body.dataset.dropping;
    void read(event.dataTransfer?.files[0]);
  });
  window.addEventListener("paste", (event) => {
    if (event.target instanceof HTMLInputElement) return;
    const file = event.clipboardData?.files[0];
    const text = event.clipboardData?.getData("text/plain") ?? "";
    if (file) void read(file);
    else if (text.includes("<svg")) open(text, "pasted");
  });
}

/** saveFile downloads text as a file. */
export function saveFile(name: string, type: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

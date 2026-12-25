// Phones show a system pop-up here. Browsers don't, so the demo draws its own.
type Answer = { text: string; style?: string; onPress?: () => void };
export function ask(title: string, text: string, answers: Answer[]) {
  const d = document.createElement("dialog");
  d.className = "ask";
  const h = document.createElement("h2"); h.textContent = title;
  const p = document.createElement("p"); p.textContent = text;
  d.append(h, p);
  for (const a of answers) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = a.text; b.className = a.style ?? "";
    b.onclick = () => { d.close(); a.onPress?.(); };
    d.append(b);
  }
  d.addEventListener("close", () => d.remove());
  document.body.append(d);
  d.showModal();
}

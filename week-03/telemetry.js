// Shared "actor state tracking table".
// Both renderers (melonJS and the plain canvas) write their actors here,
// and the HTML table on the page reads from it.
export const telemetry = {
  melon: [],  // [{ name, x, y, state }]
  canvas: [], // [{ name, x, y, state }]
};

export function startActorTable(tbodyId = "actorTable") {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  setInterval(() => {
    const rows = [
      ...telemetry.melon.map((a) => ["melonJS", a]),
      ...telemetry.canvas.map((a) => ["canvas", a]),
    ];
    tbody.innerHTML = rows
      .map(([r, a]) =>
        `<tr><td>${r}</td><td>${a.name}</td><td>${Math.round(a.x)}</td>` +
        `<td>${Math.round(a.y)}</td><td>${a.state}</td></tr>`)
      .join("");
  }, 100);
}

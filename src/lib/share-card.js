import { valueOf, statByKey } from "@/data/stats";

export async function makeShareCard(player, stat, line, games, caption) {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  const text = (content, x, y, size, color = "#f5f5f7", weight = 600) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui`;
    ctx.fillText(String(content), x, y, 880);
  };
  ctx.fillStyle = "#17191d";
  ctx.fillRect(0, 0, 1000, 800);
  text("kova", 60, 70, 28);
  text(player.name, 60, 145, 48);
  text(`${statByKey(stat).label} · Over ${line}`, 60, 194, 26);
  text(player.next, 60, 233, 21, "#b5bac4", 500);
  const shown = games.slice(0, 10).slice().reverse();
  const values = shown.map((game) => valueOf(game, stat));
  const hits = values.filter((value) => value > line).length;
  text(`${hits} of ${values.length} over ${line}`, 60, 302, 30);
  const top = Math.max(...values, line * 1.2, 1);
  const plot = { x: 60, y: 350, width: 880, height: 260 };
  const step = plot.width / Math.max(shown.length, 1);
  shown.forEach((game, index) => {
    const value = values[index];
    const height = value / top * plot.height;
    ctx.fillStyle = value > line ? "#34ce88" : "#ea6475";
    ctx.beginPath();
    ctx.roundRect(plot.x + index * step + 5, plot.y + plot.height - height, Math.max(4, step - 10), Math.max(1, height), 4);
    ctx.fill();
    text(value, plot.x + index * step + 8, plot.y + plot.height - height - 10, 19);
    text(game.opp, plot.x + index * step + 8, 641, Math.min(18, step / 3), "#b5bac4");
  });
  const lineY = plot.y + plot.height - line / top * plot.height;
  ctx.strokeStyle = "#d6d9df";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(60, lineY);
  ctx.lineTo(940, lineY);
  ctx.stroke();
  const average = values.length ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1) : "—";
  const minutes = shown.length ? (shown.reduce((sum, game) => sum + game.min, 0) / shown.length).toFixed(1) : "—";
  text(`Average ${average} ${statByKey(stat).short} · ${minutes} minutes`, 60, 700, 22);
  text(`${caption} · ${shown.length} most recent displayed games`, 60, 738, 17, "#b5bac4", 500);
  text(`Created ${new Date().toLocaleString()}`, 60, 773, 15, "#999faa", 500);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not create image")), "image/png"));
}

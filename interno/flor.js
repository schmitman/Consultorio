// Lupino en pixel art. nivel 1 a 6: cuánto avanzó la persona. Devuelve celdas [x, y, ancho, alto, color].
function celdas(nivel, tono, paso = 11) {
  const T = { rosa: ['#B8325F', '#DB5F86', '#F0A3B8'], violeta: ['#4F3A86', '#7A5FB4', '#B3A0DA'], coral: ['#C24A5A', '#E57F88', '#F6BDBE'], lila: ['#8A4C98', '#B57BC0', '#DDB9E2'] }[tono] || ['#B8325F', '#DB5F86', '#F0A3B8'];
  const V = ['#3F6B47', '#6E9A63', '#A9C58A'], c = 8, H = nivel * paso, out = [];
  const p = (x, y, w, h, k) => out.push([x, y, w, h, k]);
  const flores = nivel >= 3, desde = flores ? Math.round(H * .64) : H;
  p(c, 2, 1, H - 2, V[0]);
  if (flores) {
    p(c, 0, 1, 2, V[2]); p(c - 1, 2, 1, 2, V[2]); p(c + 1, 3, 1, 2, V[2]); p(c, 3, 1, 1, V[1]);
    // pétalo de 2 x 2 con una luz arriba; cada piso lleva dos o cuatro
    const pet = (x, y, luz, k) => { p(x, y, 2, 2, k[0]); p(luz ? x : x + 1, y, 1, 1, k[1]); };
    for (let y = 6, i = 0; y < desde; y += 3, i++) {
      const k = i < 1 ? [T[2], '#FBE6EC'] : i < 3 ? [T[1], T[2]] : i % 2 ? [T[0], T[1]] : [T[1], T[2]];
      pet(c - 2, y, true, k); pet(c + 1, y, false, k);
      if (i > 1) { const o = i % 2 ? [T[1], T[2]] : [T[0], T[1]]; pet(c - 5, y - 1, true, o); pet(c + 4, y - 1, false, o); p(c - 3, y, 1, 1, o[0]); p(c + 3, y, 1, 1, o[0]); }
    }
  } else { p(c - 1, 2, 1, 3, V[2]); p(c + 1, 3, 1, 3, V[2]); p(c, 0, 1, 2, V[2]); if (nivel > 1) { p(c - 2, 7, 2, 1, V[1]); p(c + 1, 9, 2, 1, V[1]); } }
  const hoja = (y, a) => { for (const d of [-1, 1]) { const x = (n, w = 1) => d < 0 ? c - n - w + 1 : c + n;
    p(x(1, 2), y, 2, 1, V[0]); p(x(3, a - 2), y - 1, a - 2, 1, V[1]); p(x(2), y - 2, 1, 1, V[1]); p(x(3), y - 3, 1, 1, V[1]); p(x(4), y - 4, 1, 1, V[2]); p(x(3, a - 3), y + 1, a - 3, 1, V[0]); p(x(a), y - 2, 1, 1, V[2]); } };
  hoja(H - 3, 7); if (nivel > 3) hoja(H - 10, 6); if (nivel > 5) hoja(H - 17, 5);
  return out;
}

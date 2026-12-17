import e from "./mark1-DXF_fFfh.js";
// packs/visage-styles/index.ts
var t = Math.PI * 2, n = {
	unlit: "#12171C",
	housing: "#1B1E24",
	blade: "#262A31",
	panel: "#0A0C10"
}, r = (e, t) => {
	let n = parseInt(e.slice(1, 7), 16);
	return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${Math.max(0, Math.min(1, t))})`;
}, i = (e, t, n) => {
	let r = parseInt(e.slice(1, 7), 16), i = parseInt(t.slice(1, 7), 16), a = (e) => Math.round((r >> e & 255) * (1 - n) + (i >> e & 255) * n);
	return `rgb(${a(16)}, ${a(8)}, ${a(0)})`;
}, a = (e, t, n) => Math.max(t, Math.min(n, e)), o = {
	0: {
		w: 46,
		up: 5,
		down: 30,
		smile: 4
	},
	1: {
		w: 18,
		up: 20,
		down: 20,
		smile: 0
	},
	2: {
		w: 22,
		up: 17,
		down: 17,
		smile: 0
	},
	3: {
		w: 34,
		up: 4,
		down: 20,
		smile: 3
	},
	4: {
		w: 56,
		up: 0,
		down: 0,
		smile: 7
	},
	5: {
		w: 34,
		up: 11,
		down: 11,
		smile: 2
	},
	6: {
		w: 16,
		up: 14,
		down: 14,
		smile: 0
	}
}, s = (e) => o[e.mode === "speaking" ? e.viseme : 4] ?? o[4], c = (e) => e.mode === "speaking" ? (s(e).up + s(e).down) / 60 : 0, l = (e) => e.mode === "speaking" ? s(e).w / 56 : 1, u = (e) => e.mode === "speaking" ? s(e).smile / 7 : 1, d = (e) => e.w / 2;
function f(e, t) {
	return {
		paint(t, n, r) {
			let [i, a] = r.look ?? [0, 0], o = n.map((e) => ({
				x: e.x + i * e.r * .35,
				y: e.y + a * e.r * .35,
				r: e.r
			})), s = r.lid ?? 0;
			if (t.save(), s > .01 && s < .95) {
				let e = Math.min(...o.map((e) => e.y - 2 * e.r)), n = Math.min(...o.map((e) => e.y - e.r + 2 * e.r * s));
				t.beginPath(), t.rect(-1e4, n, 2e4, 2e4), t.rect(-1e4, -1e4, 2e4, e + 1e4), t.clip("evenodd");
			}
			e(t, o, {
				...r,
				eyeOpen: (r.lid ?? 0) >= .95 ? Math.min(r.eyeOpen, .08) : r.eyeOpen
			}), t.restore();
		},
		moves: t
	};
}
var p = f((e, t, n) => {
	let i = n.mode === "thinking", o = n.mode === "listening";
	t.slice(0, 2).forEach((t, s) => {
		let c = s === 0 ? 1 : -1, l = t.r, u = l * 1.1, d = l * 1.3 * (o ? 1.15 : 1) * a(n.eyeOpen, .06, 1) * (i ? 1.3 : 1), f = t.y - (i ? l * .1 : 0);
		if (e.save(), i) {
			let n = f - d / 2 - 1;
			e.beginPath(), e.rect(-1e4, -1e4, 2e4, 2e4), e.moveTo(t.x + c * u / 2, n), e.lineTo(t.x - c * u / 2, n), e.lineTo(t.x + c * u / 2, n + 1 + d * .42), e.closePath(), e.clip("evenodd");
		}
		e.fillStyle = o ? n.palette.mouth : r(n.palette.eye, .95), e.beginPath(), e.roundRect(t.x - u / 2, f - d / 2, u, d, l * .22), e.fill(), e.restore();
	});
}), m = f((e, n, r) => {
	let o = r.mode === "thinking", s = r.mode === "listening";
	n.slice(0, 2).forEach((n, c) => {
		let l = c === 0 ? 1 : -1, u = n.r, d = u * .42, f = u * .72 * (s ? 1.15 : 1) * a(r.eyeOpen, .05, 1) * (o ? 1.2 : 1);
		e.save(), e.translate(n.x, n.y - (s ? u * .12 : 0)), e.rotate(l * (o ? .5 : .12)), e.fillStyle = r.palette.accent, e.shadowColor = r.palette.accent, e.shadowBlur = u * .5, e.beginPath(), e.ellipse(0, 0, d, f, 0, 0, t), e.fill(), e.shadowBlur = 0, e.fillStyle = i(r.palette.accent, r.palette.mouth, .835), e.beginPath(), e.ellipse(0, 0, d * .55, f * .7, 0, 0, t), e.fill(), e.restore();
	});
}), h = f((e, n, r) => {
	let i = r.mode === "thinking", a = r.mode === "listening";
	n.slice(0, 2).forEach((n, o) => {
		let s = o === 0 ? 1 : -1, c = n.r, l = c * .24 * (a ? 1.35 : 1);
		e.fillStyle = r.palette.eye, e.beginPath(), e.ellipse(n.x + (i ? s * c * .14 : 0), n.y + (i ? -c * .16 : 0), l, l * Math.max(r.eyeOpen, .12), 0, 0, t), e.fill();
	});
}), g = f((e, r, i) => {
	let o = i.mode === "thinking", s = a(i.eyeOpen, .02, 1) * (o ? 1.3 : 1), c = +!!o, l = o ? -1 : 0, u = i.mode === "listening" ? 3.5 : 1.8;
	for (let a of r) {
		let r = a.r * 2 / 9, o = r * .36;
		e.fillStyle = n.panel, e.beginPath(), e.roundRect(a.x - r * 4.5, a.y - r * 4.5, r * 9, r * 9, r), e.fill();
		for (let d = 0; d < 8; d++) for (let f = 0; f < 8; f++) {
			let p = f - 3.5, m = d - 3.5, h = p * p + m * m <= 3.9 * 3.9, g = (f === 3 + c || f === 4 + c) && (d === 3 + l || d === 4 + l), _ = h && !g && Math.abs(m) < 4 * s;
			e.shadowBlur = _ ? o * u * 2 : 0, e.shadowColor = i.palette.matrix, e.fillStyle = _ ? i.palette.matrix : n.unlit, e.beginPath(), e.arc(a.x + p * r, a.y + m * r, o, 0, t), e.fill();
		}
		e.shadowBlur = 0;
	}
});
function _(e, i, a, o) {
	let s = a.mode === "thinking", c = a.mode === "listening", l = Math.max(.03, a.eyeOpen) * (c ? 1.2 : 1) * (s ? .55 : 1), u = i.r, d = u * .78, f = d * .92 * Math.min(l, 1), p = a.elapsed * .3 + l * 1.2;
	e.save(), e.translate(i.x, i.y), e.fillStyle = n.housing, e.beginPath(), e.arc(0, 0, u * .92, 0, t), e.fill(), e.fillStyle = o, e.beginPath(), e.arc(0, 0, d, 0, t), e.fill(), e.fillStyle = n.blade, e.beginPath(), e.arc(0, 0, d, 0, t);
	for (let n = 0; n < 8; n++) {
		let r = p + n * t / 8;
		n ? e.lineTo(Math.cos(r) * f, Math.sin(r) * f) : e.moveTo(Math.cos(r) * f, Math.sin(r) * f);
	}
	e.closePath(), e.fill("evenodd"), e.strokeStyle = "#0B0C0F", e.lineWidth = u * .035;
	for (let n = 0; n < 8; n++) {
		let r = p + n * t / 8;
		e.beginPath(), e.moveTo(Math.cos(r) * f, Math.sin(r) * f), e.lineTo(Math.cos(r + .3) * d, Math.sin(r + .3) * d), e.stroke();
	}
	let m = s ? Math.sin(a.elapsed * 3) * f * .25 : 0;
	e.fillStyle = "#0B0C0F", e.beginPath(), e.arc(m, 0, f * .62, 0, t), e.fill(), e.strokeStyle = r(a.palette.mouth, .35), e.lineWidth = u * .03, e.beginPath(), e.arc(m, 0, f * .5, 0, t), e.stroke(), e.fillStyle = r(a.palette.mouth, .85), e.beginPath(), e.arc(-f * .28 + m, -f * .3, f * .12, 0, t), e.fill(), e.restore();
}
var v = f((e, t, n) => t.forEach((t) => _(e, t, n, "#DFE7EF")), () => !0), y = f((e, t, n) => {
	let [r, i] = t;
	_(e, {
		x: (r.x + i.x) / 2,
		y: (r.y + i.y) / 2,
		r: r.r * 1.5
	}, n, n.palette.accent);
}, () => !0), b = f((e, n, i) => {
	let [o, s] = n, c = o.r, l = i.mode === "thinking", u = (s.x - o.x + c * 1.2) * (l ? .42 : 1), d = (o.x + s.x) / 2, f = o.y, p = l ? .65 + .35 * Math.sin(i.elapsed * 5) : 1, m = c * .5 * a(i.eyeOpen, .06, 1) * (l ? .8 : 1), h = e.createLinearGradient(d - u / 2, 0, d + u / 2, 0);
	if (h.addColorStop(0, i.palette.eyeDim), h.addColorStop(.5, i.palette.eye), h.addColorStop(1, i.palette.eyeDim), e.globalAlpha = p, e.fillStyle = h, e.beginPath(), e.roundRect(d - u / 2, f - m / 2, u, m, m / 2), e.fill(), e.globalAlpha = 1, i.mode === "listening") {
		let n = d + (u / 2 - m) * Math.sin(i.elapsed * 2.4), a = e.createRadialGradient(n, f, 0, n, f, m * 1.4);
		a.addColorStop(0, i.palette.accent), a.addColorStop(1, r(i.palette.accent, 0)), e.fillStyle = a, e.beginPath(), e.arc(n, f, m * 1.4, 0, t), e.fill();
	}
}, (e) => e === "listening" || e === "thinking"), x = {
	paint(e, n, r) {
		let i = n.w / 200;
		e.save(), e.translate(n.x - 100 * i, n.y - 50 * i), e.scale(i, i), e.fillStyle = e.strokeStyle = r.palette.mouth, r.mode === "listening" ? (e.beginPath(), e.arc(100, 50, 9 + 5 * Math.sin(r.elapsed * 3.2), 0, t), e.fill()) : r.mode === "thinking" ? (e.translate(100, 50), e.rotate(-.12 + .04 * Math.sin(r.elapsed * 1.5)), e.beginPath(), e.roundRect(-22, -6, 44, 12, 6), e.fill()) : (e.lineWidth = 8, e.lineJoin = "round", e.beginPath(), r.lips.forEach(([t, n], r) => r ? e.lineTo(t, n) : e.moveTo(t, n)), e.closePath(), e.stroke(), e.fill()), e.restore();
	},
	moves: (e) => e === "listening" || e === "thinking"
}, S = {
	paint(e, n, i) {
		let a = d(n);
		if (i.mode === "thinking") {
			for (let a = -1; a <= 1; a++) e.fillStyle = r(i.palette.mouth, .35 + .65 * Math.max(0, Math.sin(i.elapsed * 4 - a * 1.1))), e.beginPath(), e.arc(n.x + a * n.w * .13, n.y, n.w * .035, 0, t), e.fill();
			return;
		}
		let o = i.mode === "listening", s = n.w * .6 * (o ? 1 : l(i)), f = o ? a * .08 : a * .42 * c(i), p = o ? 3 : 2.5, m = a * .16 * (o ? 1 : u(i)), h = o ? 6 : 14;
		e.beginPath();
		for (let t = 0; t <= 64; t++) {
			let r = t / 64 * 2 - 1, a = n.y - m * (r * r - .5) - f * (1 - r * r) * Math.sin(r * p * Math.PI + i.elapsed * h), o = n.x + r * s / 2;
			t ? e.lineTo(o, a) : e.moveTo(o, a);
		}
		e.lineWidth = n.w * .05, e.lineCap = e.lineJoin = "round", e.strokeStyle = o ? i.palette.accent : i.palette.mouth, e.stroke();
	},
	moves: (e) => e !== "rest"
}, C = {
	paint(e, n, r) {
		let i = d(n), a = n.w * .58, o = a / 8 * .42, s = r.mode === "listening", f = r.mode === "thinking", p = Math.round(r.elapsed * 6) % 16;
		e.fillStyle = s ? r.palette.accent : r.palette.mouth;
		for (let d = 0; d < 9; d++) {
			let m = (d - 4) / 4, h = i * .07, g = h;
			s ? g = i * .16 * (1 + .6 * -Math.cos((r.elapsed + (d % 3 == 0 ? .6 : d % 2 == 0 ? .3 : 0)) / .9 * t)) : f ? g = p === d || p === 16 - d ? i * .3 : h : r.mode === "speaking" && Math.abs(m) <= l(r) + .01 && (g = h + i * .65 * c(r) * (1 - m * m) * (.85 + .15 * Math.sin(r.elapsed * 22 + d * 1.7)));
			let _ = i * .14 * u(r) * (m * m - .5);
			e.beginPath(), e.roundRect(n.x + m * a / 2 - o / 2, n.y - _ - g / 2, o, g, o / 2), e.fill();
		}
	},
	moves: (e) => e !== "rest"
}, w = {
	paint(e, t, n) {
		let i = d(t) * .075, a = i * .7, o = n.mode === "listening", s = n.mode === "thinking", u = t.w * .5 * (n.mode === "speaking" ? .6 + .4 * l(n) : 1), f = Math.floor(n.elapsed * 7) % 12, p = f < 7 ? f : 12 - f, m = o ? n.palette.accent : n.palette.mouth;
		for (let l = 0; l < 7; l++) {
			let d = Math.abs(l - 3), f = .18;
			o ? f = .35 + .45 * (.5 + .5 * Math.sin(n.elapsed * 4 - d)) : s ? f = l === p ? 1 : .18 : n.mode === "speaking" && (f = d <= c(n) * 6 / 2 + .01 ? 1 : .18), e.fillStyle = r(m, f), e.beginPath(), e.roundRect(t.x - u / 2, t.y + (l - 3) * (i + a) - i / 2, u, i, i / 2), e.fill();
		}
	},
	moves: (e) => e === "listening" || e === "thinking"
}, T = {
	paint(e, n, i) {
		let a = Math.min(n.w, d(n)) * .3, o = i.mode === "listening";
		if (e.lineWidth = n.w * .04, e.lineCap = "round", e.strokeStyle = o ? i.palette.accent : i.palette.mouth, i.mode === "thinking") {
			e.beginPath(), e.arc(n.x, n.y, a, i.elapsed * 3, i.elapsed * 3 + t * .7), e.stroke();
			return;
		}
		let s = c(i), l = o ? a * (1 + .12 * Math.sin(i.elapsed * 3)) : a * (1 + .35 * s);
		if (i.mode === "rest" && (e.strokeStyle = r(i.palette.mouth, .7)), e.beginPath(), e.arc(n.x, n.y, l, 0, t), e.stroke(), !(i.mode !== "speaking" || s <= .1)) for (let o = 0; o < 3; o++) {
			let c = (i.elapsed * 1.4 + o / 3) % 1;
			e.strokeStyle = r(i.palette.mouth, (1 - c) * .6 * s), e.beginPath(), e.arc(n.x, n.y, l + c * a * 1.6, 0, t), e.stroke();
		}
	},
	moves: (e) => e !== "rest"
}, E = { paint() {} };
function D(t) {
	e.register(t), t.eyes("block", p), t.eyes("oval", m), t.eyes("dot", h), t.eyes("pixel", g), t.eyes("aperture", v), t.eyes("mono", y), t.eyes("visor", b), t.mouth("solid", x), t.mouth("waveform", S), t.mouth("bars", C), t.mouth("grille", w), t.mouth("orb", T), t.mouth("none", E);
}
var O = { full: {
	eyes: [{
		x: 110,
		y: 190,
		r: 71
	}, {
		x: 370,
		y: 190,
		r: 71
	}],
	mouth: {
		x: 240,
		y: 480,
		w: 318
	}
} };
function k(e, t, n, r, i) {
	return {
		manifest: {
			format: "ovos-face/1",
			name: e,
			title: t,
			author: "Oscillate Labs (ovos-gui-visage)",
			license: "Apache-2.0",
			eyes: n,
			mouth: r,
			layout: O,
			box: {
				x: 0,
				y: 75,
				w: 480,
				h: 470
			},
			badge: {
				shape: "circle",
				centre: [240, 310],
				radius: 363
			},
			...i ? { palette: i } : {}
		},
		register: D
	};
}
var A = {
	scanner: k("scanner", "Scanner", "visor", "mark1-matrix"),
	robot: k("robot", "Robot", "block", "solid"),
	retro: k("retro", "Retro", "mark1-ring", "waveform"),
	hybrid: k("hybrid", "Hybrid", "lens", "mark1-matrix"),
	camera: k("camera", "Camera", "aperture", "grille"),
	pod: k("pod", "Pod", "oval", "none"),
	led: k("led", "LED", "pixel", "mark1-matrix"),
	orbit: k("orbit", "Orbit", "mono", "orb"),
	buddy: k("buddy", "Buddy", "dot", "bars")
};
export { A as PRESETS };

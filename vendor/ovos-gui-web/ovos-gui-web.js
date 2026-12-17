// src/status.ts
var e = {
	"ovos.listener.wakeword": "listenStart",
	"ovos.listener.record.started": "listenStart",
	"ovos.listener.record.ended": "listenEnd",
	"ovos.stt.failed": "failed",
	"ovos.utterance.handle": "thinkStart",
	"ovos.intent.handler.start": "thinkStart",
	"ovos.intent.handler.complete": "thinkEnd",
	"ovos.intent.handler.error": "failed",
	"ovos.intent.unmatched": "unmatched",
	"ovos.skills.fallback.ovos-skill-fallback-unknown.openvoiceos.start": "unmatched",
	"ovos.skills.fallback.skill-ovos-fallback-unknown.openvoiceos.start": "unmatched",
	"ovos.utterance.handled": "thinkEnd",
	"ovos.utterance.speak": "thinkEnd",
	"ovos.audio.output.started": "speakStart",
	"ovos.audio.output.ended": "speakEnd",
	"ovos.audio.output.visemes": "visemes",
	"ovos.listener.sleep": "sleep",
	"ovos.listener.awoken": "awoken",
	"ovos.face.expression": "expression",
	"ovos.stop": "stopped",
	"ovos.face.dark": "dark"
}, t = {
	"recognizer_loop:wakeword": "ovos.listener.wakeword",
	"recognizer_loop:record_begin": "ovos.listener.record.started",
	"recognizer_loop:record_end": "ovos.listener.record.ended",
	"recognizer_loop:speech.recognition.unknown": "ovos.stt.failed",
	"recognizer_loop:utterance": "ovos.utterance.handle",
	"mycroft.skill.handler.start": "ovos.intent.handler.start",
	"mycroft.skill.handler.complete": "ovos.intent.handler.complete",
	"mycroft.skill.handler.error": "ovos.intent.handler.error",
	complete_intent_failure: "ovos.intent.unmatched",
	speak: "ovos.utterance.speak",
	"recognizer_loop:audio_output_start": "ovos.audio.output.started",
	"recognizer_loop:audio_output_end": "ovos.audio.output.ended",
	"enclosure.mouth.viseme_list": "ovos.audio.output.visemes",
	"recognizer_loop:sleep": "ovos.listener.sleep",
	"mycroft.awoken": "ovos.listener.awoken",
	"visage.face.expression": "ovos.face.expression",
	"mycroft.stop": "ovos.stop",
	"mycroft.audio.speech.stop": "ovos.stop"
}, n = (n) => e[t[n] ?? n], r = 4e3, i = 4, a = 1e3, o = 2e4, s = 20, c = class {
	face;
	onChange;
	shown = !1;
	timer;
	steps = [];
	constructor(e, t) {
		this.face = e, this.onChange = t;
	}
	get mode() {
		return this.face.mode;
	}
	handle(e, t) {
		let o = n(e), s = this.face.mode;
		switch ((o === "listenStart" || o === "thinkStart" || o === "stopped" || o === "expression") && this.stopSteps(), o) {
			case "expression":
				Array.isArray(t.steps) ? this.playSteps(t.steps) : typeof t.name == "string" && this.face.express(t.name, typeof t.seconds == "number" ? t.seconds : void 0);
				break;
			case "listenStart":
				this.show("listening"), this.face.widen();
				break;
			case "listenEnd":
				s === "listening" && this.show("thinking");
				break;
			case "thinkStart":
				s !== "speaking" && this.show("thinking");
				break;
			case "thinkEnd":
				s === "thinking" && this.settle(r);
				break;
			case "stopped":
				(s === "speaking" || s === "thinking") && this.settle(r);
				break;
			case "unmatched":
				s === "thinking" && this.settle(r), this.face.express("sad", i);
				break;
			case "failed":
				(s === "listening" || s === "thinking") && this.settle(r);
				break;
			case "speakStart":
				this.show("speaking");
				break;
			case "speakEnd":
				this.settle(a);
				break;
			case "visemes":
				this.shown && this.face.playVisemes(Array.isArray(t.visemes) ? t.visemes : null);
				break;
			case "dark":
				this.face.dark = t.dark !== !1, this.onChange();
				break;
			case "sleep":
			case "awoken": this.face.sleeping = o === "sleep", this.onChange();
		}
	}
	playSteps(e) {
		let t = 0;
		for (let n of e.slice(0, s)) {
			if (!n || typeof n != "object" || typeof n.name != "string") continue;
			let e = n.name, r = Math.max(.1, Math.min(30, Number(n.seconds) || 2));
			this.steps.push(setTimeout(() => this.face.express(e, r), t)), t += r * 1e3;
		}
		this.steps.push(setTimeout(() => this.face.express("rest"), t));
	}
	stopSteps() {
		for (let e of this.steps) clearTimeout(e);
		this.steps = [];
	}
	show(e) {
		this.face.setMode(e), this.shown = !0, clearTimeout(this.timer), (e === "listening" || e === "thinking") && (this.timer = setTimeout(() => this.hide(), o)), this.onChange();
	}
	settle(e) {
		this.face.setMode("rest"), clearTimeout(this.timer), this.timer = setTimeout(() => this.hide(), e), this.onChange();
	}
	hide() {
		this.shown = !1, this.face.setMode("rest"), this.onChange();
	}
}, l = {
	0: {
		w: 46,
		up: 5,
		down: 30,
		round: .6,
		smile: 4
	},
	1: {
		w: 18,
		up: 20,
		down: 20,
		round: .5,
		smile: 0
	},
	2: {
		w: 22,
		up: 17,
		down: 17,
		round: .35,
		smile: 0
	},
	3: {
		w: 34,
		up: 4,
		down: 20,
		round: .7,
		smile: 3
	},
	4: {
		w: 56,
		up: 0,
		down: 0,
		round: 1,
		smile: 7
	},
	5: {
		w: 34,
		up: 11,
		down: 11,
		round: .4,
		smile: 2
	},
	6: {
		w: 16,
		up: 14,
		down: 14,
		round: .5,
		smile: 0
	},
	7: {
		w: 30,
		up: 26,
		down: 34,
		round: .55,
		smile: 0
	}
};
function u(e, t, n, r) {
	let i = Math.abs(t) / e.w, a = Math.max(0, 1 - i * i) ** +e.round;
	return 50 + r * n * a - e.smile * i * i;
}
function d(e) {
	let t = l[e] ?? l[4], n = Array.from({ length: 9 }, (e, n) => -t.w * Math.cos(Math.PI * n / 8)), r = n.map((e) => [100 + e, u(t, e, t.up, -1)]), i = n.slice(1, -1).reverse().map((e) => [100 + e, u(t, e, t.down, 1)]);
	return [...r, ...i];
}
var f = Object.fromEntries(Object.keys(l).map((e) => [e, d(+e)])), p = (e, t, n) => e.map(([e, r], i) => [e + (t[i][0] - e) * n, r + (t[i][1] - r) * n]);
function ee(e, t) {
	let n = t.length, r = (e) => t[(e + n) % n];
	e.moveTo(t[0][0], t[0][1]);
	for (let t = 0; t < n; t++) {
		let n = r(t - 1), i = r(t), a = r(t + 1), o = r(t + 2);
		e.bezierCurveTo(i[0] + (a[0] - n[0]) / 6, i[1] + (a[1] - n[1]) / 6, a[0] - (o[0] - i[0]) / 6, a[1] - (o[1] - i[1]) / 6, a[0], a[1]);
	}
	e.closePath();
}
function m(e, t) {
	if (t < 0) return null;
	for (let n of e) if (Array.isArray(n) && t < Number(n[1])) {
		let e = parseInt(String(n[0]), 10);
		return e in l ? e : 4;
	}
	return null;
}
// src/face/sheet.ts
var h = 11.7, te = 21.9, g = 64.8, _ = 135.2, v = 82, y = 100, b = 137.5, x = 11.7, ne = "#ff4b4b";
function S(e, t) {
	if (t.length < 2 || t[1].x <= t[0].x) return !1;
	let n = (t[1].x - t[0].x) / 70.39999999999999;
	return e.translate(t[0].x - g * n, t[0].y - v * n), e.scale(n, n), !0;
}
function C(e, t, n, r = h) {
	e.save(), e.strokeStyle = n, e.lineWidth = r, e.lineCap = "round", e.lineJoin = "round", e.stroke(new Path2D(t)), e.restore();
}
function w(e, t, n) {
	e.fillStyle = n, e.fill(new Path2D(t));
}
function T(e, t, n, r, i = {}) {
	let a = i.r ?? te;
	e.save(), e.translate(n + (i.dx ?? 0), r + (i.dy ?? 0)), e.scale(i.s ?? 1, (i.s ?? 1) * (i.open ?? 1)), e.lineWidth = h, e.lineCap = "round", e.strokeStyle = t.eyeDim, e.beginPath(), e.arc(0, 0, a, 0, Math.PI * 2), e.stroke(), e.rotate((i.rot ?? 0) * Math.PI / 180), e.strokeStyle = i.arc ?? t.eye, e.beginPath(), e.arc(0, 0, a, Math.PI, Math.PI * 2), e.stroke(), e.restore();
}
var E = (e, t, n = {}) => {
	T(e, t, g, v, n), T(e, t, _, v, n);
}, D = (e, t, n, r) => C(e, `M${n - 22} ${r + 8}Q${n} ${r - 26} ${n + 22} ${r + 8}`, t.eye), O = (e, t, n, r, i) => C(e, i ? `M${n - 14} ${r - 15}L${n + 12} ${r}L${n - 14} ${r + 15}` : `M${n + 14} ${r - 15}L${n - 12} ${r}L${n + 14} ${r + 15}`, t.eye);
function re(e, t, n, r) {
	let i = "";
	for (let e = 0; e < 60; e++) {
		let t = e / 59 * 1.9 * 2 * Math.PI, a = 2 + 22 * e / 59;
		i += `${e ? "L" : "M"}${n + a * Math.cos(t)} ${r + a * Math.sin(t)}`;
	}
	C(e, i, t.eye, 8);
}
function k(e, t, n, r, i) {
	T(e, t, n, r, { r: i }), w(e, `M${n + 3.6} ${r}A3.6 3.6 0 1 0 ${n - 3.6} ${r}A3.6 3.6 0 1 0 ${n + 3.6} ${r}Z`, t.eye);
}
function ie(e, t, n, r) {
	T(e, t, n, r, { arc: ne }), C(e, `M${n} ${r - 9}L${n} ${r + 9}`, ne, 6);
}
var ae = (e, t, n = 54.7, r = 39, i = b, a = y) => C(e, `M${a - n / 2} ${i}Q${a} ${i + r} ${a + n / 2} ${i}`, t.mouth, x), A = (e, t, n = 30, r = 0, i = 141.5, a = y) => C(e, `M${a - n / 2} ${i + r}L${a + n / 2} ${i - r}`, t.mouth, x), oe = (e, t, n = 46, r = 36, i = 133.5) => C(e, `M${y - n / 2} ${i}Q${y} ${i + r} ${y + n / 2} ${i}Z`, t.mouth, 10.7), se = (e, t, n, r, i) => C(e, `M${y + n} ${i}A${n} ${r} 0 1 0 ${y - n} ${i}A${n} ${r} 0 1 0 ${y + n} ${i}Z`, t.mouth, 10.7);
function ce(e, t, n = 40, r = 143.5, i = 4) {
	let a = n / 4, o = `M${y - n / 2} ${r}`;
	for (let e = 0; e < 4; e++) {
		let t = y - n / 2 + e * a;
		o += `Q${t + a / 2} ${r + (e % 2 ? i : -i)} ${t + a} ${r}`;
	}
	C(e, o, t.mouth, 9.7);
}
function le(e, t, n = 40, r = 143.5) {
	let i = "";
	for (let e = 0; e < 6; e++) i += `${e ? "L" : "M"}${y - n / 2 + e * n / 5} ${r + (e % 2 ? 5 : -5)}`;
	C(e, i, t.mouth, 9.7);
}
function ue(e, t, n, r, i, a, o) {
	let s = y - n / 2, c = y + n / 2, l = i + a, u = i - a;
	C(e, `M${s} ${l}L${c} ${u}Q${y} ${i + r * 2} ${s} ${l}Z`, t.mouth, 10.7);
	let d = (e) => l + (u - l) * (e - s) / n, f = (e) => r * (1 - ((e - y) / (n / 2)) ** 2);
	if (o) {
		let r = "";
		for (let e = 0; e <= 6; e++) {
			let t = s + 14 + e * (n - 28) / 6;
			r += `${e ? "L" : "M"}${t} ${d(t) + (e % 2 ? f(t) * .7 : 0)}`;
		}
		C(e, r, t.mouth, 7.699999999999999);
	} else for (let r = 1; r <= 3; r++) {
		let a = s + r * n / 4;
		C(e, `M${a} ${d(a)}L${a} ${i + f(a) - 4}`, t.mouth, 7.699999999999999);
	}
}
var de = {
	surprised: {
		eyes: (e, t) => E(e, t, { s: 1.14 }),
		mouth: (e, t) => se(e, t, 8, 8, 145.5)
	},
	laughing: {
		eyes: (e, t) => (O(e, t, g, 84, !0), O(e, t, _, 84, !1)),
		mouth: (e, t) => oe(e, t, 52, 42, 131.5)
	},
	proud: {
		eyes: (e, t) => (D(e, t, g, 88), D(e, t, _, 88)),
		mouth: (e, t) => oe(e, t)
	},
	wink: {
		eyes: (e, t) => (T(e, t, g, v), D(e, t, _, 88)),
		mouth: (e, t) => ae(e, t, 56, 44, 135.5)
	},
	singing: {
		eyes: (e, t) => (D(e, t, g, 88), D(e, t, _, 88)),
		mouth: (e, t) => se(e, t, 9, 9, 143.5),
		props: (e, t) => {
			C(e, "M150 150V118l16 6", t.accent, 5), e.save(), e.fillStyle = t.accent, e.beginPath(), e.ellipse(144, 150, 7, 5.5, 0, 0, Math.PI * 2), e.fill(), e.restore();
		}
	},
	loving: {
		eyes: (e, t) => E(e, t),
		mouth: (e, t) => ae(e, t, 56, 44, 135.5),
		props: (e, t) => w(e, "M160 134C146 124 150 114 160 121C170 114 174 124 160 134Z", t.accent)
	},
	almost: {
		eyes: (e, t) => E(e, t, {
			dx: 6,
			rot: 18
		}),
		mouth: (e, t) => ce(e, t, 32, 141.5, 3)
	},
	pondering: {
		eyes: (e, t) => E(e, t, {
			dx: -8,
			dy: -8,
			rot: -30
		}),
		mouth: (e, t) => A(e, t, 18, 0, 143.5, 112)
	},
	working: {
		eyes: (e, t) => E(e, t, {
			dy: 6,
			open: .6
		}),
		mouth: (e, t) => A(e, t, 26, 0, 139.5),
		props: (e, t) => {
			w(e, "M79 166H121A3 3 0 0 1 121 172H79A3 3 0 0 1 79 166Z", "#24303d"), w(e, "M79 166H103A3 3 0 0 1 103 172H79A3 3 0 0 1 79 166Z", t.accent);
		}
	},
	panting: {
		eyes: (e, t) => (T(e, t, g, 86, { open: .55 }), T(e, t, _, 86, { open: .55 })),
		mouth: (e, t) => se(e, t, 14, 10, 143.5),
		props: (e, t) => w(e, "M166 92Q175 106 173 110A7.5 7.5 0 0 1 159 110Q157 106 166 92Z", t.accent)
	},
	"eye-roll": {
		eyes: (e, t) => E(e, t, {
			dy: -12,
			rot: -35,
			open: .9
		}),
		mouth: (e, t) => A(e, t, 28, 3, 141.5)
	},
	"cross-eyed": {
		eyes: (e, t) => (T(e, t, 70.8, v, { rot: 40 }), T(e, t, 129.2, v, { rot: -40 })),
		mouth: (e, t) => ce(e, t)
	},
	dizzy: {
		eyes: (e, t) => (re(e, t, g, v), re(e, t, _, v)),
		mouth: (e, t) => ce(e, t, 40, 145.5, 5)
	},
	confused: {
		eyes: (e, t) => (T(e, t, g, v, { s: .86 }), T(e, t, _, 79, { s: 1.12 })),
		mouth: (e, t) => le(e, t)
	},
	crazy: {
		eyes: (e, t) => (k(e, t, 66.8, 88, 15), k(e, t, 133.2, 78, 25)),
		mouth: (e, t) => ue(e, t, 96, 30, 135.5, 5, !1)
	},
	evil: {
		eyes: (e, t) => (ie(e, t, g, 78), ie(e, t, _, 78)),
		mouth: (e, t) => ue(e, t, 96, 30, 135.5, 0, !0)
	}
}, j = "ovos-face/1", fe = "ovos-face-asset", pe = {
	eye: "#F5F5F5",
	eyeDim: "#6D6D6D",
	mouth: "#FFFFFF",
	accent: "#1E9BFF",
	led: "#70656A",
	matrix: "#E1F3FF",
	matrixGlow: "#ADDEFB"
}, me = /* @__PURE__ */ new Map(), M = /* @__PURE__ */ new Map(), he = /* @__PURE__ */ new Map(), N = {
	eyes: (e, t) => void me.set(e, t),
	mouth: (e, t) => void M.set(e, t),
	backdrop: (e, t) => void he.set(e, t),
	visemes: {
		CX: 100,
		CY: 50,
		tracePath: ee
	}
}, ge = () => ({
	eyes: [...me.keys()],
	mouth: [...M.keys()]
}), _e = (e) => typeof e == "string" ? { style: e } : e, P = class extends Error {}, F = (e) => typeof e == "number" && Number.isFinite(e);
function ve(e, t) {
	let n = e;
	if (!n || !Array.isArray(n.eyes) || n.eyes.length < 1 || !n.mouth) throw new P(`${t} needs eyes and a mouth`);
	for (let e of n.eyes) if (!F(e?.x) || !F(e?.y) || !F(e?.r)) throw new P(`${t}: an eye needs x, y and r`);
	if (!F(n.mouth.x) || !F(n.mouth.y) || !F(n.mouth.w)) throw new P(`${t}: the mouth needs x, y and w`);
	return n;
}
function I(e, t = "") {
	if (e?.format !== "ovos-face/1") throw new P(`format must be ${j}`);
	if (typeof e.name != "string" || !/^[a-z0-9][a-z0-9_-]*$/.test(e.name)) throw new P("name must be lower case letters, digits, - or _");
	let n = _e(e.eyes), r = _e(e.mouth), i = me.get(n.style), a = M.get(r.style);
	if (!i) throw new P(`no eye style ${n.style}`);
	if (!a) throw new P(`no mouth style ${r.style}`);
	let o;
	if (e.backdrop) {
		let t = he.get(e.backdrop.style);
		if (!t) throw new P(`no backdrop ${e.backdrop.style}`);
		o = {
			style: t,
			options: e.backdrop
		};
	}
	let s = ve(e.layout?.full, "layout.full"), c = e.layout.compact ? ve(e.layout.compact, "layout.compact") : s, l = e.badge ?? {
		shape: "circle",
		radius: 363
	};
	if (l.shape !== "circle" && l.shape !== "rounded") throw new P("badge.shape must be circle or rounded");
	return {
		manifest: e,
		eyes: {
			style: i,
			options: n
		},
		mouth: {
			style: a,
			options: r
		},
		backdrop: o,
		layout: {
			full: s,
			compact: c
		},
		box: e.box ?? {
			x: 0,
			y: 75,
			w: 480,
			h: 470
		},
		badge: {
			shape: l.shape,
			centre: l.centre ?? [240, 310],
			radius: l.radius,
			corner: l.shape === "rounded" ? l.corner ?? 0 : l.radius
		},
		palette: {
			...pe,
			...e.palette
		},
		baseUrl: t
	};
}
function ye(e) {
	let t = new Path2D(), { centre: n, radius: r, corner: i } = e.badge;
	return t.roundRect(n[0] - r, n[1] - r, 2 * r, 2 * r, i), t;
}
function L(e, t, n) {
	let r = n.compact ? t.layout.compact : t.layout.full;
	t.backdrop && !n.compact && t.backdrop.style.paint(e, n, t.backdrop.options, t.baseUrl), t.eyes.style.paint(e, r.eyes, n, t.eyes.options), n.asleep ? be(e, r.mouth, n) : t.mouth.style.paint(e, r.mouth, n, t.mouth.options);
}
function be(e, t, n) {
	let r = t.w * .16;
	e.save(), e.fillStyle = n.palette.mouth, e.textAlign = "center", e.textBaseline = "middle";
	for (let i = 0; i < 3; i++) {
		let a = (n.elapsed / 3.6 + i / 3) % 1, o = r * (.7 + .5 * a);
		e.globalAlpha = Math.sin(Math.PI * a), e.font = `700 ${o}px system-ui, sans-serif`, e.fillText("Z", t.x - t.w * .12 + t.w * .32 * a, t.y + r * .4 - r * 2.2 * a);
	}
	e.restore();
}
var xe = (e, t) => !!(e.eyes.style.moves?.(t) || e.mouth.style.moves?.(t));
N.eyes("lens", {
	paint(e, t, n, r) {
		let i = r.expressive === !0, a = i && n.sheet ? de[n.sheet] : void 0;
		if (a) {
			if (e.save(), S(e, t)) {
				a.eyes(e, n.palette), R(n) && (a.mouth?.(e, n.palette), a.props?.(e, n.palette)), e.restore();
				return;
			}
			e.restore();
		}
		for (let r of t) {
			let t = r.r * (57 / 71), a = r.r * (28 / 71);
			if (e.save(), e.lineWidth = a, e.lineCap = "round", !i) e.translate(r.x, r.y), e.scale(n.eyeScale, n.eyeScale * n.eyeOpen), z(e, t, n, Math.PI, Math.PI), e.restore();
			else {
				if (e.translate(r.x + n.look[0] * r.r, r.y + n.look[1] * r.r), e.scale(n.eyeScale, n.eyeScale), n.happy < 1) {
					e.globalAlpha = 1 - n.happy;
					let r = -t - a + n.lid * (t * 1.3 + a);
					if (n.lid > .02 && (e.save(), e.beginPath(), e.rect(-t - a, r, 2 * (t + a), 2 * (t + a)), e.clip()), n.lid > .15 ? z(e, t, n, 0, 0) : n.glint === null ? z(e, t, n, Math.PI, Math.PI) : z(e, t, n, n.glint, Math.PI / 2), n.lid > .02) {
						e.restore();
						let i = t + a / 2, o = Math.sqrt(Math.max(0, i * i - r * r)) - a / 2;
						o > 0 && (e.strokeStyle = n.palette.eye, e.beginPath(), e.moveTo(-o, r), e.lineTo(o, r), e.stroke());
					}
				}
				n.happy > 0 && (e.globalAlpha = n.happy, e.strokeStyle = n.palette.eye, e.beginPath(), e.arc(0, t * .35, t, Math.PI * 1.08, Math.PI * 1.92), e.stroke()), e.restore();
			}
		}
	},
	moves: () => !1
});
var R = (e) => !!(e.sheet && de[e.sheet]?.mouth && e.mode !== "speaking" && e.mode !== "listening");
function z(e, t, n, r, i) {
	e.strokeStyle = n.palette.eyeDim, e.beginPath(), e.arc(0, 0, t, 0, Math.PI * 2), e.stroke(), i && (e.strokeStyle = n.palette.eye, e.beginPath(), e.arc(0, 0, t, r, r + i), e.stroke());
}
function Se(e, t, n) {
	e.fillStyle = n;
	for (let n = 0; n < 7; n++) {
		let r = n % 3 == 0 ? .6 : n % 2 == 0 ? .3 : 0, i = 24 * (1 + .6 * -Math.cos((t + r) / .9 * 2 * Math.PI));
		e.beginPath(), e.roundRect(64 + n * 12 - 3, 50 - i / 2, 6, i, 3), e.fill();
	}
}
N.mouth("outline", {
	paint(e, t, n, r) {
		let i = t.w / 200;
		if (e.save(), e.translate(t.x - 100 * i, t.y - 50 * i), e.scale(i, i), !R(n)) {
			if (n.mode === "listening") Se(e, n.elapsed, n.palette.accent);
			else {
				let t = Number(r.lift ?? 0) + (n.mode === "speaking" ? 0 : 12 * n.happy), i = n.mode === "speaking" ? 0 : n.frown ?? 0, a = t * (1 - Math.min(1, i * 2)) - 26 * Math.max(0, i * 2 - 1), o = a ? n.lips.map(([e, t]) => [e, t - a * ((e - 100) / 56) ** 2]) : n.lips;
				e.lineWidth = Number(r.stroke ?? 24 / (178 / 112)), e.lineCap = "round", e.lineJoin = "round", e.strokeStyle = n.palette.mouth, e.beginPath(), ee(e, o), e.stroke();
			}
		}
		e.restore();
	},
	moves: (e) => e === "listening"
});
var Ce = /* @__PURE__ */ new Map();
N.backdrop("image", { paint(e, t, n, r) {
	let i = new URL(String(n.image), r || location.href).href, a = Ce.get(i);
	a || (a = new Image(), a.onload = () => document.dispatchEvent(new Event(fe)), a.src = i, Ce.set(i, a)), a.complete && a.naturalWidth && e.drawImage(a, Number(n.x ?? 0), Number(n.y ?? 0), Number(n.w ?? 480), Number(n.h ?? 800));
} });
// src/face/face.ts
var we = 45, Te = 120, Ee = 75, De = 160, Oe = 6e3, ke = 240, Ae = 600, je = .08, Me = .62, Ne = 1.18, Pe = 1e3, Fe = 1800, Ie = 2500, Le = 1.4, Re = [-.22, -.32], ze = .85, Be = 2500, Ve = 3e4, He = 3e3, Ue = {
	"look-left": { look: [-.4, 0] },
	"look-right": { look: [.4, 0] },
	"look-up": { look: [0, -.4] },
	"look-down": { look: [0, .35] },
	thinking: { look: Re },
	sad: {
		look: [0, .3],
		lid: .45,
		frown: 1
	},
	shy: {
		look: [.25, .35],
		lid: .3
	},
	skeptical: {
		look: [.35, -.1],
		lid: .4,
		frown: .5
	},
	yawning: {
		lid: .7,
		mouth: 7,
		look: [0, -.12],
		ease: 420
	},
	tired: {
		lid: .42,
		look: [0, .12],
		ease: 900
	},
	"glance-left": {
		look: [-.26, .03],
		ease: 300
	},
	"glance-right": {
		look: [.26, .03],
		ease: 300
	},
	"glance-up": {
		look: [.08, -.24],
		ease: 340
	},
	"glance-down": {
		look: [-.05, .22],
		ease: 340
	}
}, We = 15e3, Ge = [6e3, 15e3], Ke = 9e4, qe = 3e5;
function Je(e, t) {
	if (e < We) return null;
	let n = e >= qe ? 2 : +(e >= Ke), r = [
		["glance-left", .22],
		["glance-right", .22],
		["glance-up", .12],
		["glance-down", .12],
		["double-blink", .16],
		["yawning", [
			0,
			.1,
			.16
		][n]],
		["tired", [
			0,
			.04,
			.2
		][n]]
	], i = t * r.reduce((e, [, t]) => e + t, 0);
	for (let [e, t] of r) if ((i -= t) < 0) return e;
	return "glance-left";
}
var Ye = {
	"glance-left": [1200, 2600],
	"glance-right": [1200, 2600],
	"glance-up": [1e3, 2e3],
	"glance-down": [1200, 2400],
	"double-blink": [0, 0],
	yawning: [2200, 2800],
	tired: [5e3, 9e3]
}, Xe = {
	neutral: "rest",
	proud: "happy",
	laughing: "happy",
	singing: "happy",
	loving: "happy",
	almost: "thinking",
	pondering: "thinking",
	working: "waiting",
	panting: "working",
	dizzy: "cross-eyed",
	"cross-eyed": "surprised",
	crazy: "dizzy",
	"eye-roll": "look-up",
	wink: "blink",
	confused: "skeptical",
	evil: "skeptical"
}, Ze = "rgba(20, 27, 36, 0.92)", B = (e, t) => 1 - Math.exp(-e / t), Qe = class {
	now;
	mode = "rest";
	sleeping = !1;
	dark = !1;
	restSince;
	blinkUntil = 0;
	wideUntil = 0;
	happyUntil = 0;
	thinkingSince = 0;
	pose = null;
	poseUntil = 0;
	sheet = null;
	sheetUntil = 0;
	visemes = null;
	anchor = 0;
	changed = () => {};
	constructor(e = () => performance.now()) {
		this.now = e, this.restSince = this.now();
	}
	setMode(e) {
		e !== this.mode && (this.restSince = this.now()), e === "thinking" && this.mode !== "thinking" && (this.thinkingSince = this.now()), this.mode = e, e !== "speaking" && (this.visemes = null), this.changed();
	}
	playVisemes(e) {
		this.visemes = e, this.anchor = this.now(), this.changed();
	}
	blink(e = ke) {
		this.blinkUntil = this.now() + e, this.changed();
	}
	widen(e = Ae) {
		this.wideUntil = this.now() + e, this.changed();
	}
	express(e, t) {
		let n = e, r = this.now(), i = typeof t == "number" && t > 0 ? Math.min(t * 1e3, Ve) : 0;
		e !== "blink" && (this.sheet = null), e in de && (this.sheet = e, this.sheetUntil = r + (i || He));
		for (let t = 0; t < 5 && !this.draws(e); t++) {
			if (!(e in Xe)) return this.sheet ? n : !1;
			e = Xe[e];
		}
		let a = this.now(), o = typeof t == "number" && t > 0 ? Math.min(t * 1e3, Ve) : 0;
		return e === "rest" ? (this.pose = null, this.happyUntil = this.wideUntil = 0, this.sleeping = !1) : e === "blink" ? this.blink() : e === "surprised" ? this.widen(o || Pe) : e === "waiting" ? (this.mode = "thinking", this.thinkingSince = a - Ie) : e === "sleepy" ? this.sleeping = !0 : e === "happy" ? this.happyUntil = a + (o || Fe) : (this.pose = Ue[e], this.poseUntil = a + (o || Be)), this.changed(), this.sheet ? n : e;
	}
	idle(e = Math.random(), t = Math.random()) {
		let n = this.now();
		if (this.mode !== "rest" || this.sleeping || this.dark || this.endsAt() !== 1e400) return null;
		let r = Je(n - this.restSince, e);
		if (!r) return null;
		if (r === "double-blink") this.blink();
		else {
			let [e, i] = Ye[r];
			this.pose = Ue[r], this.poseUntil = n + e + t * (i - e);
		}
		return this.changed(), r;
	}
	get lookEase() {
		return this.posed?.ease ?? Te;
	}
	get sheetFace() {
		return this.sheet && this.now() < this.sheetUntil ? this.sheet : null;
	}
	draws(e) {
		return e in Ue || [
			"rest",
			"blink",
			"surprised",
			"waiting",
			"sleepy",
			"happy"
		].includes(e);
	}
	endsAt() {
		let e = this.now(), t = [
			this.happyUntil,
			this.wideUntil,
			this.poseUntil,
			this.blinkUntil,
			this.sheetUntil
		].filter((t) => t > e);
		return t.length ? Math.min(...t) : 1e400;
	}
	get posed() {
		return this.pose && this.now() < this.poseUntil ? this.pose : null;
	}
	targetCode() {
		return this.mode === "speaking" ? this.visemes ? m(this.visemes, (this.now() - this.anchor) / 1e3) ?? 4 : 4 : this.posed?.mouth ?? 4;
	}
	get asleep() {
		return (this.dark || this.sleeping) && this.mode === "rest" && !this.posed && !this.sheetFace && this.now() >= this.happyUntil;
	}
	get targetEyeOpen() {
		return this.now() < this.blinkUntil || this.sleeping || this.asleep ? je : this.mode === "thinking" ? Me : 1;
	}
	get targetLid() {
		return this.now() < this.blinkUntil || this.asleep ? 1 : Math.max(this.sleeping ? ze : 0, this.posed?.lid ?? 0);
	}
	get waiting() {
		return this.mode === "thinking" && this.now() - this.thinkingSince >= Ie;
	}
	get targetLook() {
		let e = this.posed?.look;
		return e && this.mode !== "speaking" ? e : this.mode === "thinking" && !this.waiting ? Re : [0, 0];
	}
	get targetFrown() {
		return this.mode === "speaking" ? 0 : this.posed?.frown ?? 0;
	}
	get targetHappy() {
		return +(this.now() < this.happyUntil);
	}
	get targetEyeScale() {
		return this.now() < this.wideUntil ? Ne : 1;
	}
}, $e = class {
	canvas;
	controller;
	face;
	lips = f[4];
	eyeOpen = 1;
	eyeScale = 1;
	lid = 0;
	look = [0, 0];
	happy = 0;
	frown = 0;
	last = 0;
	start = performance.now();
	nextBlink = 0;
	nextIdle = 0;
	raf = 0;
	idleLife = !0;
	compact = !1;
	ctx;
	motion = matchMedia("(prefers-reduced-motion: reduce)");
	constructor(e, t, n) {
		this.canvas = e, this.controller = t, this.face = n, this.ctx = e.getContext("2d"), t.changed = () => this.sync(), this.scheduleBlink(performance.now()), this.scheduleIdle(performance.now()), new ResizeObserver(() => this.resize()).observe(e), document.addEventListener("visibilitychange", () => this.sync()), document.addEventListener(fe, () => this.draw()), this.motion.addEventListener("change", () => this.sync()), this.resize();
	}
	forceStill = !1;
	get still() {
		return this.forceStill || this.motion.matches;
	}
	sync() {
		let e = !document.hidden && (!this.still || this.controller.mode === "speaking");
		e && !this.raf ? (clearTimeout(this.wake), this.last = performance.now(), this.raf = requestAnimationFrame((e) => this.tick(e))) : !e && this.raf ? (cancelAnimationFrame(this.raf), this.raf = 0, this.draw()) : e || this.draw();
	}
	scheduleBlink(e) {
		this.nextBlink = e + Oe + Math.random() * 6e3;
	}
	scheduleIdle(e) {
		this.nextIdle = e + Ge[0] + Math.random() * (Ge[1] - Ge[0]);
	}
	tick(e) {
		this.raf = 0;
		let t = e - this.last;
		this.last = e;
		let n = this.controller;
		if (!this.still) {
			e >= this.nextBlink && (n.blink(), this.scheduleBlink(e)), e >= this.nextIdle && (this.idleLife && n.idle() === "double-blink" && (this.nextBlink = e + ke + 160), this.scheduleIdle(e)), this.lips = p(this.lips, f[n.targetCode()], B(t, we)), this.eyeOpen += (n.targetEyeOpen - this.eyeOpen) * B(t, Te), this.eyeScale += (n.targetEyeScale - this.eyeScale) * B(t, Te);
			let r = B(t, n.lookEase);
			this.lid += (n.targetLid - this.lid) * B(t, Ee);
			let [i, a] = n.targetLook;
			this.look = [this.look[0] + (i - this.look[0]) * r, this.look[1] + (a - this.look[1]) * r], this.happy += (n.targetHappy - this.happy) * B(t, De), this.frown += (n.targetFrown - this.frown) * B(t, De);
		}
		this.draw(), this.settled() ? this.sleepUntilBlink(e) : this.sync();
	}
	wake;
	lastSheet = null;
	sheetFor() {
		return this.face.eyes.options.expressive === !0 ? this.controller.sheetFace : null;
	}
	settled() {
		let e = this.controller;
		if (e.mode === "speaking" || xe(this.face, e.mode) || e.mode === "thinking") return !1;
		let [t, n] = e.targetLook, r = f[e.targetCode()], i = (e, t) => Math.abs(e - t) < .002;
		return this.sheetFor() === this.lastSheet && i(this.eyeOpen, e.targetEyeOpen) && i(this.eyeScale, e.targetEyeScale) && i(this.lid, e.targetLid) && i(this.happy, e.targetHappy) && i(this.frown, e.targetFrown) && i(this.look[0], t) && i(this.look[1], n) && this.lips.every(([e, t], n) => Math.abs(e - r[n][0]) < .05 && Math.abs(t - r[n][1]) < .05);
	}
	sleepUntilBlink(e) {
		clearTimeout(this.wake);
		let t = this.controller.asleep ? e + 80 : Math.min(this.nextBlink, this.idleLife ? this.nextIdle : 1e400, this.controller.endsAt());
		this.wake = setTimeout(() => this.sync(), Math.max(16, t - e));
	}
	frame() {
		let e = this.controller, t = e.targetCode(), n = t === 7 ? 0 : t, r = {
			mode: e.mode,
			viseme: n,
			compact: this.compact,
			palette: this.face.palette
		};
		this.lastSheet = this.sheetFor();
		let i = (performance.now() - this.start) / 1e3;
		if (this.still) return {
			...r,
			eyeOpen: e.targetEyeOpen,
			eyeScale: 1,
			lips: f[t],
			elapsed: 0,
			lid: e.asleep ? 1 : e.sleeping ? ze : 0,
			look: e.targetLook,
			glint: null,
			happy: e.targetHappy,
			frown: e.targetFrown,
			sheet: this.sheetFor(),
			asleep: e.asleep
		};
		let a = e.waiting ? -Math.PI / 2 + i / Le % 1 * Math.PI * 2 : null;
		return {
			...r,
			eyeOpen: this.eyeOpen,
			eyeScale: this.eyeScale,
			lips: this.lips,
			elapsed: i,
			lid: this.lid,
			look: this.look,
			glint: a,
			happy: this.happy,
			frown: this.frown,
			sheet: this.sheetFor(),
			asleep: e.asleep && this.lid > .9
		};
	}
	resize() {
		let e = devicePixelRatio || 1, t = this.canvas.clientWidth, n = this.canvas.clientHeight;
		this.canvas.width = Math.max(1, Math.round(t * e)), this.canvas.height = Math.max(1, Math.round(n * e)), this.draw();
	}
	draw() {
		let { ctx: e, canvas: t } = this;
		if (e.setTransform(1, 0, 0, 1, 0, 0), e.clearRect(0, 0, t.width, t.height), this.compact) {
			let { centre: n, radius: r } = this.face.badge, i = Math.min(t.width, t.height) / (2 * r);
			e.setTransform(i, 0, 0, i, t.width / 2 - n[0] * i, t.height / 2 - n[1] * i), e.fillStyle = Ze, e.fill(ye(this.face));
		} else {
			let n = this.face.box, r = Math.min(t.width / n.w, t.height / n.h);
			e.setTransform(r, 0, 0, r, t.width / 2 - (n.x + n.w / 2) * r, t.height / 2 - (n.y + n.h / 2) * r);
		}
		L(e, this.face, this.frame());
	}
}, et = {
	visage: { manifest: {
		format: "ovos-face/1",
		name: "visage",
		title: "Visage",
		author: "Oscillate Labs (ovos-gui-visage)",
		license: "Apache-2.0",
		eyes: "lens",
		mouth: "outline",
		layout: { full: {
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
		} },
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
		}
	} },
	emkay: { manifest: {
		format: "ovos-face/1",
		name: "emkay",
		title: "Emkay",
		author: "Andreas Lorensen (emkay.ai)",
		license: "Apache-2.0",
		eyes: {
			style: "lens",
			expressive: !0
		},
		mouth: {
			style: "outline",
			stroke: 21,
			lift: 13
		},
		layout: { full: {
			eyes: [{
				x: 127.5,
				y: 252.5,
				r: 87.193
			}, {
				x: 352.5,
				y: 252.5,
				r: 87.193
			}],
			mouth: {
				x: 240,
				y: 461.25,
				w: 312.5
			}
		} },
		box: {
			x: 0,
			y: 130,
			w: 480,
			h: 470
		},
		badge: {
			shape: "rounded",
			centre: [240, 310],
			radius: 320,
			corner: 120
		}
	} },
	mark1: { load: () => import("./mark1-DXF_fFfh.js") },
	...Object.fromEntries([
		"scanner",
		"robot",
		"retro",
		"hybrid",
		"camera",
		"pod",
		"led",
		"orbit",
		"buddy"
	].map((e) => [e, { load: () => import("./visage-styles-DGs9OTHi.js").then((t) => ({ default: t.PRESETS[e] })) }]))
}, tt = Object.keys(et);
function nt(e) {
	let t = et[e];
	return t && "manifest" in t ? I(t.manifest) : null;
}
var rt = /* @__PURE__ */ new Set();
function it(e, t) {
	let n = e.default;
	if (!n || typeof n.register != "function" || !n.manifest) throw new P(`${t} is not a face pack`);
	return rt.has(t) || (n.register(N), rt.add(t)), I(n.manifest, t);
}
async function at(e, t = {}) {
	let n = et[e];
	if (n) return "manifest" in n ? I(n.manifest) : it(await n.load(), `bundled:${e}`);
	let r;
	try {
		r = new URL(e, t.base ?? location.href);
	} catch {
		throw new P(`no face called ${e}`);
	}
	if (!/^https?:$/.test(r.protocol)) throw new P("a face pack must come over http(s)");
	if (/\.json$/.test(r.pathname)) {
		let e = await fetch(r);
		if (!e.ok) throw new P(`${r} answered ${e.status}`);
		return I(await e.json(), r.href);
	}
	if (/\.m?js$/.test(r.pathname)) {
		if (![location.origin, ...t.trustedOrigins ?? []].includes(r.origin)) throw new P(`code packs from ${r.origin} are not trusted here`);
		return it(await import(
			/* @vite-ignore */
			r.href
), r.href);
	}
	throw new P(`no face called ${e}`);
}
// src/skills.ts
var V = (e) => e == null ? "" : String(e), H = (e) => e == null || e === "" || e === "None", ot = "–";
function U(e) {
	if (H(e)) return null;
	if (typeof e == "number") return Number.isFinite(e) ? e : null;
	let t = String(e).trim(), n = Number(/^-?\d+,\d+$/.test(t) ? t.replace(",", ".") : t);
	return Number.isFinite(n) ? n : null;
}
var st = (e) => U(e) === null ? ot : `${Math.round(U(e))}°`, ct = (e) => U(e) === null ? ot : `${Math.round(U(e))}%`, lt = [
	"☀️",
	"🌙",
	"🌤️",
	"🌤️",
	"☁️",
	"☁️",
	"⛅",
	"⛅",
	"🌦️",
	"🌦️",
	"🌧️",
	"🌧️",
	"⛈️",
	"⛈️",
	"🌨️",
	"❄️",
	"🌫️",
	"🌫️"
], ut = (e) => {
	let t = U(e);
	return t !== null && t >= 0 && t < lt.length ? lt[Math.trunc(t)] : "☁️";
}, dt = (e) => J("span", {
	class: "icon",
	"aria-hidden": "true"
}, ut(e)), W = (e, t) => J("li", {}, J("strong", {}, e), J("span", {}, t)), ft = (e) => !H(e.weatherLocation) && J("p", { class: "muted" }, V(e.weatherLocation));
function pt(e) {
	let t = V(e.time_string).trim(), n = V(e.ampm_string).trim(), r = !n && /^(.*?)\s*([AaPp][Mm])$/.exec(t);
	return r ? {
		time: r[1],
		ampm: r[2].toUpperCase()
	} : {
		time: t,
		ampm: n
	};
}
function mt(e) {
	return (t) => {
		let n = e ? [
			W(st(t.lowTemperature), "low"),
			W(ct(t.chanceOfPrecipitation), "rain"),
			W(ct(t.humidity), "humidity")
		] : [
			W(st(t.highTemperature), "high"),
			W(st(t.lowTemperature), "low"),
			W(ct(t.chanceOfPrecipitation), "rain")
		], r = U(t.windSpeed);
		return Z("weather skill", J("h1", {}, V(e ? t.weatherDate : t.currentTimezone)), ft(t), J("div", { class: "now" }, dt(t.weatherCode), J("span", { class: "big" }, st(e ? t.highTemperature : t.currentTemperature))), J("ul", { class: "chips" }, ...n), r !== null && J("p", { class: "muted" }, [!e && !H(t.humidity) ? `humidity ${ct(t.humidity)}` : "", `wind ${Math.round(r)}`].filter(Boolean).join(" · ")));
	};
}
function ht(e) {
	return (t) => {
		let n = e ? t.hourlyForecast : t.forecast, r = n && typeof n == "object" ? n[e ? "hours" : "all"] : void 0, i = (Array.isArray(r) ? r : []).filter((e) => !!e && typeof e == "object");
		return Z("weather skill", e && !H(t.currentTimezone) && J("h1", {}, V(t.currentTimezone)), ft(t), J("ul", { class: "forecast" }, ...i.map((t) => J("li", {}, J("span", { class: "label" }, V(e ? t.time : t.date)), dt(t.weatherCondition), J("strong", {}, st(e ? t.temperature : t.highTemperature)), J("span", { class: "muted" }, e ? ct(t.precipitation) : st(t.lowTemperature))))));
	};
}
function gt(e) {
	let t = /^(?:(\d+)\s+days?,\s*)?(\d+(?::\d+){0,2})$/.exec(V(e).trim());
	if (!t) return null;
	let n = [
		0,
		0,
		0,
		...t[2].split(":").map(Number)
	].slice(-3);
	return Number(t[1] ?? 0) * 86400 + n[0] * 3600 + n[1] * 60 + n[2];
}
function _t(e) {
	return e.addEventListener("error", () => e.replaceWith(J("div", { class: "cover" }, "♪")), { once: !0 }), e;
}
function G(e) {
	let t = Math.max(0, Math.round(e / 1e3)), n = [
		Math.floor(t / 3600),
		Math.floor(t % 3600 / 60),
		t % 60
	];
	return n[0] ? `${n[0]}:${String(n[1]).padStart(2, "0")}:${String(n[2]).padStart(2, "0")}` : `${n[1]}:${String(n[2]).padStart(2, "0")}`;
}
var vt = (e) => {
	let t = (t) => {
		let n = e.closest(".page");
		n && (n.dataset.hold = t ? "1" : "");
	};
	e.addEventListener("pointerdown", () => t(!0)), e.addEventListener("pointerup", () => t(!1)), e.addEventListener("pointercancel", () => t(!1)), e.addEventListener("change", () => t(!1));
}, yt = {
	shuffle: "<path d=\"M3 7h3.5c2 0 3 1 4.2 3l2.6 4c1.2 2 2.2 3 4.2 3H21M3 17h3.5c2 0 3-1 4-2.5M13.5 9.5c1-1.5 2-2.5 4-2.5H21M18 4l3 3-3 3M18 14l3 3-3 3\"/>",
	repeat: "<path d=\"M4 11V9a2 2 0 0 1 2-2h13M16 4l3 3-3 3M20 13v2a2 2 0 0 1-2 2H5M8 20l-3-3 3-3\"/>",
	quiet: "<path d=\"M4 9h4l5-4v14l-5-4H4z\"/>",
	loud: "<path d=\"M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11\"/>"
}, bt = (e, t = "") => {
	let n = J("span", {
		class: "icon",
		"aria-hidden": "true"
	});
	return n.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${yt[e]}</svg>${t ? `<b>${t}</b>` : ""}`, n;
}, xt = (e, t) => {
	let n = {
		send: t.send,
		fault: () => {}
	}, r = X(e.image, n), i = V(e.status).toLowerCase() === "playing", a = Number(e.length ?? e.duration) || 0, o = Math.min(a, Number(e.position) || 0), s = (e, n, r, i = "flat", a = {}) => J("button", {
		class: i,
		"aria-label": e,
		title: e,
		onclick: () => t.send(r, a)
	}, n), c = !1;
	if (a > 0) {
		let e = J("span", { class: "time" }, G(o)), n = J("input", {
			type: "range",
			min: "0",
			max: String(a),
			step: "1000",
			value: String(o),
			"aria-label": "Position"
		});
		n.style.setProperty("--done", `${o / a * 100}%`), vt(n), n.addEventListener("input", () => {
			e.textContent = G(Number(n.value)), n.style.setProperty("--done", `${Number(n.value) / a * 100}%`);
		}), n.addEventListener("change", () => t.send("seek", { seekValue: Number(n.value) })), c = J("div", { class: "seek" }, e, n, J("span", { class: "time" }, G(a)));
	}
	let l = V(e.loopStatus) || "None", u = e.shuffleStatus === !0, d = J("div", { class: "toggles" }, J("button", {
		class: `flat toggle${u ? " on" : ""}`,
		"aria-pressed": String(u),
		"aria-label": "Shuffle",
		title: "Shuffle",
		onclick: () => t.send("shuffle.toggle")
	}, bt("shuffle")), J("button", {
		class: `flat toggle${l === "None" ? "" : " on"}`,
		"aria-pressed": String(l !== "None"),
		"aria-label": `Repeat: ${l}`,
		title: `Repeat: ${l}`,
		onclick: () => t.send("repeat.toggle")
	}, bt("repeat", l === "Track" ? "1" : ""))), f = !1;
	if (typeof e.volume == "number") {
		let n = J("input", {
			type: "range",
			min: "0",
			max: "100",
			step: "5",
			value: String(Math.round(e.volume * 100)),
			"aria-label": "Volume"
		});
		n.style.setProperty("--done", `${Math.round(e.volume * 100)}%`), vt(n), n.addEventListener("input", () => n.style.setProperty("--done", `${n.value}%`)), n.addEventListener("change", () => t.send("volume.set", { percent: Number(n.value) / 100 })), f = J("div", { class: "volume" }, bt("quiet"), n, bt("loud"));
	}
	let p = (Array.isArray(e.playlist) ? e.playlist : []).filter((e) => !!e && typeof e == "object"), ee = Number(e.playlistPosition ?? -1), m = p.length > 1 && J("ol", {
		class: "queue",
		"aria-label": "Queue"
	}, ...p.slice(0, 50).map((e, n) => J("li", {
		class: n === ee ? "current" : "",
		role: "button",
		tabindex: "0",
		onclick: () => t.send("play", {
			media: e,
			playlist: p
		})
	}, J("span", { class: "n" }, String(n + 1)), J("span", { class: "what" }, J("strong", {}, V(e.title) || "…"), !H(e.artist) && J("small", {}, V(e.artist)))))), h = r && J("div", {
		class: "backdrop",
		"aria-hidden": "true"
	});
	return h && (h.style.backgroundImage = `url("${r.replace(/"/g, "%22")}")`), Z("player", h, J("div", { class: "now" }, r ? _t(J("img", {
		src: r,
		alt: ""
	})) : J("div", { class: "cover" }, "♪"), J("div", { class: "what" }, J("h1", {}, V(e.title) || "Playing"), !H(e.artist) && J("p", {}, V(e.artist)))), c, J("div", { class: "transport" }, s("Previous", "⏮", "previous", e.canPrev === !1 ? "flat dim" : "flat"), s(i ? "Pause" : "Play", i ? "❚❚" : "▶", i ? "pause" : "resume", "round"), s("Next", "⏭", "next", e.canNext === !1 ? "flat dim" : "flat")), J("div", { class: "more" }, d, f), m);
};
function St(e, t) {
	Ot[e] = t;
}
var Ct = (e) => ({
	alarmIndex: e.alarmIndex,
	alarmContext: "overview",
	alarmName: e.alarmName
}), wt = (e) => V(e).replace(/\.openvoiceos$/, "").replace(/\.[a-z0-9_-]+$/, "").replace(/^(ovos-skill-|skill-ovos-|skill-)/, "").replace(/[-_]+/g, " ").trim(), Tt = (e) => {
	let t = e && typeof e == "object" ? e.data : void 0;
	return (Array.isArray(t) ? t : []).filter((e) => !!e && typeof e == "object");
};
function Et(e, t, n, r) {
	let i = {
		send: r.send,
		fault: () => {}
	}, a = X(e.image, i) ?? X(e.source, i), o = U(e.duration) ? `${Math.floor(U(e.duration) / 6e4)}:${String(Math.floor(U(e.duration) / 1e3 % 60)).padStart(2, "0")}` : "";
	return J("li", {
		class: `${t && e.uri === t ? "current" : ""}`,
		role: "button",
		tabindex: "0",
		onclick: () => r.send(n, { playlistData: e })
	}, a ? _t(J("img", {
		src: a,
		alt: ""
	})) : J("div", { class: "cover small" }, "♪"), J("div", {}, J("strong", {}, V(e.track) || "Untitled"), J("span", {}, [wt(e.album), o].filter(Boolean).join(" · "))));
}
var Dt = (e, t) => {
	let n = Tt(e.playlistModel), r = new Set(n.map((e) => e.uri)), i = Tt(e.searchModel).filter((e) => !r.has(e.uri)), a = V(e.uri);
	return Z("list ocp", J("h1", {}, n.length ? "Playlist" : "Search results"), J("ul", {}, ...n.map((e) => Et(e, a, "playlist.play", t)), ...n.length && i.length ? [J("li", { class: "section" }, "Search results")] : [], ...i.map((e) => Et(e, a, "search.play", t))));
}, Ot = {
	"ovos-skill-date-time.openvoiceos/time": (e) => {
		let { time: t, ampm: n } = pt(e);
		return Z("clock", J("time", { class: "big" }, t), n && J("p", { class: "ampm" }, n), J("p", {}, V(e.date_string)));
	},
	"ovos-skill-date-time.openvoiceos/date": (e) => Z("clock", J("p", { class: "weekday" }, V(e.weekday_string).replace(/^./, (e) => e.toUpperCase())), J("span", { class: "big" }, V(e.daymonth_string ?? e.date_string)), J("p", { class: "muted" }, V(e.year_string)), !H(e.location_string) && J("p", { class: "muted" }, V(e.location_string))),
	"ovos-skill-weather.openvoiceos/CurrentWeather": mt(!1),
	"ovos-skill-weather.openvoiceos/SingleDay": mt(!0),
	"ovos-skill-weather.openvoiceos/DailyForecast": ht(!1),
	"ovos-skill-weather.openvoiceos/HourlyForecast": ht(!0),
	"ovos-skill-weather.openvoiceos/SunriseSunset": (e) => Z("weather skill", J("h1", {}, V(e.currentTimezone)), ft(e), J("ul", { class: "chips" }, W(H(e.sunrise) ? ot : V(e.sunrise), "sunrise 🌅"), W(H(e.sunset) ? ot : V(e.sunset), "sunset 🌇"))),
	"ovos-skill-alerts.openvoiceos/Timer": (e, t) => {
		let n = e.activeTimers, r = (Array.isArray(n?.timers) ? n.timers : []).filter((e) => e && typeof e == "object"), i = Date.now();
		return Z("timer", ...r.map((e) => {
			let n = J("time", { class: r.length > 1 ? "mid" : "big" }), a = gt(e.timeDelta);
			return J("div", { class: `alert${e.expired === !0 ? " done" : ""}` }, J("h1", {}, V(e.timerName) || "Timer"), Yt(n, () => {
				if (e.expired === !0 || a === null) return void (n.textContent = V(e.timeDelta) || "Time's up");
				let t = Math.max(0, a - Math.floor((Date.now() - i) / 1e3)), r = Math.floor(t / 3600), o = Math.floor(t % 3600 / 60), s = t % 60;
				n.textContent = `${r ? `${r}:${String(o).padStart(2, "0")}` : o}:${String(s).padStart(2, "0")}`;
			}), J("button", {
				class: "flat",
				"aria-label": e.expired === !0 ? "Stop" : "Cancel",
				onclick: () => t.send("ovos.alerts.cancel_timer", { timer: e })
			}, e.expired === !0 ? "■" : "✕"));
		}));
	},
	"ovos-skill-alerts.openvoiceos/AlarmsOverviewCard": (e, t) => {
		let n = (Array.isArray(e.activeAlarms) ? e.activeAlarms : []).filter((e) => e && typeof e == "object");
		return Z("list alarms", J("h1", {}, "Alarms"), J("ul", {}, ...n.map((e) => J("li", { class: e.alarmExpired === !0 ? "done" : "" }, J("div", {}, J("strong", {}, `${V(e.alarmTime)} ${V(e.alarmAmPm)}`.trim()), J("span", {}, [V(e.alarmName) || "Alarm", V(e.alarmRepeatStr)].filter(Boolean).join(" · "))), e.alarmExpired === !0 && J("button", {
			class: "flat",
			"aria-label": "Snooze",
			onclick: () => t.send("ovos.alerts.snooze_alarm", Ct(e))
		}, "💤"), J("button", {
			class: "flat",
			"aria-label": "Cancel",
			onclick: () => t.send("ovos.alerts.cancel_alarm", Ct(e))
		}, "✕")))));
	},
	"ovos-skill-alerts.openvoiceos/ListView": (e) => {
		let t = Array.isArray(e.items) ? e.items : [];
		return Z("list", !H(e.header) && J("h1", {}, V(e.header)), J("ul", {}, ...t.map((e) => e && typeof e == "object" ? J("li", {}, J("div", {}, J("strong", {}, V(e.main)), !H(e.secondary) && J("span", {}, V(e.secondary)))) : J("li", {}, J("div", {}, J("strong", {}, V(e)))))));
	},
	"ovos.common_play/PlayerLoader": xt,
	"ovos.common_play/OVOSSyncPlayer": xt,
	"ovos.common_play/SuggestionsView": Dt,
	"ovos.common_play/PlaylistView": (e, t) => Dt({
		...e,
		playlistModel: e.playlistModel ?? { data: Array.isArray(e.playlist) ? e.playlist : [] }
	}, t),
	"ovos.common_play/Home": (e, t) => {
		let n = (Array.isArray(e.skillCards) ? e.skillCards : []).filter((e) => !!e && typeof e == "object");
		if (n.length) return Z("grid ocp", J("h1", {}, "Media"), J("div", { class: "tiles" }, ...n.slice(0, 6).map((e) => {
			let n = X(e.image, {
				send: t.send,
				fault: () => {}
			});
			return J("figure", {}, n ? J("img", {
				src: n,
				alt: ""
			}) : J("div", { class: "plain" }), J("figcaption", {}, V(e.title) || wt(e.skill_id)));
		})));
		let r = V(e.uri);
		return Z("list ocp", J("h1", {}, "Recent"), J("ul", {}, ...Tt(e.playlistModel).map((e) => Et(e, r, "playlist.play", t))));
	},
	"ovos.common_play/busy": () => Z("loading", J("div", {
		class: "spinner",
		"aria-hidden": "true"
	}), J("p", {}, "Looking for something to play…"))
}, kt = "ovos-page/1";
function At(e, t) {
	let n = e.trim();
	if (n === ".") return t[0];
	let r = n.replace(/^\./, "").split(".");
	for (let e of t) {
		let t = e;
		for (let e of r) t = typeof t == "object" && t ? t[e] : void 0;
		if (t !== void 0) return t;
		if (n.startsWith(".")) return;
	}
}
var jt = /^\s*\{\{([^}]+)\}\}\s*$/;
function K(e, t) {
	if (typeof e != "string") return e;
	let n = jt.exec(e);
	return n ? At(n[1], t) : e.replace(/\{\{([^}]+)\}\}/g, (e, n) => {
		let r = At(n, t);
		return r == null || r === "None" ? "" : typeof r == "object" ? JSON.stringify(r) : String(r);
	});
}
var q = (e, t) => {
	let n = K(e, t);
	return n == null || n === "None" ? "" : String(n);
}, Mt = (e) => !(e == null || e === "" || e === !1 || e === 0 || e === "None" || Array.isArray(e) && !e.length), Nt = (e, t, n) => Array.isArray(e.children) ? e.children.map((e) => Ft(e, t, n)) : [], Pt = {
	heading: (e, t) => J("h1", {}, q(e.text, t)),
	text: (e, t) => J("p", { class: `body${e.muted ? " muted" : ""}${e.size === "large" ? " large" : ""}` }, q(e.text, t)),
	big: (e, t) => J("span", { class: "big" }, q(e.text, t)),
	image: (e, t, n) => {
		let r = X(K(e.src, t), n, "src");
		return r ? J("img", {
			src: r,
			alt: q(e.alt ?? "", t),
			style: `object-fit:${e.fit === "cover" ? "cover" : "contain"}`
		}) : null;
	},
	row: (e, t, n) => J("div", { class: "p-row" }, ...Nt(e, t, n)),
	column: (e, t, n) => J("div", { class: "p-column" }, ...Nt(e, t, n)),
	chips: (e, t) => J("ul", { class: "chips" }, ...(Array.isArray(e.items) ? e.items : []).map((e) => J("li", {}, J("strong", {}, q(e.value, t)), J("span", {}, q(e.label, t))))),
	list: (e, t, n) => {
		let r = K(e.each, t), i = Array.isArray(r) ? r : [], a = e.item ?? {};
		return J("ul", { class: e.style === "tiles" ? "forecast" : e.style === "grid" ? "p-grid" : "p-list" }, ...i.map((e) => {
			let r = [e, ...t], i = a.image === void 0 ? void 0 : X(K(a.image, r), n, "image"), o = a.on !== void 0 && Mt(K(a.on, r)), s = o ? { class: "on" } : {};
			if (a.event !== void 0) {
				let e = a.data ?? {}, t = Object.fromEntries(Object.entries(e).map(([e, t]) => [e, K(t, r)])), i = () => n.send(String(a.event), t);
				Object.assign(s, {
					role: "button",
					tabindex: "0",
					class: `tap${o ? " on" : ""}`,
					onclick: i,
					onkeydown: (e) => {
						let t = e.key;
						(t === "Enter" || t === " ") && (e.preventDefault(), i());
					}
				}), a.on !== void 0 && (s["aria-pressed"] = String(o));
			}
			return J("li", s, i && J("img", {
				src: i,
				alt: ""
			}), a.label !== void 0 && J("span", { class: "label" }, q(a.label, r)), J("strong", {}, q(a.title, r)), a.subtitle !== void 0 && J("span", { class: "muted" }, q(a.subtitle, r)));
		}));
	},
	button: (e, t, n) => {
		let r = e.data ?? {}, i = Object.fromEntries(Object.entries(r).map(([e, n]) => [e, K(n, t)]));
		return J("button", { onclick: () => n.send(String(e.event ?? "button"), i) }, q(e.label, t));
	},
	buttons: (e, t, n) => J("div", { class: "answers" }, ...Nt(e, t, n)),
	spacer: () => J("div", { class: "p-spacer" })
};
function Ft(e, t, n) {
	if (!e || typeof e != "object" || e.if !== void 0 && !Mt(K(e.if, t))) return "";
	let r = Pt[e.type];
	return r ? r(e, t, n) ?? "" : (n.fault(`a page block of type ${String(e.type)} is not known; left out`), "");
}
function It(e) {
	let t = e;
	if (!t || t.format !== "ovos-page/1") throw Error(`a page must say format ${kt}`);
	if (!Array.isArray(t.children)) throw Error("a page needs children");
	return t;
}
function Lt(e, t, n) {
	return Z(`p ${e.align === "top" ? "p-top" : "p-center"}`, ...e.children.map((e) => Ft(e, [t], n)));
}
var Rt = (e) => (t, n) => Lt(e, t, n);
function zt(e) {
	return async (t, n) => {
		let r = e.replace("{skill}", encodeURIComponent(t)).replace("{page}", encodeURIComponent(n));
		if (!/^https?:/.test(new URL(r, location.href).protocol)) throw Error("pages come over http(s)");
		let i = await fetch(r);
		if (i.status === 404) return null;
		if (!i.ok) throw Error(`${r} answered ${i.status}`);
		return i.json();
	};
}
// src/templates.ts
function J(e, t = {}, ...n) {
	let r = document.createElement(e);
	for (let [e, n] of Object.entries(t)) typeof n == "function" ? r.addEventListener(e.slice(2).toLowerCase(), n) : n === !0 ? r.setAttribute(e, "") : n !== !1 && r.setAttribute(e, n);
	for (let e of n) e && r.append(e);
	return r;
}
var Y = (e, t, n, r = !1) => {
	let i = e[t];
	if (i == null) r && n.fault(`${t} is missing`);
	else {
		if (typeof i == "string") return i;
		if (typeof i == "number" || typeof i == "boolean") return n.fault(`${t} should be a string`), String(i);
		n.fault(`${t} should be a string`);
	}
};
function X(e, t, n = "image") {
	if (e != null && e !== "") {
		if (typeof e == "string" && (/^https?:\/\//.test(e) || e.startsWith("data:image/"))) return e;
		t.fault(`${n} must be an http(s) URL or a data:image/ URI`);
	}
}
var Bt = (e, t, n) => {
	let r = e[t];
	return r == null ? [] : Array.isArray(r) ? r.filter((e) => typeof e == "object" && !!e) : (n.fault(`${t} should be a list`), []);
}, Vt = (e, t) => {
	let n = Y(e, "title", t);
	return n ? J("h1", {}, n) : null;
}, Ht = {
	tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
	credit: "© OpenStreetMap contributors"
};
function Ut(e, t = Ht.credit) {
	Ht.tiles = e, Ht.credit = t;
}
function Wt(e, t, n) {
	let r = 256 * 2 ** n, i = Math.sin(Math.max(-85.0511, Math.min(85.0511, e)) * Math.PI / 180);
	return [(t + 180) / 360 * r, (.5 - Math.log((1 + i) / (1 - i)) / (4 * Math.PI)) * r];
}
function Gt(e, t, n) {
	let r = Math.max(2, Math.min(18, Math.round(n))), i = J("div", {
		class: "tiles",
		"aria-hidden": "true"
	}), a = () => {
		let [n, a] = Wt(e, t, r), o = Math.floor(n / 256), s = Math.floor(a / 256), c = 2 ** r, l = [];
		for (let e = -3; e <= 3; e++) for (let t = -4; t <= 4; t++) {
			let i = ((o + t) % c + c) % c, u = s + e;
			if (u < 0 || u >= c) continue;
			let d = J("img", {
				src: Ht.tiles.replace("{z}", String(r)).replace("{x}", String(i)).replace("{y}", String(u)),
				alt: "",
				draggable: "false",
				loading: "lazy"
			});
			d.style.left = `${(o + t) * 256 - n}px`, d.style.top = `${u * 256 - a}px`, d.addEventListener("error", () => d.remove(), { once: !0 }), l.push(d);
		}
		i.replaceChildren(...l);
	};
	a();
	let o = (e) => () => {
		r = Math.max(2, Math.min(18, r + e)), a();
	};
	return J("div", {
		class: "map-view",
		"data-noswipe": ""
	}, i, J("div", {
		class: "pin",
		"aria-hidden": "true"
	}), J("div", { class: "zoom" }, J("button", {
		"aria-label": "Zoom in",
		onclick: o(1)
	}, "+"), J("button", {
		"aria-label": "Zoom out",
		onclick: o(-1)
	}, "−")), J("small", { class: "credit" }, Ht.credit));
}
var Kt = (e, t) => J("div", { class: "bubble ask" }, e && J("h1", { class: e.length <= 70 ? "q short" : "q" }, e), t);
function qt(e) {
	let t = /^data:image\/svg\+xml(;base64)?,(.*)$/s.exec(e);
	if (!t) return "";
	let n;
	try {
		n = t[1] ? new TextDecoder().decode(Uint8Array.from(atob(t[2]), (e) => e.charCodeAt(0))) : decodeURIComponent(t[2]);
	} catch {
		return "";
	}
	let r = [...n.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((e) => e[1].replace(/<[^>]*>/g, "")), i = document.createElement("textarea");
	return i.innerHTML = r.join(" ").slice(0, 2e4), i.value;
}
var Z = (e, ...t) => J("section", { class: `page ${e}` }, ...t), Jt = (e) => e.toLocaleTimeString([], {
	hour: "2-digit",
	minute: "2-digit"
});
function Yt(e, t) {
	t();
	let n = setInterval(() => e.isConnected ? t() : clearInterval(n), 1e3);
	return e;
}
function Xt(e) {
	let t = Math.max(0, Math.round(e));
	return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
var Zt = {
	SYSTEM_loading: (e, t) => Z("loading", J("div", {
		class: "spinner",
		"aria-hidden": "true"
	}), J("p", {}, Y(e, "label", t) ?? "Loading…")),
	SYSTEM_status: (e, t) => {
		let n = e.success !== !1 && e.status !== !1;
		return Z("status", J("div", {
			class: `mark ${n ? "ok" : "bad"}`,
			"aria-hidden": "true"
		}, n ? "✓" : "✕"), J("p", {}, Y(e, "label", t) ?? ""));
	},
	SYSTEM_error: (e, t) => Z("error", J("div", {
		class: "mark bad",
		"aria-hidden": "true"
	}, "!"), J("h1", {}, Y(e, "label", t, !0) ?? "Something went wrong"), Y(e, "detail", t) && J("p", {}, Y(e, "detail", t))),
	SYSTEM_text: (e, t) => Z("text", Vt(e, t), J("p", { class: "body" }, Y(e, "text", t, !0) ?? "")),
	SYSTEM_image: (e, t) => {
		let n = X(e.image, t);
		!n && e.image === void 0 && t.fault("image is missing");
		let r = Y(e, "fill", t) ?? "PreserveAspectFit", i = /Crop/.test(r) ? "cover" : r === "Stretch" ? "fill" : "contain", a = Y(e, "background_color", t), o = Z("image", Vt(e, t), n ? J("img", {
			src: n,
			alt: Y(e, "caption", t) ?? "",
			style: `object-fit:${i}`
		}) : J("p", { class: "muted" }, "Image unavailable"), Y(e, "caption", t) && J("p", { class: "caption" }, Y(e, "caption", t)));
		return a && /^(#[0-9a-f]{3,8}|[a-z]+|rgba?\([^;{}]*\))$/i.test(a.trim()) && (o.style.background = a.trim()), n && (o.dataset.says = qt(n)), o;
	},
	SYSTEM_list: (e, t) => Z("list", Vt(e, t), J("ul", {}, ...Bt(e, "items", t).map((e) => {
		let n = X(e.image, t), r = Y(e, "title", t, !0), i = Y(e, "subtitle", t);
		return J("li", {}, n && J("img", {
			src: n,
			alt: ""
		}), J("div", {}, J("strong", {}, r ?? i ?? ""), r && i && J("span", {}, i)));
	}))),
	SYSTEM_grid: (e, t) => Z("grid", Vt(e, t), J("div", { class: "tiles" }, ...Bt(e, "items", t).map((e) => {
		let n = X(e.image, t);
		return n || t.fault("a grid item has no usable image"), J("figure", {}, n ? J("img", {
			src: n,
			alt: ""
		}) : J("div", { class: "plain" }), Y(e, "title", t) && J("figcaption", {}, Y(e, "title", t)));
	}))),
	SYSTEM_table: (e, t) => {
		let n = Array.isArray(e.columns) ? e.columns.map(String) : (t.fault("columns is missing"), []), r = Array.isArray(e.rows) ? e.rows : (t.fault("rows is missing"), []), i = (e) => n.length ? Array.from({ length: n.length }, (t, n) => e[n] ?? "") : e;
		return Z("table", Vt(e, t), J("div", { class: "scroll" }, J("table", {}, n.length ? J("thead", {}, J("tr", {}, ...n.map((e) => J("th", { scope: "col" }, e)))) : null, J("tbody", {}, ...r.length ? r.map((e) => J("tr", {}, ...i(Array.isArray(e) ? e : [e]).map((e) => J("td", {}, String(e))))) : [J("tr", {}, J("td", {}, "No rows"))]))));
	},
	SYSTEM_html: (e, t) => Z("frame", J("iframe", {
		sandbox: "allow-scripts",
		srcdoc: Y(e, "html", t, !0) ?? "",
		title: "Skill page"
	})),
	SYSTEM_url: (e, t) => {
		let n = Y(e, "url", t, !0) ?? "";
		return Z("frame", /^https?:\/\//.test(n) ? J("iframe", {
			sandbox: "allow-scripts allow-same-origin",
			src: n,
			title: "Web page"
		}) : J("p", { class: "muted" }, "Page unavailable"));
	},
	SYSTEM_clock: () => {
		let e = J("time", { class: "big" });
		return Z("clock", Yt(e, () => e.textContent = Jt(/* @__PURE__ */ new Date())));
	},
	SYSTEM_timer: (e, t) => {
		let n = typeof e.end_time == "number" ? e.end_time : (t.fault("end_time is missing"), NaN), r = e.count_up === !0, i = J("time", { class: "big" });
		return Z("timer", Y(e, "label", t) && J("h1", {}, Y(e, "label", t)), Yt(i, () => {
			if (Number.isNaN(n)) return void (i.textContent = "--:--");
			let e = n - Date.now() / 1e3;
			i.textContent = r ? Xt(Math.max(0, -e)) : e > 0 ? Xt(e) : `Time's up +${Xt(-e)}`;
		}));
	},
	SYSTEM_weather: (e, t) => {
		let n = e.current_temp;
		n === void 0 && t.fault("current_temp is missing");
		let r = X(e.icon, t, "icon"), i = Bt(e, "forecast", t).slice(0, 3);
		return Z("weather", Y(e, "location", t) && J("h1", {}, Y(e, "location", t)), J("div", { class: "now" }, r && J("img", {
			src: r,
			alt: ""
		}), J("span", { class: "big" }, n === void 0 ? "" : `${n}°`)), J("p", {}, Y(e, "condition", t, !0) ?? ""), (e.min_temp !== void 0 || e.max_temp !== void 0) && J("p", { class: "muted" }, `${e.min_temp ?? "–"}° / ${e.max_temp ?? "–"}°`), i.length > 0 && J("ul", { class: "forecast" }, ...i.map((e) => J("li", {}, J("strong", {}, typeof e.time == "number" ? (/* @__PURE__ */ new Date(e.time * 1e3)).toLocaleDateString([], { weekday: "short" }) : ""), `${e.min_temp ?? ""}°–${e.max_temp ?? ""}°`))));
	},
	SYSTEM_audio_player: (e, t) => {
		let n = X(e.image, t), r = e.playing === !0, i = [Y(e, "artist", t), Y(e, "album", t)].filter(Boolean).join(" · "), a = J("button", {
			class: "round",
			"aria-label": r ? "Pause" : "Play",
			onclick: () => t.send(r ? "ovos.common_play.pause" : "ovos.common_play.resume")
		}, r ? "❚❚" : "▶");
		return Z("player", n ? J("img", {
			src: n,
			alt: ""
		}) : J("div", { class: "cover" }), J("h1", {}, Y(e, "title", t, !0) ?? ""), i && J("p", {}, i), a);
	},
	SYSTEM_video_player: (e, t) => Z("player", J("div", { class: "cover" }, "▶"), J("h1", {}, Y(e, "title", t) ?? String(e.uri ?? "").split("/").pop() ?? ""), J("p", { class: "muted" }, "Video is not shown on this display.")),
	SYSTEM_media_player: (e, t) => Zt.SYSTEM_audio_player({
		title: e.media_title,
		artist: e.media_artist,
		album: e.media_album,
		image: e.media_image,
		playing: e.media_playback_state === "playing" || e.media_playback_state === 1
	}, t),
	SYSTEM_map: (e, t) => {
		let n = Number(e.latitude), r = Number(e.longitude), i = Math.abs(n) <= 90 && Math.abs(r) <= 180;
		i || t.fault("latitude or longitude out of range");
		let a = Y(e, "label", t) ?? "", o = J("p", { class: "muted" }, i ? `${n.toFixed(4)}, ${r.toFixed(4)}` : "Location unavailable");
		return !i || !Ht.tiles ? Z("map", J("div", {
			class: "mark",
			"aria-hidden": "true"
		}, "⌖"), J("h1", {}, a), o) : Z("map", Gt(n, r, Number(e.zoom) || 13), J("div", { class: "map-text" }, J("h1", {}, a), o));
	},
	SYSTEM_confirm: (e, t) => Z("confirm", Kt(Y(e, "question", t, !0) ?? "", J("div", { class: "answers" }, J("button", { onclick: () => t.send("confirm", { answer: !0 }) }, Y(e, "yes_label", t) ?? "Yes"), J("button", { onclick: () => t.send("confirm", { answer: !1 }) }, Y(e, "no_label", t) ?? "No")))),
	SYSTEM_select: (e, t) => Z("select", Kt(Y(e, "prompt", t, !0) ?? "", J("div", { class: "answers column" }, ...Bt(e, "items", t).filter((e) => {
		let n = typeof e.label == "string" && (typeof e.value == "string" || typeof e.value == "number");
		return n || t.fault("a select item needs a label and a string or number value"), n;
	}).map((e) => {
		let n = X(e.image, t);
		return J("button", { onclick: () => t.send("select", { value: e.value }) }, n && J("img", {
			src: n,
			alt: ""
		}), String(e.label));
	})))),
	SYSTEM_input: (e, t) => {
		let n = J("input", {
			type: e.secret === !0 ? "password" : "text",
			id: "answer",
			placeholder: Y(e, "placeholder", t) ?? "",
			autocomplete: "off"
		});
		return Z("input", J("form", { onsubmit: (e) => (e.preventDefault(), t.send("input", { text: n.value })) }, J("label", { for: "answer" }, Y(e, "prompt", t, !0) ?? ""), n, J("button", { type: "submit" }, "Send")));
	}
}, Qt = /* @__PURE__ */ new Set(["SYSTEM_face"]);
Zt.SYSTEM_animated_image = Zt.SYSTEM_image, Zt.SYSTEM_page = (e, t) => {
	try {
		return Lt(It(e.page), e, t);
	} catch (e) {
		return t.fault(`page: ${e.message}`), Z("text", J("p", { class: "muted" }, ""));
	}
};
function $t(e, t, n, r = "") {
	let i = Ot[`${r}/${e}`];
	if (i) return i(t, n);
	let a = Zt[e];
	return a ? a(t, n) : e.startsWith("SYSTEM_") ? null : en(t);
}
function en(e) {
	let t = {
		send: () => {},
		fault: () => {}
	}, n = (t) => typeof e[t] == "string" && e[t].trim() ? e[t] : void 0;
	if (typeof e.image == "string" && X(e.image, t)) return Zt.SYSTEM_image(e, t);
	let r = n("title") ?? n("header") ?? n("heading"), i = n("text") ?? n("body") ?? n("description") ?? n("caption") ?? n("label");
	return !r && !i ? null : Z("text", r && J("h1", {}, r), i && J("p", { class: "body" }, i));
}
var tn = 3e3, nn = 8e3, rn = 2.6, an = 70, on = 6e3, sn = class {
	mode;
	changed;
	now;
	el = J("section", {
		class: "page speech",
		"aria-live": "polite"
	});
	bubble = J("div", { class: "bubble" });
	queue = [];
	current = null;
	lines = 0;
	lastEnded = -1e400;
	timer;
	linger;
	startedAt = 0;
	duration = 0;
	open = !1;
	constructor(e, t, n = () => performance.now()) {
		this.mode = e, this.changed = t, this.now = n;
	}
	said(e) {
		let t = e.trim();
		t && this.mode !== "off" && this.queue.push(t);
	}
	started() {
		let e = this.queue.shift();
		if (e === void 0) return;
		let t = this.now() - this.lastEnded < tn;
		if (!this.open && !(this.mode === "always" || e.length >= 90 || t)) return;
		clearTimeout(this.linger), this.open || (this.open = !0, this.bubble.replaceChildren(), this.el.replaceChildren(this.bubble), this.lines = 0, this.changed()), this.finishCurrent();
		let n = J("p", { class: "line now" });
		this.bubble.append(n), this.lines++, this.current = {
			text: e,
			words: e.split(/\s+/),
			el: n,
			shown: 0
		}, this.size(), this.startedAt = this.now(), this.duration = this.current.words.length / rn * 1e3, clearTimeout(this.linger), this.linger = setTimeout(() => this.ended(), this.duration + on), clearInterval(this.timer), this.timer = setInterval(() => this.tick(), 80), this.tick();
	}
	timing(e) {
		if (!this.current || !Array.isArray(e) || !e.length) return;
		let t = e[e.length - 1], n = Array.isArray(t) ? Number(t[1]) : NaN;
		Number.isFinite(n) && n > 0 && (this.duration = n * 1e3), Number.isFinite(n) && n > 0 && (clearTimeout(this.linger), this.linger = setTimeout(() => this.ended(), this.duration + on));
	}
	ended() {
		this.finishCurrent(), this.lastEnded = this.now(), this.open && (clearTimeout(this.linger), this.linger = setTimeout(() => this.close(), nn));
	}
	close() {
		clearInterval(this.timer), clearTimeout(this.linger), this.current = null, this.queue = [], this.open && (this.open = !1, this.changed());
	}
	tick() {
		let e = this.current;
		if (!e) return;
		let t = this.duration > 0 ? Math.min(1, (this.now() - this.startedAt) / this.duration) : 1, n = Math.max(1, Math.ceil(t * e.words.length));
		n !== e.shown && (e.shown = n, e.el.textContent = e.words.slice(0, n).join(" "), this.el.scrollTop = this.el.scrollHeight), t >= 1 && this.finishCurrent();
	}
	size() {
		let e = [...this.bubble.children].filter((e) => !e.classList.contains("now")).map((e) => e.textContent ?? "").join(" ").length + (this.current?.text.length ?? 0);
		this.bubble.classList.toggle("short", e <= an);
	}
	finishCurrent() {
		let e = this.current;
		e && (clearInterval(this.timer), e.el.textContent = e.text, e.el.classList.remove("now"), this.current = null);
	}
}, cn = [
	"top-left",
	"top",
	"top-right",
	"bottom-left",
	"bottom",
	"bottom-right"
], ln = 8, un = class {
	display;
	places = /* @__PURE__ */ new Map();
	observer;
	constructor(e) {
		this.display = e;
		for (let t of cn) {
			let n = J("div", {
				class: `slot slot-${t}`,
				"data-slot": t
			});
			this.places.set(t, n), e.append(n);
		}
		this.observer = new ResizeObserver(() => this.measure());
		for (let e of this.places.values()) this.observer.observe(e);
	}
	slot(e) {
		let t = this.places.get(e);
		if (!t) throw Error(`no shell place ${e}`);
		return t;
	}
	place(e, t) {
		return this.slot(e).append(t), this.measure(), () => {
			t.remove(), this.measure();
		};
	}
	icon(e, t) {
		let n = /^(https?:|data:image\/|\/|\.\/)/.test(t.icon), r = J("button", {
			class: "shell-icon",
			"aria-label": t.label,
			title: t.label,
			onclick: () => t.onClick()
		}, n ? J("img", {
			src: t.icon,
			alt: ""
		}) : J("span", { "aria-hidden": "true" }, t.icon));
		return r.classList.toggle("badged", !!t.badge), {
			el: r,
			remove: this.place(e, r),
			setBadge: (e) => r.classList.toggle("badged", e)
		};
	}
	measure() {
		let e = this.display.getBoundingClientRect(), t = (e) => e.map((e) => this.places.get(e)).filter((e) => e.childElementCount).map((e) => e.getBoundingClientRect()), n = Math.max(0, ...t([
			"top-left",
			"top",
			"top-right"
		]).map((t) => t.bottom - e.top)), r = Math.max(0, ...t([
			"bottom-left",
			"bottom",
			"bottom-right"
		]).map((t) => e.bottom - t.top)), i = (e, t) => {
			t > 0 ? this.display.style.setProperty(`--gui1-inset-${e}`, `${Math.ceil(t + ln)}px`) : this.display.style.removeProperty(`--gui1-inset-${e}`);
		};
		i("top", n), i("bottom", r);
	}
	stop() {
		this.observer.disconnect();
	}
}, dn = "ovos-gui-1", fn = "default", pn = "ovos-gui-web/0.2.0a31", Q = class extends Error {
	frame;
	constructor(e, t) {
		super(`malformed GUI-1 frame: ${t}`), this.frame = e;
	}
}, mn = (e = fn, t = pn) => ({
	type: "hello",
	protocol: dn,
	version: 1,
	session_id: e,
	client: t
}), hn = (e, t, n = {}) => ({
	type: "interaction",
	namespace: e,
	event: t,
	data: n
}), gn = (e, t) => ({
	type: "focus",
	namespace: e,
	page_number: t
});
function $(e, t) {
	let n = e[t];
	if (typeof n != "string") throw new Q(e, `${t} must be a string`);
	return n;
}
function _n(e, t) {
	let n = e[t];
	if (typeof n != "number" || !Number.isInteger(n)) throw new Q(e, `${t} must be an integer`);
	return n;
}
function vn(e, t) {
	let n = e[t];
	if (typeof n != "object" || !n || Array.isArray(n)) throw new Q(e, `${t} must be an object`);
	return n;
}
function yn(e) {
	let t = e.index, n = e.page_count;
	if (t !== void 0 || n !== void 0) {
		if (typeof t != "number" || typeof n != "number" || !Number.isInteger(t) || !Number.isInteger(n) || t < 0 || t >= n) throw new Q(e, `index ${t} and page_count ${n} must come together, with 0 <= index < page_count`);
		return {
			index: t,
			count: n
		};
	}
}
function bn(e) {
	if (typeof e != "object" || !e) throw new Q(e, "stack entries must be objects");
	let t = e, n = t.template;
	if (n != null && typeof n != "string") throw new Q(t, "template must be a string or null");
	return {
		skillId: $(t, "skill_id"),
		template: n ?? null,
		data: vn(t, "data"),
		entry: yn(t)
	};
}
function xn(e) {
	if (typeof e != "object" || !e || Array.isArray(e)) throw new Q(e, "not an object");
	let t = e;
	switch (t.type) {
		case "welcome": return {
			type: "welcome",
			protocol: $(t, "protocol"),
			version: _n(t, "version"),
			sessionId: $(t, "session_id"),
			server: $(t, "server")
		};
		case "error": return {
			type: "error",
			reason: $(t, "reason")
		};
		case "template": return {
			type: "template",
			skillId: $(t, "skill_id"),
			template: $(t, "template"),
			data: vn(t, "data"),
			sessionId: $(t, "session_id"),
			entry: yn(t)
		};
		case "session_update": return {
			type: "session_update",
			skillId: $(t, "skill_id"),
			data: vn(t, "data"),
			sessionId: $(t, "session_id")
		};
		case "activated":
		case "deactivated": return {
			type: t.type,
			skillId: $(t, "skill_id"),
			sessionId: $(t, "session_id")
		};
		case "idle": return {
			type: "idle",
			sessionId: $(t, "session_id")
		};
		case "status": return {
			type: "status",
			eventName: $(t, "event_name"),
			data: vn(t, "data"),
			sessionId: $(t, "session_id")
		};
		case "snapshot": {
			let e = t.stack;
			if (!Array.isArray(e)) throw new Q(t, "stack must be a list");
			let n = t.ambient === void 0 ? {} : vn(t, "ambient");
			return {
				type: "snapshot",
				sessionId: $(t, "session_id"),
				stack: e.map(bn),
				ambient: Object.fromEntries(Object.entries(n).map(([e]) => [e, vn(n, e)]))
			};
		}
		default: throw new Q(t, `unknown frame type ${String(t.type)}`);
	}
}
// src/gui1/client.ts
var Sn = class {
	url;
	socket;
	onMessage = () => {};
	onClose = () => {};
	constructor(e) {
		this.url = e;
	}
	open() {
		return new Promise((e, t) => {
			let n = new WebSocket(this.url);
			this.socket = n, n.onopen = () => e(), n.onerror = () => t(/* @__PURE__ */ Error(`could not open ${this.url}`)), n.onmessage = (e) => this.onMessage(String(e.data)), n.onclose = () => this.onClose();
		});
	}
	send(e) {
		this.socket?.send(e);
	}
	close() {
		this.socket?.close();
	}
}, Cn = 3e3, wn = 3e3, Tn = class {
	makeTransport;
	options;
	transport;
	welcomed = !1;
	stopped = !1;
	sessionId;
	constructor(e, t) {
		this.makeTransport = e, this.options = t, this.sessionId = t.sessionId ?? "default";
	}
	get connected() {
		return this.welcomed;
	}
	async connect() {
		let e = this.makeTransport();
		this.transport = e, this.welcomed = !1;
		let t, n = new Promise((n) => {
			t = setTimeout(() => n(!1), Cn), e.onMessage = (e) => {
				let t = this.decode(e);
				t && (this.welcomed ? this.deliver(t) : t.type === "welcome" && t.sessionId === this.sessionId ? (this.welcomed = !0, n(!0)) : (this.fault(`expected welcome for ${this.sessionId}, got ${t.type}`), n(!1)));
			}, e.onClose = () => {
				let e = this.welcomed;
				this.welcomed = !1, n(!1), e && this.options.onStatus?.(!1), this.scheduleRetry();
			};
		});
		try {
			await e.open(), e.send(JSON.stringify(mn(this.sessionId)));
		} catch (e) {
			return clearTimeout(t), this.fault(String(e)), this.scheduleRetry(), !1;
		}
		let r = await n;
		return clearTimeout(t), r ? this.options.onStatus?.(!0) : e.close(), r;
	}
	send(e) {
		return !this.welcomed || !this.transport ? !1 : (this.transport.send(JSON.stringify(e)), !0);
	}
	stop() {
		this.stopped = !0, this.transport?.close();
	}
	retryTimer;
	scheduleRetry() {
		this.stopped || this.options.retry === !1 || this.retryTimer || (this.retryTimer = setTimeout(() => {
			this.retryTimer = void 0, this.connect();
		}, wn));
	}
	decode(e) {
		try {
			return xn(JSON.parse(e));
		} catch (t) {
			this.fault(t instanceof Q ? t.message : `not JSON: ${e.slice(0, 80)}`);
			return;
		}
	}
	deliver(e) {
		"sessionId" in e && e.sessionId !== this.sessionId ? this.fault(`frame for session ${e.sessionId} ignored`) : this.options.onFrame(e);
	}
	fault(e) {
		this.options.onFault?.(e);
	}
}, En = class {
	stack = [];
	ambient = {};
	get current() {
		return this.stack.find((e) => e.template !== null);
	}
	apply(e) {
		switch (e.type) {
			case "template": {
				let t = this.namespace(e.skillId);
				t.data = e.data, t.template = e.template === "SYSTEM_idle" ? null : e.template, t.entry = e.entry, this.activate(e.skillId);
				break;
			}
			case "session_update":
				this.namespace(e.skillId).data = e.data;
				break;
			case "activated":
				this.namespace(e.skillId), this.activate(e.skillId);
				break;
			case "deactivated":
				this.stack = this.stack.filter((t) => t.skillId !== e.skillId);
				break;
			case "idle":
				this.stack = [];
				break;
			case "snapshot":
				this.stack = e.stack.map((e) => ({
					skillId: e.skillId,
					template: e.template === "SYSTEM_idle" ? null : e.template,
					data: e.data,
					entry: e.entry
				}));
				for (let [t, n] of Object.entries(e.ambient)) t.startsWith("gui.ambient.") && (this.ambient[t] = n);
				break;
			case "status": e.eventName.startsWith("gui.ambient.") && (this.ambient[e.eventName] = e.data);
		}
	}
	namespace(e) {
		let t = this.stack.find((t) => t.skillId === e);
		return t || (t = {
			skillId: e,
			template: null,
			data: {}
		}, this.stack.push(t)), t;
	}
	activate(e) {
		let t = this.stack.findIndex((t) => t.skillId === e), [n] = this.stack.splice(t, 1);
		this.stack.unshift(n);
	}
}, Dn = "gui.player.media.service.", On = {
	STOPPED: 0,
	PLAYING: 1,
	PAUSED: 2
}, kn = {
	LOADING: 2,
	LOADED: 3,
	STALLED: 4,
	BUFFERING: 5,
	END: 7,
	INVALID: 8
}, An = (e) => {
	try {
		e.play()?.catch(() => {});
	} catch {}
}, jn = class {
	emit;
	el;
	meta = {};
	changed = () => {};
	stopping = !1;
	wanted = !1;
	whenBack(e = 0) {
		if (this.wanted && !this.stopping) {
			if (this.el.isConnected) return An(this.el);
			e < 120 ? setTimeout(() => this.whenBack(e + 1), 50) : (this.wanted = !1, this.emit(Dn + "sync.status", { state: On.PAUSED }));
		}
	}
	constructor(e) {
		this.emit = e;
		let t = document.createElement("video");
		t.className = "media", t.playsInline = !0, t.controls = !1, t.addEventListener("click", () => this.toggle()), t.addEventListener("timeupdate", () => this.tick()), t.addEventListener("durationchange", () => this.changed()), t.preload = "auto", this.el = t;
		let n = (t) => e(Dn + "sync.status", { state: t }), r = (t) => e(Dn + "current.media.status", { status: t });
		t.addEventListener("loadstart", () => r(kn.LOADING)), t.addEventListener("loadeddata", () => r(kn.LOADED)), t.addEventListener("waiting", () => r(kn.BUFFERING)), t.addEventListener("stalled", () => r(kn.STALLED)), t.addEventListener("playing", () => {
			n(On.PLAYING), this.changed();
		}), t.addEventListener("pause", () => {
			if (!(this.stopping || t.ended)) {
				if (!t.isConnected && this.wanted) return this.whenBack();
				this.wanted = !1, n(On.PAUSED);
			}
		}), t.addEventListener("ended", () => {
			r(kn.END), n(On.STOPPED), this.changed();
		}), t.addEventListener("error", () => {
			t.getAttribute("src") && r(kn.INVALID);
		});
	}
	get playing() {
		return !!this.el.getAttribute("src") && !this.el.paused && !this.el.ended;
	}
	handle(e, t) {
		if (!e.startsWith("gui.player.media.service.")) return !1;
		let n = this.el;
		switch (e.slice(25)) {
			case "play":
				if (typeof t.track != "string" || !/^(https?|blob|data):/i.test(t.track)) {
					this.emit(Dn + "current.media.status", { status: kn.INVALID });
					break;
				}
				this.meta = {}, this.stopping = !1, n.src = t.track, n.loop = t.repeat === !0, this.wanted = !0, An(n), this.emit(Dn + "get.meta"), this.changed();
				break;
			case "pause":
				this.wanted = !1, n.pause();
				break;
			case "resume":
				this.wanted = !0, An(n);
				break;
			case "stop":
				this.stopping = !0, this.wanted = !1, n.pause(), n.removeAttribute("src"), n.load(), this.emit(Dn + "sync.status", { state: On.STOPPED }), this.changed();
				break;
			case "set.meta": this.meta = t, this.changed();
		}
		return !0;
	}
	bar;
	tick() {
		let e = this.bar;
		if (!e || !e.input.isConnected || e.input.dataset.drag) return;
		let t = this.el.currentTime * 1e3;
		e.input.value = String(t), e.input.style.setProperty("--done", `${t / Number(e.input.max) * 100}%`), e.now.textContent = G(t);
	}
	seekBar() {
		let e = this.el.duration * 1e3;
		if (!Number.isFinite(e) || e <= 0) return !1;
		let t = this.el.currentTime * 1e3, n = document.createElement("span");
		n.className = "time", n.textContent = G(t);
		let r = document.createElement("input");
		Object.assign(r, {
			type: "range",
			min: "0",
			max: String(e),
			step: "1000",
			value: String(t)
		}), r.setAttribute("aria-label", "Position"), r.style.setProperty("--done", `${t / e * 100}%`);
		let i = (e) => {
			r.dataset.drag = e ? "1" : "";
			let t = r.closest(".page");
			t && (t.dataset.hold = e ? "1" : "");
		};
		r.addEventListener("pointerdown", () => i(!0)), r.addEventListener("pointerup", () => i(!1)), r.addEventListener("pointercancel", () => i(!1)), r.addEventListener("input", () => {
			n.textContent = G(Number(r.value)), r.style.setProperty("--done", `${Number(r.value) / e * 100}%`);
		}), r.addEventListener("change", () => {
			i(!1), this.el.currentTime = Number(r.value) / 1e3;
		});
		let a = document.createElement("span");
		a.className = "time", a.textContent = G(e);
		let o = document.createElement("div");
		return o.className = "seek", o.append(n, r, a), this.bar = {
			input: r,
			now: n
		}, o;
	}
	fullscreen() {
		try {
			this.el.requestFullscreen?.()?.catch(() => {});
		} catch {}
	}
	toggle() {
		this.el.paused ? (this.wanted = !0, An(this.el)) : (this.wanted = !1, this.el.pause());
	}
}, Mn = {
	visage: {
		eye: "#F5F5F5",
		eyeDim: "#6D6D6D",
		mouth: "#FFFFFF",
		accent: "#1E9BFF",
		led: "#70656A",
		matrix: "#E1F3FF",
		matrixGlow: "#ADDEFB"
	},
	ember: {
		eye: "#FFB547",
		eyeDim: "#5C3A12",
		mouth: "#FFE2B8",
		accent: "#FF5E1A",
		led: "#C9862E",
		matrix: "#FFD49A",
		matrixGlow: "#FFB25C"
	},
	mint: {
		eye: "#8FF0C8",
		eyeDim: "#2B5446",
		mouth: "#DFFFF0",
		accent: "#B28DFF",
		led: "#4FA884",
		matrix: "#C8FFE6",
		matrixGlow: "#7FE8C0"
	},
	rose: {
		eye: "#FFA8C0",
		eyeDim: "#5E3341",
		mouth: "#FFE0EA",
		accent: "#3FD3C6",
		led: "#B06A80",
		matrix: "#FFD6E3",
		matrixGlow: "#F59AB8"
	},
	ice: {
		eye: "#CDEEFF",
		eyeDim: "#3A5563",
		mouth: "#F0FAFF",
		accent: "#8C7BFF",
		led: "#6E95AA",
		matrix: "#D8F1FF",
		matrixGlow: "#9CD6F5"
	},
	mark1: {
		eye: "#70656A",
		eyeDim: "#2E292B",
		mouth: "#E1F3FF",
		accent: "#ADDEFB",
		led: "#70656A",
		matrix: "#E1F3FF",
		matrixGlow: "#ADDEFB"
	}
}, Nn = [
	"eye",
	"eyeDim",
	"mouth",
	"accent",
	"led",
	"matrix",
	"matrixGlow"
], Pn = /^#[0-9a-fA-F]{6}$/, Fn = [
	"lens",
	"block",
	"visor",
	"aperture",
	"mono",
	"oval",
	"pixel",
	"dot",
	"mark1-ring"
], In = [
	"outline",
	"solid",
	"mark1-matrix",
	"waveform",
	"bars",
	"grille",
	"orb",
	"none"
], Ln = [.../* @__PURE__ */ new Set([
	"rest",
	"blink",
	"surprised",
	"waiting",
	"sleepy",
	"happy",
	...Object.keys(Ue),
	...Object.keys(de),
	...Object.keys(Xe)
])];
function Rn() {
	let e = ge();
	return {
		preset: tt,
		eyes: [.../* @__PURE__ */ new Set([...Fn, ...e.eyes])],
		mouth: [.../* @__PURE__ */ new Set([...In, ...e.mouth])],
		mouthSize: ["regular", "large"],
		colours: Object.keys(Mn),
		expression: Ln
	};
}
function zn(e, t, n = []) {
	let r = { ...e };
	if (t.pack && typeof t.pack == "object") {
		let e = t.pack;
		e.format === "ovos-face/1" && typeof e.name == "string" && e.layout ? (r.pack = structuredClone(e), r.preset = e.name, delete r.eyes, delete r.mouth, delete r.mouthSize, delete r.colours) : n.push("pack (not an ovos-face/1 data pack)");
	} else typeof t.preset == "string" && t.preset && (delete r.pack, r.preset = t.preset, delete r.eyes, delete r.mouth, delete r.mouthSize, delete r.colours);
	let i = Rn();
	for (let e of ["eyes", "mouth"]) {
		let a = t[e];
		a !== void 0 && (a === null || a === "" ? delete r[e] : typeof a == "string" && i[e].includes(a) ? r[e] = a : n.push(`${e} ${JSON.stringify(a)}`));
	}
	t.mouthSize !== void 0 && (t.mouthSize === "regular" || t.mouthSize === "large" ? r.mouthSize = t.mouthSize : n.push(`mouthSize ${JSON.stringify(t.mouthSize)}`));
	let a = t.colours;
	if (a === null) delete r.colours;
	else if (typeof a == "string") Mn[a.trim().toLowerCase()] ? r.colours = a.trim().toLowerCase() : n.push(`colours ${JSON.stringify(a)}`);
	else if (a && typeof a == "object") {
		let e = {};
		for (let [t, r] of Object.entries(a)) Nn.includes(t) && typeof r == "string" && Pn.test(r) ? e[t] = r.toUpperCase() : n.push(`colours.${t} ${JSON.stringify(r)}`);
		r.colours = e;
	}
	return r;
}
async function Bn(e, t) {
	let n = (e) => typeof e == "string" ? e : e.style, r = ge();
	return r.eyes.includes(n(e.eyes)) && r.mouth.includes(n(e.mouth)) || await at("robot", t), I(e);
}
async function Vn(e, t = {}) {
	let n = e.pack ? await Bn(e.pack, t) : await at(e.preset, t);
	if (!e.eyes && !e.mouth && !e.mouthSize && !e.colours) return n;
	let r = ge();
	(e.eyes && !r.eyes.includes(e.eyes) || e.mouth && !r.mouth.includes(e.mouth)) && await at("robot", t);
	let i = structuredClone(n.manifest);
	if (i.name = "custom", e.eyes && (i.eyes = e.eyes), e.mouth && (i.mouth = e.mouth), e.colours && (i.palette = {
		...n.palette,
		...typeof e.colours == "string" ? Mn[e.colours] : e.colours
	}), e.mouthSize === "large") for (let e of [i.layout.full, i.layout.compact]) e && (e.mouth = {
		...e.mouth,
		w: e.mouth.w * 1.4
	});
	return I(i, n.baseUrl);
}
// src/display.ts
var Hn = /* @__PURE__ */ new Set(["ovos-skill-hygge.emkay-voice", "ovos-skill-photo-frame.emkay-voice"]), Un = 4e3;
function Wn(e, t) {
	let r = J("canvas", { "aria-hidden": "true" }), i = J("button", {
		class: "face",
		"aria-label": "Talk",
		onclick: () => t.onTalk?.()
	}, r), a = J("div", {
		class: "page-area",
		"aria-live": "polite"
	}), o = J("p", {
		class: "caption-line",
		"aria-live": "polite"
	}), s = J("span", {
		class: "link",
		role: "status",
		"aria-label": "Not connected"
	}), l = J("div", {
		class: "ask-over",
		"aria-live": "assertive"
	}), u = J("div", { class: "gui1-display resting" }, a, l, i, o, s);
	e.append(u);
	let d = new un(u), f = null, p = !1, ee = !1, m, h = () => {
		p && (p = !1, clearTimeout(m), ee && setTimeout(() => {
			ee = !1, P();
		}, 0));
	};
	a.addEventListener("pointerdown", (e) => {
		f = {
			x: e.clientX,
			y: e.clientY,
			t: e.timeStamp,
			target: e.target
		}, p = !0, clearTimeout(m), m = setTimeout(h, 1500);
	}), a.addEventListener("pointercancel", h), a.addEventListener("pointerup", (e) => {
		let n = f;
		if (f = null, setTimeout(h, 0), !n) return;
		let r = e.clientX - n.x, i = e.clientY - n.y, a = e.timeStamp - n.t;
		if (Math.abs(r) > 60 && Math.abs(i) < 40 && a < 700) return void t.onBack?.();
		Math.hypot(r, i) > 12 || a > 500 || n.target instanceof Element && n.target.closest("button, a, input, select, textarea, label, iframe, [role=button], [tabindex]") || t.onTalk?.();
	});
	let te = t.fullscreen !== !1, g = (e) => {
		[...a.querySelectorAll("iframe")].find((t) => t.contentWindow === e.source) && e.data?.type === "mycroft.mic.listen" && (u.classList.contains("fullscreen") && v(), t.onTalk?.());
	};
	window.addEventListener("message", g);
	let _, v = () => {
		u.classList.add("peek"), clearTimeout(_), _ = setTimeout(() => u.classList.remove("peek"), Un);
	};
	u.addEventListener("pointerdown", () => {
		u.classList.contains("fullscreen") && v();
	}, !0);
	let y = /* @__PURE__ */ new Set(), b = (e) => {
		y.has(e) || (y.add(e), t.onFault?.(e));
	}, x = new Qe(), ne = t.face ?? "emkay", S = new $e(r, x, nt(ne) ?? nt("visage"));
	S.forceStill = t.motion === "cut";
	let C = t.faceSpec ?? { preset: ne }, w = async (e) => {
		S.face = await Vn(e, { trustedOrigins: t.trustedOrigins }), C = e, u.dataset.face = e.preset, u.dataset.custom = String(S.face.manifest.name === "custom"), S.sync(), S.draw();
	}, T = (e) => w({ preset: e });
	(t.faceSpec || !nt(ne)) && w(C).catch((e) => b(`face ${C.preset}: ${e.message}`)), u.dataset.face = S.face.manifest.name;
	let E = new En(), D = { matches: !1 };
	typeof ResizeObserver == "function" && new ResizeObserver(() => {
		let e = u.clientWidth, t = u.clientHeight, n = e >= 720 && t > 0 && e / t >= 4 / 3;
		n !== D.matches && (D.matches = n, P());
	}).observe(u);
	let O = "", re, k = new sn(t.speech ?? "long", () => {
		O = "\0", P();
	}), ie = /* @__PURE__ */ new Set(), ae = (e, n) => {
		let r = `${e}/${n}`;
		return !t.pageSource || ie.has(r) || n === "SYSTEM_page" ? !1 : (ie.add(r), t.pageSource(e, n).then((e) => {
			e && St(r, Rt(It(e)));
		}).catch((e) => b(`${r}: its page could not be used (${e.message})`)).finally(() => {
			O = "\0", P();
		}), !0);
	}, A = new jn((e, t = {}) => R({
		type: "bus",
		msg_type: e,
		data: t
	}));
	A.changed = () => {
		O = "\0", P();
	};
	let oe = (e) => typeof e == "string" ? e : "";
	St("ovos.common_play/OVOSVideoPlayer", (e, t) => {
		let n = oe(A.meta.title) || oe(e.title), r = oe(A.meta.artist) || oe(e.artist), i = (e, t, n, r) => J("button", {
			class: n,
			"aria-label": e,
			title: e,
			onclick: r
		}, t);
		return Z("player video", J("div", { class: "now" }, A.el, J("div", { class: "what" }, J("h1", {}, n || "Video"), r && J("p", {}, r))), A.seekBar(), J("div", { class: "transport" }, i("Previous", "⏮", "flat", () => t.send("previous")), i(A.playing ? "Pause" : "Play", A.playing ? "❚❚" : "▶", "round", () => A.toggle()), i("Next", "⏭", "flat", () => t.send("next")), i("Full screen", "⛶", "flat", () => A.fullscreen())));
	});
	for (let e of ["play", "pause"]) A.el.addEventListener(e, () => A.changed());
	let se = () => ({
		...C,
		preset: C.preset,
		available: Rn()
	}), ce = (e) => {
		let t = se();
		for (let e of ["ovos", "visage"]) R({
			type: "bus",
			msg_type: `${e}.face.state`,
			data: t
		});
		e && R({
			type: "bus",
			msg_type: `${e}.response`,
			data: t
		});
	}, le = (e, n) => {
		let r = /^(ovos|visage)\.face\.(set|get|picker)$/.exec(e);
		if (!r) return !1;
		if (r[2] === "picker") t.onFacePicker ? t.onFacePicker() : b("face picker: this display has none");
		else if (r[2] === "get") ce(e);
		else {
			let r = [], i = zn(C, n, r);
			r.length && b(`${e}: not used: ${r.join(", ")}`), w(i).then(() => {
				t.onFaceChange?.(i), ce(e);
			}).catch((t) => {
				b(`${e}: ${t.message}`), ce(e);
			});
		}
		return !0;
	}, ue = (e, t) => R(gn(e, t)), de = (e, t, n) => J("nav", {
		class: "pager",
		"aria-label": "Pages"
	}, J("button", {
		class: "turn",
		"aria-label": "Previous page",
		disabled: t === 0,
		onclick: () => ue(e, t - 1)
	}, "‹"), ...Array.from({ length: n }, (r, i) => J("button", {
		class: i === t ? "dot on" : "dot",
		"aria-label": `Page ${i + 1} of ${n}`,
		"aria-current": i === t && "page",
		onclick: () => ue(e, i)
	})), J("button", {
		class: "turn",
		"aria-label": "Next page",
		disabled: t === n - 1,
		onclick: () => ue(e, t + 1)
	}, "›")), j = null;
	a.addEventListener("pointerdown", (e) => {
		j = e.target.closest("input, textarea, select, iframe, .queue, [data-noswipe]") ? null : [e.clientX, e.clientY];
	}), a.addEventListener("pointerup", (e) => {
		let t = E.current;
		if (!j || !t?.entry || t.entry.count < 2) return;
		let n = e.clientX - j[0], r = e.clientY - j[1];
		if (j = null, Math.abs(n) < 60 || Math.abs(r) > Math.abs(n) * .6) return;
		let i = t.entry.index + (n < 0 ? 1 : -1);
		i >= 0 && i < t.entry.count && ue(t.skillId, i);
	});
	let fe = "", pe, me = (e) => e.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), M = () => {
		fe = "", clearTimeout(pe), l.childElementCount && (l.replaceChildren(), l.classList.remove("on"));
	}, he = () => {
		let e = a.firstElementChild, t = fe;
		if (clearTimeout(pe), !t || !e || e === k.el || k.mode === "off") return;
		let n = [
			e.textContent ?? "",
			...[...e.querySelectorAll("[data-says]")].map((e) => e.dataset.says ?? ""),
			e.dataset?.says ?? ""
		];
		if (me(n.join(" ")).includes(me(t))) return;
		let r = J("div", {
			class: "bubble",
			role: "status",
			onclick: () => M()
		}, J("p", { class: t.length <= 70 ? "line q short" : "line q" }, t));
		l.replaceChildren(r), l.classList.add("on"), pe = setTimeout(M, 45e3);
	};
	l.addEventListener("pointerdown", (e) => e.stopPropagation());
	let N = {
		id: "",
		skill: "",
		index: 0
	}, ge = 0, _e, P = () => {
		let e = a.firstElementChild, t = !1, n = E.current, r = n && n.template && !Qt.has(n.template), o = (n ? `${n.skillId}|${n.template}|${n.entry?.index ?? 0}/${n.entry?.count ?? 1}|${JSON.stringify(n.data)}` : "") + (k.open ? "|speech" : ""), s = a.querySelector(".page[data-hold=\"1\"]");
		o !== O && s && (s.addEventListener("pointerup", () => P(), { once: !0 }), s.addEventListener("change", () => P(), { once: !0 }));
		let c = n && r ? `${n.skillId}|${n.template}|${n.entry?.index ?? 0}` : "", l = o !== O && !!c && e !== null && e !== k.el && c === `${N.id}|${N.index}`;
		if (o !== O && !s && p) {
			ee = !0;
			return;
		}
		if (l && !s && performance.now() - ge < 50) {
			clearTimeout(_e), _e = setTimeout(P, 50);
			return;
		}
		if (o !== O && !s) {
			if (O = o, clearTimeout(_e), ge = performance.now(), r && ae(n.skillId, n.template)) return;
			let i = r && $t(n.template, n.data, {
				send: (e, t = {}) => R(hn(n.skillId, e, t)),
				fault: (e) => b(`${n.template}: ${e}`)
			}, n.skillId);
			r && !i && b(`${n.template}: not a template this display renders; declined`), i && k.close(), i && n.entry && n.entry.count > 1 && i.append(de(n.skillId, n.entry.index, n.entry.count));
			let s = n && i ? `${n.skillId}|${n.template}` : "", c = n?.entry?.index ?? 0, u = i && n && e && n.skillId === N.skill && (n.entry?.count ?? 1) > 1 && c !== N.index;
			u && i.classList.add(c > N.index ? "turn-next" : "turn-prev"), t = !!i && l && !u, s === N.id && i || M(), N = {
				id: s,
				skill: n?.skillId ?? "",
				index: c
			};
			let d = i ? [i] : k.open ? [k.el] : [];
			!d.length && a.childElementCount && !a.querySelector("iframe") && ye() && F();
			let f = t && e instanceof HTMLElement ? e.scrollTop : 0;
			a.replaceChildren(...d), f && i && (i.scrollTop = f), n?.template === "SYSTEM_face" && (x.sleeping = !!n.data.sleeping);
		}
		let d = a.childElementCount > 0, f = i.getBoundingClientRect(), m = u.classList.contains("content"), h = d && !!n && te && (n.data.fullscreen === !0 || Hn.has(n.skillId));
		u.classList.toggle("fullscreen", h), h || u.classList.remove("peek"), u.classList.toggle("content", d), u.classList.toggle("speaking-page", d && a.firstElementChild === k.el), u.classList.toggle("resting", !d), d !== m && !h && ye() ? be(f, d) : L && d === m ? S.sync() : (ve(d && !D.matches), S.sync(), S.draw()), d && a.firstElementChild !== e && !t && !h && ye() && a.animate([{
			opacity: 0,
			transform: "translateY(14px)"
		}, {
			opacity: 1,
			transform: "none"
		}], {
			duration: 320,
			delay: m ? 0 : 140,
			easing: "cubic-bezier(.2,.8,.2,1)",
			fill: "backwards"
		});
	}, F = () => {
		let e = a.cloneNode(!0), t = getComputedStyle(a);
		e.classList.add("leaving"), e.removeAttribute("aria-live"), Object.assign(e.style, {
			display: "block",
			left: t.left,
			right: t.right,
			top: t.top,
			bottom: t.bottom,
			pointerEvents: "none"
		}), a.after(e);
		let n = e.animate([{ opacity: 1 }, {
			opacity: 0,
			transform: "translateY(10px)"
		}], {
			duration: 240,
			easing: "ease-in"
		});
		n.onfinish = n.oncancel = () => e.remove();
	}, ve = (e) => {
		S.compact = e, u.dataset.badge = String(e);
	}, I = matchMedia("(prefers-reduced-motion: reduce)"), ye = () => !S.forceStill && !I.matches && typeof i.animate == "function", L = null, be = (e, t) => {
		L?.cancel();
		let n = i.getBoundingClientRect(), r = (e) => Math.min(e.width, e.height), a = (e) => [e.left + e.width / 2, e.top + e.height / 2];
		if (!e.width || !n.width) {
			ve(t && !D.matches), S.sync(), S.draw();
			return;
		}
		let [o, s] = a(e), [c, l] = a(n), d = "cubic-bezier(.3,.7,.2,1)";
		if (t) {
			i.classList.add("holding");
			let e = i.getBoundingClientRect(), [t, o] = a(e), s = r(n) / r(e), f = i.animate([{ transform: "none" }, { transform: `translate(${c - t}px, ${l - o}px) scale(${s})` }], {
				duration: 420,
				easing: d
			});
			L = f, f.onfinish = f.oncancel = () => {
				L === f && (i.classList.remove("holding"), ve(u.classList.contains("content") && !D.matches), S.sync(), S.draw(), L = null);
			};
		} else {
			i.classList.remove("holding"), ve(!1), S.sync(), S.draw();
			let t = r(e) / r(n), a = i.animate([{ transform: `translate(${o - c}px, ${s - l}px) scale(${t})` }, { transform: "none" }], {
				duration: 420,
				easing: d
			});
			L = a, a.onfinish = a.oncancel = () => {
				L === a && (L = null);
			};
		}
	}, xe = new c(x, () => {
		u.dataset.mode = x.mode, S.sync();
	}), R = (e) => {
		z.send(e) ? t.onSent?.(e) : b("not connected; the answer was not sent");
	}, z = new Tn(t.transport, {
		sessionId: t.sessionId,
		onFrame: (e) => {
			if (E.apply(e), e.type === "status") {
				if (A.handle(e.eventName, e.data) || le(e.eventName, e.data)) return;
				xe.handle(e.eventName, e.data);
				let r = n(e.eventName), i = r === "thinkEnd" && e.eventName.endsWith("speak") && typeof e.data.utterance == "string";
				i ? k.said(e.data.utterance) : r === "speakStart" ? k.started() : r === "visemes" ? k.timing(e.data.visemes) : r === "speakEnd" ? k.ended() : (r === "listenStart" || r === "thinkStart" || r === "stopped") && k.close(), i ? (M(), e.data.expect_response === !0 && (fe = e.data.utterance.trim(), pe = setTimeout(he, 1500))) : r === "speakStart" && fe && !l.childElementCount ? he() : (r === "thinkStart" || r === "stopped") && M(), t.captions !== !1 && e.eventName === "ovos.utterance.speak" && typeof e.data.utterance == "string" && (o.textContent = e.data.utterance, clearTimeout(re), re = setTimeout(() => o.textContent = "", 6e3));
				return;
			}
			P();
			let r = E.current;
			e.type === "template" && r?.entry && (a.onpointerdown = () => R(gn(r.skillId, r.entry.index)));
		},
		onFault: b,
		onStatus: (e) => {
			s.classList.toggle("up", e), s.setAttribute("aria-label", e ? "Connected" : "Not connected");
		}
	});
	return z.connect(), P(), {
		client: z,
		state: E,
		face: x,
		setFace: T,
		setFaceSpec: w,
		get faceSpec() {
			return C;
		},
		shell: d,
		setMotion: (e) => {
			S.forceStill = e === "cut", S.sync();
		},
		setSpeech: (e) => {
			k.mode = e, e === "off" && k.close();
		},
		setFullscreen: (e) => {
			te = e, P();
		},
		stop: () => {
			z.stop(), d.stop(), window.removeEventListener("message", g), u.remove();
		}
	};
}
// src/gui1/legacy.ts
var Gn = "mycroft.system.active_skills", Kn = /^(ovos|visage)\.face\.(set|get|picker)$/, qn = /^(ovos|visage)\.face\.(state|set\.response|get\.response)$/, Jn = "page_gained_focus", Yn = {
	SYSTEM_TextFrame: "SYSTEM_text",
	SYSTEM_ImageFrame: "SYSTEM_image",
	SYSTEM_AnimatedImageFrame: "SYSTEM_animated_image",
	SYSTEM_HtmlFrame: "SYSTEM_html",
	SYSTEM_UrlFrame: "SYSTEM_url",
	SYSTEM_Status: "SYSTEM_status",
	SYSTEM_Loading: "SYSTEM_loading",
	SYSTEM_Face: "SYSTEM_face",
	SYSTEM_InputBox: "SYSTEM_input"
};
function Xn(e) {
	let t = e.split("/").pop().replace(/\.qml$/i, "");
	return Yn[t] ?? t;
}
var Zn = class {
	active = [];
	namespaces = {};
	lastInsert = null;
	ns(e) {
		return this.namespaces[e] ??= {
			data: {},
			pages: [],
			focus: 0
		};
	}
	apply(e) {
		let t = e.namespace, n = e.position | 0, r = (e.items_number ?? 1) | 0;
		switch (e.type) {
			case "mycroft.session.set":
				Object.assign(this.ns(t).data, e.data);
				break;
			case "mycroft.session.delete":
				delete this.ns(t).data[e.property];
				break;
			case "mycroft.session.list.insert":
				if (t === Gn) {
					let t = (e.data ?? []).map((e) => e.skill_id);
					this.active.splice(n, 0, ...t), this.lastInsert = t.length ? t[t.length - 1] : null;
				} else (this.ns(t).data[e.property] ??= []).splice(n, 0, ...e.values ?? []);
				break;
			case "mycroft.session.list.update": {
				let r = this.ns(t).data[e.property], i = e.values ?? [];
				r?.splice(n, i.length, ...i);
				break;
			}
			case "mycroft.session.list.move": {
				let n = t === Gn ? this.active : this.ns(t).data[e.property];
				n?.splice(e.to, 0, ...n.splice(e.from, r));
				break;
			}
			case "mycroft.session.list.remove":
				if (t === Gn) for (let e of this.active.splice(n, r)) this.ns(e).pages = [], this.ns(e).focus = 0;
				else this.ns(t).data[e.property]?.splice(n, r);
				break;
			case "mycroft.gui.list.insert": {
				let r = this.ns(t), i = this.active.indexOf(t);
				!r.pages.length && i > 0 && t !== this.lastInsert && this.active.unshift(...this.active.splice(i, 1)), r.pages.splice(n, 0, ...(e.data ?? []).map((e) => String(e.page ?? e.url)));
				break;
			}
			case "mycroft.gui.list.move": {
				let n = this.ns(t).pages;
				n.splice(e.to, 0, ...n.splice(e.from, r));
				break;
			}
			case "mycroft.gui.list.remove": {
				let e = this.ns(t);
				e.pages.splice(n, r), e.focus = Math.min(e.focus, Math.max(0, e.pages.length - 1));
				break;
			}
			case "mycroft.events.triggered": t !== "system" && e.event_name === Jn && (this.ns(t).focus = Number(e.data?.number ?? 0) | 0);
		}
	}
	shown() {
		return this.active.filter((e) => this.ns(e).pages.length).map((e) => {
			let t = this.ns(e), n = Math.min(t.focus, t.pages.length - 1);
			return {
				skillId: e,
				template: Xn(t.pages[n]),
				data: t.data,
				index: n,
				count: t.pages.length
			};
		});
	}
}, Qn = (e, t) => JSON.stringify(e) === JSON.stringify(t), $n = class {
	gui;
	core;
	options;
	onMessage = () => {};
	onClose = () => {};
	state = new Zn();
	last = [];
	welcomed = !1;
	session;
	constructor(e, t, n = {}) {
		this.gui = e, this.core = t, this.options = n, this.session = n.sessionId ?? "default";
	}
	async open() {
		this.gui.onMessage = (e) => this.fromGui(e), this.gui.onClose = () => this.onClose(), await this.gui.open(), this.core && (this.core.onMessage = (e) => this.fromCore(e), this.core.onClose = () => {}, await this.core.open());
	}
	send(e) {
		let t = JSON.parse(e);
		if (t.type === "hello") this.emit({
			type: "welcome",
			protocol: dn,
			version: 1,
			session_id: this.session,
			server: "ovos-gui-web legacy bridge"
		}), this.welcomed = !0, this.emit({
			type: "snapshot",
			session_id: this.session,
			stack: this.stack(this.state.shown())
		}), this.last = this.state.shown().map((e) => ({
			...e,
			data: structuredClone(e.data)
		})), this.options.hello && (this.state = new Zn(), this.gui.send(JSON.stringify(this.options.hello)));
		else if (t.type === "interaction") this.event(String(t.namespace), String(t.event), t.data ?? {});
		else if (t.type === "bus" && (String(t.msg_type).startsWith("gui.player.media.service.") || qn.test(String(t.msg_type)))) this.core?.send(JSON.stringify({
			type: t.msg_type,
			data: t.data ?? {},
			context: { source: "ovos-gui-web" }
		}));
		else if (t.type === "focus") {
			this.event(String(t.namespace), Jn, {
				number: t.page_number,
				skillId: t.namespace
			});
			let e = this.state.ns(String(t.namespace)), n = Number(t.page_number) | 0;
			n !== e.focus && n >= 0 && n < e.pages.length && (e.focus = n, this.diff());
		}
	}
	close() {
		this.gui.close(), this.core?.close();
	}
	event(e, t, n) {
		this.gui.send(JSON.stringify({
			type: "mycroft.events.triggered",
			namespace: t.startsWith("system.") ? "system" : e,
			event_name: t,
			parameters: n
		}));
	}
	emit(e) {
		this.onMessage(JSON.stringify(e));
	}
	stack(e) {
		return e.map((e) => ({
			skill_id: e.skillId,
			template: e.template,
			data: e.data,
			index: e.index,
			page_count: e.count
		}));
	}
	fromGui(e) {
		let t;
		try {
			t = JSON.parse(e);
		} catch {
			return;
		}
		if (this.state.apply(t), !this.welcomed) return;
		let n = this.options.settleMs ?? 30;
		if (!n) return this.diff();
		this.pending ||= setTimeout(() => {
			this.pending = void 0, this.diff();
		}, n);
	}
	pending;
	diff() {
		let e = this.state.shown(), t = this.last, n = this.session;
		for (let r of t) e.some((e) => e.skillId === r.skillId) || this.emit({
			type: "deactivated",
			skill_id: r.skillId,
			session_id: n
		});
		for (let r of [...e].reverse()) {
			let e = t.find((e) => e.skillId === r.skillId);
			!e || e.template !== r.template || e.index !== r.index || e.count !== r.count ? this.emit({
				type: "template",
				skill_id: r.skillId,
				template: r.template,
				data: r.data,
				session_id: n,
				index: r.index,
				page_count: r.count
			}) : Qn(e.data, r.data) || this.emit({
				type: "session_update",
				skill_id: r.skillId,
				data: r.data,
				session_id: n
			});
		}
		e.length && (!t.length || t[0].skillId !== e[0].skillId) && this.emit({
			type: "activated",
			skill_id: e[0].skillId,
			session_id: n
		}), !e.length && t.length && this.emit({
			type: "idle",
			session_id: n
		}), this.last = e.map((e) => ({
			...e,
			data: structuredClone(e.data)
		}));
	}
	fromCore(e) {
		if (!this.welcomed) return;
		let t;
		try {
			t = JSON.parse(e);
		} catch {
			return;
		}
		let r = String(t.type ?? "");
		(n(r) || r.startsWith("gui.ambient.") || r.startsWith("gui.player.media.service.") || Kn.test(r)) && this.emit({
			type: "status",
			event_name: r,
			data: t.data ?? {},
			session_id: this.session
		});
	}
}, er = class {
	url;
	ws;
	onMessage = () => {};
	onClose = () => {};
	constructor(e) {
		this.url = e;
	}
	open() {
		return new Promise((e, t) => {
			let n = new WebSocket(this.url);
			this.ws = n, n.onopen = () => e(), n.onerror = () => t(/* @__PURE__ */ Error(`could not open ${this.url}`)), n.onmessage = (e) => this.onMessage(String(e.data)), n.onclose = () => this.onClose();
		});
	}
	send(e) {
		this.ws?.send(e);
	}
	close() {
		this.ws?.close();
	}
};
function tr(e, t = {}) {
	let n = `ovos-gui-web-${Math.random().toString(36).slice(2, 8)}`, r = new er(e), i = {
		gui_id: n,
		framework: "qt5"
	}, a, o = new Promise((e) => a = e), s = {
		onMessage: () => {},
		onClose: () => {},
		async open() {
			let e = new er(await o);
			e.onMessage = (e) => s.onMessage(e), e.onClose = () => s.onClose(), await e.open(), s.send = (t) => e.send(t), s.close = () => e.close(), e.send(JSON.stringify({
				type: "mycroft.gui.connected",
				...i
			}));
		},
		send: () => {},
		close: () => {}
	}, c = new $n(s, r, t), l = c.open.bind(c);
	return c.open = async () => {
		let t = (t) => {
			let r = JSON.parse(t);
			if (r.type === "mycroft.gui.port" && r.data?.gui_id === n) {
				let t = new URL(e);
				a(`${t.protocol}//${t.hostname}:${r.data.port}/gui`);
			}
		};
		r.onMessage = t, await r.open(), r.send(JSON.stringify({
			type: "mycroft.gui.connected",
			data: i,
			context: {}
		}));
		let o = r.open.bind(r);
		r.open = async () => {}, await l(), r.open = o;
		let s = r.onMessage;
		r.onMessage = (e) => {
			t(e), s(e);
		};
	}, c;
}
// src/lib.ts
async function nr(e, t = "emkay") {
	let n = new Qe();
	return new $e(e, n, await at(t)), {
		express: (e, t) => n.express(e, t),
		controller: n
	};
}
export { Mn as COLOURWAYS, j as FACE_FORMAT, Qe as FaceController, $e as FaceView, Tn as Gui1Client, $n as LegacyBridge, Zn as LegacyState, kt as PAGE_FORMAT, Ot as SKILL_PAGES, cn as SLOTS, un as Shell, er as SocketChannel, sn as SpeechPage, Sn as WebSocketTransport, Vn as buildFace, tt as bundledFaces, It as checkPage, nr as faceOnly, Rn as faceParts, tr as legacyOverNetwork, at as loadFace, zn as mergeSpec, Wn as mount, Rt as pageTemplate, zt as pagesOverHttp, St as registerSkillPage, Lt as renderPage, I as resolveFace, Ut as setMapTiles, Xn as templateOf };

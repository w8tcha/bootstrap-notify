/*
* Project: Bootstrap Notify = v5.0.2
* Description: Turns standard Bootstrap toasts into "Growl-like" notifications.
* Author: Mouse0270 aka Robert McIntosh
* Fork by w8tcha
* License: MIT License
* Website: https://w8tcha.github.io/bootstrap-notify/
*/
import * as e from "bootstrap";
// src/bootstrap-notify.css?inline
var t = ".animated{animation-duration:1s;animation-fill-mode:both}@media (print),(prefers-reduced-motion:reduce){.animated{transition-duration:1ms!important;animation-duration:1ms!important;animation-iteration-count:1!important}}@keyframes fadeInDown{0%{opacity:0;transform:translateY(-100%)}to{opacity:1;transform:translate(0,0)}}.fadeInDown{animation-name:fadeInDown}@keyframes fadeOutUp{0%{opacity:1}to{opacity:0;transform:translateY(-100%)}}.fadeOutUp{animation-name:fadeOutUp}", 
// src/bootstrap-notify.ts
n = /* @__PURE__ */ new WeakMap(), r = function(e) {
	return e.Toast ?? e.default.Toast;
}(e), i = class {
	$ele = document.createElement("div");
	settings;
	_defaults;
	animations;
	notify;
	toast;
	timeout;
	remaining = 0;
	hovered = !1;
	focused = !1;
	closing = !1;
	constructor(e, t) {
		let n = {
			element: "body",
			type: "info",
			allow_dismiss: !0,
			allow_duplicates: !0,
			newest_on_top: !0,
			showProgressbar: !1,
			placement: {
				from: "top",
				align: "right"
			},
			delay: 5e3,
			timer: 1e3,
			mouse_over: "pause",
			animate: {
				enter: "animated fadeInDown",
				exit: "animated fadeOutUp"
			},
			onShow: null,
			onShown: null,
			onClose: null,
			onClosed: null,
			onClick: null,
			icon_type: "class",
			offset: {
				x: 0,
				y: 0
			},
			template: "<div data-notify=\"container\" class=\"toast fade m-3\" role=\"alert\" aria-live=\"assertive\" aria-atomic=\"true\"><div class=\"toast-header\"><span data-notify=\"icon\" class=\"me-2 text-{0}\"></span><strong class=\"me-auto fw-bold\" data-notify=\"title\">{1}</strong><button type=\"button\" class=\"ms-2 mb-1 btn-close\" data-bs-dismiss=\"toast\" data-notify=\"dismiss\" aria-label=\"Close\"></button></div><div class=\"toast-body\" data-notify=\"message\">{2}<div class=\"progress\" role=\"progressbar\" data-notify=\"progressbar\" aria-valuenow=\"0\" aria-valuemin=\"0\" aria-valuemax=\"100\"><div class=\"progress-bar bg-{0}\" style=\"width: 0%;\"></div></div></div>"
		}, r = { content: {
			message: (typeof e == "object" ? e.message : e) ?? "",
			title: typeof e == "object" && e.title ? e.title : "",
			icon: typeof e == "object" && e.icon ? e.icon : ""
		} };
		this.settings = c(n, r, t), this._defaults = n, this.settings.delay = Number(this.settings.delay) || 0, this.settings.timer = Number(this.settings.timer), this.settings.timer > 0 || (this.settings.timer = n.timer), this.animations = {
			start: "webkitAnimationStart oanimationstart MSAnimationStart animationstart",
			end: "webkitAnimationEnd oanimationend MSAnimationEnd animationend"
		}, typeof this.settings.offset == "number" && (this.settings.offset = {
			x: this.settings.offset,
			y: this.settings.offset
		}), (this.settings.allow_duplicates || !this.isDuplicateNotification(this)) && this.init();
	}
	isDuplicateNotification(e) {
		let { type: t, content: r } = e.settings;
		return Array.from(document.querySelectorAll("[data-notify=\"container\"]")).some((e) => {
			let i = n.get(e);
			return i !== void 0 && !i.closing && i.settings.type === t && i.settings.content.title.trim() === r.title.trim() && i.settings.content.message.trim() === r.message.trim();
		});
	}
	init() {
		(function() {
			if (document.querySelector("style[data-notify-styles]")) return;
			let e = document.createElement("style");
			e.dataset.notifyStyles = "", e.textContent = t, document.head.prepend(e);
		})(), this.buildNotify(), this.settings.content.icon && this.setIcon(this.settings.content.icon), n.set(this.$ele, this), this.notify = {
			$ele: this.$ele,
			close: () => this.close()
		}, this.bind(), this.placement(), this.remaining = this.settings.delay, this.startTimer();
	}
	update(e, t) {
		let n = typeof e == "string" ? { [e]: t } : e;
		for (let [e, t] of Object.entries(n)) {
			let n = String(t ?? "");
			switch (e) {
				case "type":
					this.updateType(n);
					break;
				case "icon":
					this.setIcon(n);
					break;
				case "progress":
					this.updateProgress(Number(t));
					break;
				default: this.updateElement(e, n);
			}
		}
	}
	buildNotify() {
		let e = this.settings.content, t = document.createElement("div");
		if (t.innerHTML = this.formatTemplate(this.settings.template, this.settings.type, e.title, e.message), this.$ele = t.firstElementChild, this.$ele.dataset.notifyPosition = `${this.settings.placement.from}-${this.settings.placement.align}`, this.$ele.dataset.bsDelay = this.settings.delay.toString(), !this.settings.allow_dismiss) {
			let e = this.$ele.querySelector("[data-notify=\"dismiss\"]");
			e && (e.style.display = "none");
		}
		this.settings.showProgressbar || this.$ele.querySelector("[data-notify=\"progressbar\"]")?.remove();
	}
	setIcon(e) {
		let t = this.$ele.querySelector("[data-notify=\"icon\"]"), n = this.settings.content.icon;
		if (this.settings.content.icon = e, !t) return;
		if (this.settings.icon_type?.toLowerCase() === "class") {
			t.classList.remove(...a(n)), t.classList.add(...a(e));
			return;
		}
		let r = t instanceof HTMLImageElement ? t : t.querySelector("img");
		r || (r = document.createElement("img"), r.alt = "Notify Icon", t.append(r)), r.src = e, r.classList.add("me-2");
	}
	placement() {
		let e = this.getContainer();
		this.$ele.classList.add(...a(this.settings.animate.enter)), this.settings.newest_on_top ? e.prepend(this.$ele) : e.append(this.$ele), this.$ele.addEventListener("shown.bs.toast", () => {
			setTimeout(() => {
				this.closing || this.settings.onShown?.call(this.$ele);
			}, o(this.$ele));
		}, { once: !0 }), this.toast = new r(this.$ele, { autohide: !1 }), this.toast.show(), this.settings.onShow?.call(this.$ele);
	}
	bind() {
		let e = Array.from(this.$ele.querySelectorAll("[data-notify=\"dismiss\"], [data-bs-dismiss=\"toast\"]"));
		e.forEach((e) => {
			e.closest(".toast") || e.removeAttribute("data-bs-dismiss"), e.addEventListener("click", () => this.close());
		}), this.$ele.addEventListener("hide.bs.toast", (e) => {
			e.target === this.$ele && (e.preventDefault(), this.close());
		}), this.settings.onClick && this.$ele.addEventListener("click", (t) => {
			!this.closing && !e.some((e) => e.contains(t.target)) && this.settings.onClick.call(this);
		}), this.$ele.dataset.hover = "false", this.$ele.addEventListener("mouseenter", () => this.setInteraction(!0, this.focused)), this.$ele.addEventListener("mouseleave", () => this.setInteraction(!1, this.focused)), this.$ele.addEventListener("focusin", () => this.setInteraction(this.hovered, !0)), this.$ele.addEventListener("focusout", (e) => {
			this.setInteraction(this.hovered, this.$ele.contains(e.relatedTarget));
		});
	}
	close() {
		if (this.closing || !this.notify) return;
		this.closing = !0, clearTimeout(this.timeout), this.$ele.dataset.closing = "true", this.settings.onClose?.call(this.$ele);
		let e = getComputedStyle(this.$ele).animationName;
		this.$ele.classList.remove(...a(this.settings.animate.enter)), this.$ele.classList.add(...a(this.settings.animate.exit));
		let t = getComputedStyle(this.$ele).animationName === e ? 0 : o(this.$ele);
		t > 0 ? setTimeout(() => this.remove(), t) : this.remove();
	}
	formatTemplate(...e) {
		return e[0].replace(/(\{\{\d\}\}|\{\d\})/g, (t) => t.substring(0, 2) === "{{" ? t : e[parseInt(t.match(/\d/)[0]) + 1] ?? "");
	}
	remove() {
		let { $ele: e, toast: t } = this;
		e.dispatchEvent(new Event("hidden.bs.toast", { bubbles: !0 })), e.remove();
		let n = () => setTimeout(() => t?.dispose());
		e.classList.contains("showing") ? e.addEventListener("shown.bs.toast", n, { once: !0 }) : n(), this.settings.onClosed?.call(e);
	}
	getContainer() {
		let { from: e, align: t } = this.settings.placement, { x: n, y: r } = this.settings.offset, i = document.querySelector(this.settings.element) ?? document.body, a = [
			e,
			t,
			n,
			r
		].join(" "), o = Array.from(i.children).find((e) => e instanceof HTMLElement && e.dataset.notifyContainer === a);
		if (o) return o;
		let s = document.createElement("div");
		switch (s.dataset.notifyContainer = a, s.classList.add("toast-container", i === document.body ? "position-fixed" : "position-absolute"), e) {
			case "top":
				s.classList.add("top-0"), r && (s.style.marginTop = `${r}px`);
				break;
			case "bottom": s.classList.add("bottom-0"), r && (s.style.marginBottom = `${r}px`);
		}
		switch (t) {
			case "left":
				s.classList.add("start-0"), n && (s.style.marginLeft = `${n}px`);
				break;
			case "right":
				s.classList.add("end-0"), n && (s.style.marginRight = `${n}px`);
				break;
			case "center": s.classList.add("start-50", "translate-middle-x");
		}
		return i.append(s), s;
	}
	setInteraction(e, t) {
		let n = this.hovered || this.focused;
		this.hovered = e, this.focused = t, this.$ele.dataset.hover = String(e), n !== (e || t) && this.settings.mouse_over === "pause" && this.startTimer();
	}
	startTimer() {
		let { delay: e, timer: t, mouse_over: n } = this.settings;
		if (clearTimeout(this.timeout), this.closing || e <= 0 || n === "pause" && (this.hovered || this.focused)) return;
		let r = t < e && this.remaining > 0 ? Math.min(t, this.remaining) : t;
		this.$ele.dataset.notifyDelay = this.remaining.toString(), this.timeout = setTimeout(() => {
			this.remaining -= r, this.renderProgress((e - this.remaining) / e * 100), this.remaining <= 0 ? this.close() : this.startTimer();
		}, r);
	}
	renderProgress(e) {
		let t = this.$ele.querySelector("[data-notify=\"progressbar\"]"), n = Math.min(100, Math.max(0, e)).toString();
		t?.setAttribute("aria-valuenow", n);
		let r = t?.querySelector(":scope > div");
		r && (r.style.width = `${n}%`);
	}
	updateProgress(e) {
		Number.isFinite(e) && (this.renderProgress(e), this.remaining = this.settings.delay * (1 - Math.min(100, Math.max(0, e)) / 100), this.startTimer());
	}
	updateElement(e, t) {
		let n = this.settings.content;
		(e === "title" || e === "message") && (n[e] = t);
		let r = this.$ele.querySelector(`[data-notify="${e}"]`);
		if (!r) return;
		let i = r.querySelector("[data-notify=\"progressbar\"]");
		r.innerHTML = t, i && r.append(i);
	}
	updateType(e) {
		let t = this.settings.type;
		this.settings.type = e;
		let n = this.settings.template.replace(/\{\{\d\}\}/g, "").match(/[^\s"'<>=]*\{0\}[^\s"'<>=]*/g) ?? [];
		[this.$ele, ...this.$ele.querySelectorAll("*")].filter((e) => !this.isUserContent(e)).forEach((r) => {
			n.forEach((n) => {
				let i = a(n.split("{0}").join(t));
				i.length && i.every((e) => r.classList.contains(e)) && (r.classList.remove(...i), r.classList.add(...a(n.split("{0}").join(e))));
			});
		});
	}
	isUserContent(e) {
		let t = e.parentElement?.closest("[data-notify=\"title\"], [data-notify=\"message\"]");
		return !!t && this.$ele.contains(t) && !e.closest("[data-notify=\"progressbar\"]");
	}
};
function a(e) {
	return (e ?? "").split(/\s+/).filter(Boolean);
}
function o(e) {
	let t = getComputedStyle(e), n = (e) => e.split(",").map((e) => parseFloat(e) || 0), r = (t.animationName || "none").split(",").map((e) => e.trim()), i = n(t.animationDuration), a = n(t.animationDelay), o = t.animationIterationCount.split(",").map((e) => parseFloat(e));
	return Math.max(...r.map((e, t) => {
		if (e === "none") return 0;
		let n = o[t % o.length];
		return (a[t % a.length] + i[t % i.length] * (Number.isFinite(n) ? n : 1)) * 1e3;
	}));
}
function s(e) {
	return Object.prototype.toString.call(e) === "[object Object]";
}
function c(...e) {
	let t = {};
	for (let n of e) for (let [e, r] of Object.entries(n ?? {})) r === void 0 || r === null && s(t[e]) || (t[e] = s(r) ? c(s(t[e]) ? t[e] : {}, r) : r);
	return t;
}
export { i as default };

//# sourceMappingURL=bootstrap-notify.js.map
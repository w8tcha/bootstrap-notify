/*
* Project: Bootstrap Notify
* Description: Turns standard Bootstrap toasts into "Growl-like" notifications.
* Author: Mouse0270 aka Robert McIntosh
* Fork by w8tcha
* License: MIT License
* Website: https://w8tcha.github.io/bootstrap-notify/
*/

import css from './bootstrap-notify.css?inline';
import * as bootstrap from 'bootstrap';
import NotifyContent from './Interfaces/NotifyContent.ts';
import { NotifyOptions, NotifyUserOptions } from './Types/NotifyOptions.ts';

// Maps a notification element to its instance, used to detect duplicates
const instances = new WeakMap<Element, Notify>();

const Toast = getToast(bootstrap);

export default class Notify {
	$ele: HTMLElement = document.createElement('div');
	settings: NotifyOptions;
	_defaults: NotifyOptions;
	animations: { start: string; end: string };
	notify?: { $ele: HTMLElement; close: () => void };

	private toast?: bootstrap.Toast;
	private timeout?: ReturnType<typeof setTimeout>;
	private remaining = 0;
	private hovered = false;
	private focused = false;
	private closing = false;

	constructor(content: string | NotifyContent,
		options?: NotifyUserOptions) {

		// Create the defaults once
		const defaults: NotifyOptions = {
			element: 'body',
			type: 'info',
			allow_dismiss: true,
			allow_duplicates: true,
			newest_on_top: true,
			showProgressbar: false,
			placement: { from: 'top', align: 'right' },
			delay: 5000,
			timer: 1000,
			mouse_over: 'pause',
			animate: { enter: 'animated fadeInDown', exit: 'animated fadeOutUp' },
			onShow: null,
			onShown: null,
			onClose: null,
			onClosed: null,
			onClick: null,
			icon_type: 'class',
			offset: { x: 0, y: 0 },
			template: [
				'<div data-notify="container" class="toast fade m-3" role="alert" aria-live="assertive" aria-atomic="true">',
				'<div class="toast-header">',
				'<span data-notify="icon" class="me-2 text-{0}"></span>',
				'<strong class="me-auto fw-bold" data-notify="title">{1}</strong>',
				'<button type="button" class="ms-2 mb-1 btn-close" data-bs-dismiss="toast" data-notify="dismiss" aria-label="Close">',
				'</button>',
				'</div>',
				'<div class="toast-body" data-notify="message">',
				'{2}',
				'<div class="progress" role="progressbar" data-notify="progressbar" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">',
				'<div class="progress-bar bg-{0}" style="width: 0%;"></div>',
				'</div>',
				'</div>'
			].join('')
		};

		// Setup Content of Notify
		const contentObj = {
			content: {
				message: (typeof content === 'object' ? content.message : content) ?? '',
				title: typeof content === 'object' && content.title ? content.title : '',
				icon: typeof content === 'object' && content.icon ? content.icon : ''
			}
		};

		this.settings = merge(defaults, contentObj, options) as NotifyOptions;
		this._defaults = defaults;

		// Values read from form fields arrive as strings
		this.settings.delay = Number(this.settings.delay) || 0;
		this.settings.timer = Number(this.settings.timer);
		if (!(this.settings.timer > 0)) {
			this.settings.timer = defaults.timer;
		}

		this.animations = {
			start: 'webkitAnimationStart oanimationstart MSAnimationStart animationstart',
			end: 'webkitAnimationEnd oanimationend MSAnimationEnd animationend'
		};

		if (typeof this.settings.offset === 'number') {
			this.settings.offset = { x: this.settings.offset, y: this.settings.offset };
		}

		//if duplicate messages are not allowed, then only continue if this new message is not a duplicate of one that it already showing
		if (this.settings.allow_duplicates || !this.isDuplicateNotification(this)) {
			this.init();
		}
	}

	isDuplicateNotification(notification: Notify): boolean {
		const { type, content } = notification.settings;

		// Compare the original input, the browser may serialize it differently (<br /> becomes <br> for example)
		return Array.from(document.querySelectorAll('[data-notify="container"]')).some((container) => {
			const other = instances.get(container);

			return other !== undefined &&
				!other.closing &&
				other.settings.type === type &&
				other.settings.content!.title!.trim() === content!.title!.trim() &&
				other.settings.content!.message.trim() === content!.message.trim();
		});
	}

	init(): void {
		injectStyles();

		this.buildNotify();
		if (this.settings.content!.icon) {
			this.setIcon(this.settings.content!.icon);
		}

		instances.set(this.$ele, this);

		this.notify = {
			$ele: this.$ele,
			close: () => this.close()
		};

		this.bind();
		this.placement();

		this.remaining = this.settings.delay!;
		this.startTimer();
	}

	update(command: string | Record<string, string | number>, update?: string | number): void {
		const commands = typeof command === 'string' ? { [command]: update } : command;

		for (const [cmd, value] of Object.entries(commands)) {
			const text = String(value ?? '');

			switch (cmd) {
				case 'type':
					this.updateType(text);
					break;
				case 'icon':
					this.setIcon(text);
					break;
				case 'progress':
					this.updateProgress(Number(value));
					break;
				default:
					this.updateElement(cmd, text);
			}
		}
	}

	buildNotify(): void {
		const content = this.settings.content!;

		const div = document.createElement('div');

		div.innerHTML = this.formatTemplate(this.settings.template!,
			this.settings.type,
			content.title,
			content.message);

		// The template may start with whitespace, so skip text nodes
		this.$ele = div.firstElementChild as HTMLElement;
		this.$ele.dataset.notifyPosition = `${this.settings.placement!.from}-${this.settings.placement!.align}`;
		this.$ele.dataset.bsDelay = this.settings.delay!.toString();

		if (!this.settings.allow_dismiss) {
			const dismissElement = this.$ele.querySelector<HTMLElement>('[data-notify="dismiss"]');
			if (dismissElement) dismissElement.style.display = 'none';
		}

		if (!this.settings.showProgressbar) {
			this.$ele.querySelector('[data-notify="progressbar"]')?.remove();
		}
	}

	setIcon(icon: string): void {
		const slot = this.$ele.querySelector<HTMLElement>('[data-notify="icon"]');
		const previous = this.settings.content!.icon;

		this.settings.content!.icon = icon;

		// Custom templates do not need to have an icon
		if (!slot) return;

		if (this.settings.icon_type?.toLowerCase() === 'class') {
			slot.classList.remove(...tokens(previous));
			slot.classList.add(...tokens(icon));
			return;
		}

		let image = slot instanceof HTMLImageElement ? slot : slot.querySelector('img');

		if (!image) {
			image = document.createElement('img');
			image.alt = 'Notify Icon';
			slot.append(image);
		}

		image.src = icon;
		image.classList.add('me-2');
	}

	placement(): void {
		const container = this.getContainer();

		this.$ele.classList.add(...tokens(this.settings.animate.enter));

		if (this.settings.newest_on_top) {
			container.prepend(this.$ele);
		} else {
			container.append(this.$ele);
		}

		this.$ele.addEventListener('shown.bs.toast',
			() => {
				setTimeout(() => {
						if (!this.closing) {
							this.settings.onShown?.call(this.$ele);
						}
					},
					animationTime(this.$ele));
			},
			{ once: true });

		// The countdown is handled by startTimer(), a second one inside of bootstrap would interfere with it
		this.toast = new Toast(this.$ele, { autohide: false });
		this.toast.show();

		this.settings.onShow?.call(this.$ele);
	}

	bind(): void {
		const dismiss = Array.from(
			this.$ele.querySelectorAll<HTMLElement>('[data-notify="dismiss"], [data-bs-dismiss="toast"]'));

		dismiss.forEach((element) => {
			// Bootstrap throws an error if the element is not inside of a .toast
			if (!element.closest('.toast')) {
				element.removeAttribute('data-bs-dismiss');
			}

			element.addEventListener('click', () => this.close());
		});

		// Let close() handle it when bootstrap wants to hide the toast (dismiss button, Toast.hide())
		this.$ele.addEventListener('hide.bs.toast',
			(event) => {
				if (event.target === this.$ele) {
					event.preventDefault();
					this.close();
				}
			});

		if (this.settings.onClick) {
			this.$ele.addEventListener('click',
				(event) => {
					if (!this.closing && !dismiss.some((element) => element.contains(event.target as Node))) {
						this.settings.onClick!.call(this);
					}
				});
		}

		this.$ele.dataset.hover = 'false';

		this.$ele.addEventListener('mouseenter', () => this.setInteraction(true, this.focused));
		this.$ele.addEventListener('mouseleave', () => this.setInteraction(false, this.focused));
		this.$ele.addEventListener('focusin', () => this.setInteraction(this.hovered, true));
		this.$ele.addEventListener('focusout',
			(event) => {
				this.setInteraction(this.hovered, this.$ele.contains(event.relatedTarget as Node | null));
			});
	}

	close(): void {
		// Nothing to close if it is already closing, or was never shown because it is a duplicate
		if (this.closing || !this.notify) return;

		this.closing = true;
		clearTimeout(this.timeout);

		this.$ele.dataset.closing = 'true';

		this.settings.onClose?.call(this.$ele);

		const before = getComputedStyle(this.$ele).animationName;

		this.$ele.classList.remove(...tokens(this.settings.animate.enter));
		this.$ele.classList.add(...tokens(this.settings.animate.exit));

		// Without a new animation there is nothing to wait for
		const duration = getComputedStyle(this.$ele).animationName === before ? 0 : animationTime(this.$ele);

		if (duration > 0) {
			setTimeout(() => this.remove(), duration);
		} else {
			this.remove();
		}
	}

	formatTemplate(...args: any[]): string {
		const string: string = args[0];
		return string.replace(/(\{\{\d\}\}|\{\d\})/g,
			(str: string) => {
				if (str.substring(0, 2) === '{{') return str;
				const num = parseInt(str.match(/\d/)![0]);
				return args[num + 1] ?? '';
			});
	}

	private remove(): void {
		const { $ele, toast } = this;

		// bootstrap does not send this event, because its own hide() was prevented
		$ele.dispatchEvent(new Event('hidden.bs.toast', { bubbles: true }));
		$ele.remove();

		// bootstrap throws an error if the toast is disposed before its show() or an event handler has finished
		const dispose = () => setTimeout(() => toast?.dispose());

		if ($ele.classList.contains('showing')) {
			$ele.addEventListener('shown.bs.toast', dispose, { once: true });
		} else {
			dispose();
		}

		this.settings.onClosed?.call($ele);
	}

	// Get the container for the element, placement and offset of this notification
	private getContainer(): HTMLElement {
		const { from, align } = this.settings.placement!;
		const { x, y } = this.settings.offset as { x: number; y: number };
		const parent = document.querySelector<HTMLElement>(this.settings.element!) ?? document.body;
		const key = [from, align, x, y].join(' ');

		const existing = Array.from(parent.children).find((child): child is HTMLElement =>
			child instanceof HTMLElement && child.dataset.notifyContainer === key);

		if (existing) return existing;

		const container = document.createElement('div');

		container.dataset.notifyContainer = key;
		container.classList.add('toast-container', parent === document.body ? 'position-fixed' : 'position-absolute');

		switch (from) {
			case 'top':
				container.classList.add('top-0');
				if (y) container.style.marginTop = `${y}px`;
				break;
			case 'bottom':
				container.classList.add('bottom-0');
				if (y) container.style.marginBottom = `${y}px`;
				break;
		}

		switch (align) {
			case 'left':
				container.classList.add('start-0');
				if (x) container.style.marginLeft = `${x}px`;
				break;
			case 'right':
				container.classList.add('end-0');
				if (x) container.style.marginRight = `${x}px`;
				break;
			case 'center':
				container.classList.add('start-50', 'translate-middle-x');
				break;
		}

		parent.append(container);

		return container;
	}

	private setInteraction(hovered: boolean, focused: boolean): void {
		const wasPaused = this.hovered || this.focused;

		this.hovered = hovered;
		this.focused = focused;
		this.$ele.dataset.hover = String(hovered);

		if (wasPaused !== (hovered || focused) && this.settings.mouse_over === 'pause') {
			this.startTimer();
		}
	}

	// Start the next tick, or stop the countdown while it is paused. An interrupted tick starts over.
	private startTimer(): void {
		const { delay, timer, mouse_over } = this.settings;

		clearTimeout(this.timeout);

		if (this.closing || delay! <= 0 || (mouse_over === 'pause' && (this.hovered || this.focused))) return;

		// The last tick can be shorter, but never close before the timer has run once
		const step = timer < delay! && this.remaining > 0 ? Math.min(timer, this.remaining) : timer;

		this.$ele.dataset.notifyDelay = this.remaining.toString();

		this.timeout = setTimeout(() => {
				this.remaining -= step;
				this.renderProgress(((delay! - this.remaining) / delay!) * 100);

				if (this.remaining <= 0) {
					this.close();
				} else {
					this.startTimer();
				}
			},
			step);
	}

	private renderProgress(percent: number): void {
		const bar = this.$ele.querySelector<HTMLElement>('[data-notify="progressbar"]');
		const value = Math.min(100, Math.max(0, percent)).toString();

		bar?.setAttribute('aria-valuenow', value);

		const inner = bar?.querySelector<HTMLElement>(':scope > div');
		if (inner) inner.style.width = `${value}%`;
	}

	private updateProgress(percent: number): void {
		if (!Number.isFinite(percent)) return;

		this.renderProgress(percent);

		// Continue the countdown from the new position
		this.remaining = this.settings.delay! * (1 - Math.min(100, Math.max(0, percent)) / 100);
		this.startTimer();
	}

	private updateElement(name: string, html: string): void {
		const content = this.settings.content!;

		if (name === 'title' || name === 'message') {
			content[name] = html;
		}

		const element = this.$ele.querySelector<HTMLElement>(`[data-notify="${name}"]`);
		if (!element) return;

		// The progress bar is inside of the message, so keep it
		const progressbar = element.querySelector('[data-notify="progressbar"]');

		element.innerHTML = html;
		if (progressbar) element.append(progressbar);
	}

	private updateType(type: string): void {
		const previous = this.settings.type!;
		this.settings.type = type;

		// All classes of the template which contain the type, for example text-{0}
		const classes = this.settings.template!.replace(/\{\{\d\}\}/g, '').match(/[^\s"'<>=]*\{0\}[^\s"'<>=]*/g) ?? [];

		[this.$ele, ...this.$ele.querySelectorAll('*')]
			.filter((element) => !this.isUserContent(element))
			.forEach((element) => {
				classes.forEach((name) => {
					const old = tokens(name.split('{0}').join(previous));

					if (old.length && old.every((token) => element.classList.contains(token))) {
						element.classList.remove(...old);
						element.classList.add(...tokens(name.split('{0}').join(type)));
					}
				});
			});
	}

	// Check if the element comes from the title or message, and not from the template
	private isUserContent(element: Element): boolean {
		const slot = element.parentElement?.closest('[data-notify="title"], [data-notify="message"]');

		return !!slot && this.$ele.contains(slot) && !element.closest('[data-notify="progressbar"]');
	}
}

// Node.js only provides the default export of bootstrap, because it is a CommonJS module there
function getToast(module: any): typeof bootstrap.Toast {
	return module.Toast ?? module.default.Toast;
}

// Add the animations to the page, before all other styles so that they can be overridden
function injectStyles(): void {
	if (document.querySelector('style[data-notify-styles]')) return;

	const style = document.createElement('style');

	style.dataset.notifyStyles = '';
	style.textContent = css;
	document.head.prepend(style);
}

function tokens(classes?: string | null): string[] {
	return (classes ?? '').split(/\s+/).filter(Boolean);
}

// Get the time in milliseconds until all css animations of the element are finished
function animationTime(element: Element): number {
	const style = getComputedStyle(element);
	const list = (value: string) => value.split(',').map((item) => parseFloat(item) || 0);
	const names = (style.animationName || 'none').split(',').map((name) => name.trim());
	const durations = list(style.animationDuration);
	const delays = list(style.animationDelay);
	const counts = style.animationIterationCount.split(',').map((count) => parseFloat(count));

	return Math.max(...names.map((name, i) => {
		if (name === 'none') return 0;

		const count = counts[i % counts.length];

		// Do not wait for endless animations, one iteration is enough
		return (delays[i % delays.length] + durations[i % durations.length] * (Number.isFinite(count) ? count : 1)) * 1000;
	}));
}

function isPlainObject(value: unknown): value is Record<string, any> {
	return Object.prototype.toString.call(value) === '[object Object]';
}

// Deep merge the objects into a new one. Empty values do not override the default of a nested object.
function merge(...objects: any[]): Record<string, any> {
	const merged: Record<string, any> = {};

	for (const object of objects) {
		for (const [key, value] of Object.entries(object ?? {})) {
			if (value === undefined || (value === null && isPlainObject(merged[key]))) continue;

			merged[key] = isPlainObject(value) ? merge(isPlainObject(merged[key]) ? merged[key] : {}, value) : value;
		}
	}

	return merged;
}

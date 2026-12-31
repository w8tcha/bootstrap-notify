import { describe, expect, it, vi } from 'vitest';
import Notify from '../src/bootstrap-notify.ts';
import { ALERT, containers, shown, find } from './helpers.ts';

describe('update', () => {
	it('changes the type of the template, but not of the message', () => {
		const notify = new Notify('<i class="text-info">a</i>', { type: 'info', showProgressbar: true });

		notify.update({ type: 'success', title: 'T' });
		expect(find(notify, 'title').textContent).toBe('T');
		expect(find(notify, 'icon').className).toBe('me-2 text-success');
		expect(notify.$ele.querySelector('.progress-bar')!.className).toBe('progress-bar bg-success');
		expect(find(notify, 'message').querySelector('i')!.className).toBe('text-info');
	});

	it('changes the type of the container', () => {
		const notify = new Notify('a', { template: ALERT });
		notify.update('type', 'danger');
		expect(notify.$ele.classList).toContain('alert-danger');
		expect(notify.$ele.classList).not.toContain('alert-info');
	});

	it('changes the class of a font icon', () => {
		const notify = new Notify({ message: 'a', icon: 'fa fa-a' });
		notify.update('icon', 'fa fa-b');
		expect(find(notify, 'icon').className).toBe('me-2 text-info fa fa-b');
		expect(find(notify, 'icon').textContent).toBe('');
	});

	it('changes the source of an image icon', () => {
		const notify = new Notify({ message: 'a', icon: 'data:,a' }, { icon_type: 'image' });
		notify.update('icon', 'data:,b');

		const images = notify.$ele.querySelectorAll('img');
		expect(images).toHaveLength(1);
		expect(images[0].src).toBe('data:,b');
	});

	it('ignores unknown elements', () => {
		const notify = new Notify('a');
		const html = notify.$ele.innerHTML;
		notify.update('unknown', 'b');
		expect(notify.$ele.innerHTML).toBe(html);
	});
});

describe('duplicates', () => {
	it.each(['a', 'a<br />b', 'Tom & Jerry', "<a href='#'>a</a>"])('are not shown for %s', (message) => {
		const options = { allow_duplicates: false, showProgressbar: true };
		new Notify(message, options);
		new Notify(message, options);
		expect(shown()).toHaveLength(1);
	});

	it('are shown again after the first one is closed', async () => {
		const options = { allow_duplicates: false, delay: 100, timer: 100 };
		const first = new Notify('a', options);
		await vi.waitFor(() => expect(first.$ele.isConnected).toBe(false));

		// Also while the exit animation is running
		new Notify('a', options).close();
		expect(new Notify('a', options).$ele.isConnected).toBe(true);
	});

	it('compare the type and the updated message', () => {
		const first = new Notify('a', { allow_duplicates: false });
		new Notify('a', { allow_duplicates: false, type: 'danger' });
		expect(shown()).toHaveLength(2);
		first.update('message', 'b');
		new Notify('b', { allow_duplicates: false });
		expect(shown()).toHaveLength(2);
	});

	it('do not run onClose', () => {
		const onClose = vi.fn();
		new Notify('a');
		new Notify('a', { allow_duplicates: false, onClose }).close();
		expect(onClose).not.toHaveBeenCalled();
	});
});

describe('placement', () => {
	it('does not move existing notifications', () => {
		const first = new Notify('a', { placement: { from: 'top', align: 'left' } });
		const before = first.$ele.parentElement!.className;
		const second = new Notify('b', { placement: { from: 'bottom', align: 'center' } });

		expect(first.$ele.parentElement!.className).toBe(before);
		expect(second.$ele.parentElement!.className)
			.toBe('toast-container position-fixed bottom-0 start-50 translate-middle-x');
	});

	it('shares the container for the same placement and respects newest_on_top', () => {
		const a = new Notify('a');
		const b = new Notify('b');
		const c = new Notify('c', { newest_on_top: false });

		expect(containers()).toHaveLength(1);
		expect(Array.from(shown())).toEqual([b.$ele, a.$ele, c.$ele]);
	});

	it('does not use the container of the page', () => {
		document.body.innerHTML = '<div class="toast-container my-app position-absolute bottom-0"></div>';
		new Notify('a');
		expect(document.querySelector('.my-app')!.className).toBe('toast-container my-app position-absolute bottom-0');
		expect(document.querySelector('.my-app')!.children).toHaveLength(0);
	});

	it('uses the element, or the body if it does not exist', () => {
		document.body.innerHTML = '<div id="host"></div>';
		new Notify('a');
		const inHost = new Notify('b', { element: '#host' });
		const missing = new Notify('c', { element: '#missing' });

		expect(inHost.$ele.parentElement!.parentElement!.id).toBe('host');
		expect(inHost.$ele.parentElement!.classList).toContain('position-absolute');
		expect(missing.$ele.parentElement!.parentElement).toBe(document.body);
	});

	it('applies the offset', () => {
		const top = new Notify('a', { offset: 30 }).$ele.parentElement!.style;
		const bottom = new Notify('b', {
			offset: { x: 10, y: 20 },
			placement: { from: 'bottom', align: 'left' }
		}).$ele.parentElement!.style;

		expect([top.marginTop, top.marginRight]).toEqual(['30px', '30px']);
		expect([bottom.marginBottom, bottom.marginLeft]).toEqual(['20px', '10px']);
	});
});

describe('options and templates', () => {
	it('keeps the defaults of partial and empty options', () => {
		const { settings } = new Notify('a', {
			placement: { from: 'bottom' },
			animate: { exit: 'x' },
			offset: { y: 5 },
			delay: undefined
		});

		expect(settings.placement).toEqual({ from: 'bottom', align: 'right' });
		expect(settings.animate).toEqual({ enter: 'animated fadeInDown', exit: 'x' });
		expect(settings.offset).toEqual({ x: 0, y: 5 });
		expect(settings.delay).toBe(5000);
	});

	it('accepts values from form fields', () => {
		expect(new Notify('a', { delay: '300' as any }).settings.delay).toBe(300);
		expect(new Notify('a', { delay: '' as any }).settings.delay).toBe(0);
		expect(new Notify('a', { timer: 0 }).settings.timer).toBe(1000);
	});

	it('handles whitespace, unknown placeholders and a missing icon element', () => {
		const notify = new Notify({ message: 'a', icon: 'x' }, {
			template: '\n\t<div data-notify="container" class="toast">{2}{9}{{0}}</div>'
		});
		expect(notify.$ele.textContent).toBe('a{{0}}');
	});

	it('does not show undefined for a missing message', () => {
		expect(find(new Notify({ title: 'a' } as any), 'message').textContent).toBe('');
	});

	it('keeps the classes of an image in the template', () => {
		const notify = new Notify({ message: 'a', icon: 'data:,a' }, {
			icon_type: 'image',
			template: '<div data-notify="container"><img data-notify="icon" class="rounded"></div>'
		});
		expect(find(notify, 'icon').className).toBe('rounded me-2');
	});

	it('hides the dismiss button', () => {
		expect(find(new Notify('a', { allow_dismiss: false }), 'dismiss').style.display).toBe('none');
	});

	it('adds the styles only once', () => {
		new Notify('a');
		new Notify('b');
		expect(document.querySelectorAll('style[data-notify-styles]')).toHaveLength(1);
	});
});

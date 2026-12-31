import * as bootstrap from 'bootstrap';
import { describe, expect, it, vi } from 'vitest';
import Notify from '../src/bootstrap-notify.ts';
import { ALERT, none, sleep, find } from './helpers.ts';

describe('closing', () => {
	it('closes after the delay, runs all callbacks in order and removes the element', async () => {
		const log: string[] = [];
		const notify = new Notify('a', {
			delay: 400,
			timer: 100,
			onShow() { log.push('show'); },
			onShown() { log.push('shown'); },
			onClose() { log.push('close'); },
			onClosed() { log.push('closed'); }
		});

		expect(log).toEqual(['show']);
		await sleep(300);
		expect(log).toEqual(['show', 'shown']);
		expect(getComputedStyle(notify.$ele).display).toBe('block');

		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false));
		expect(log).toEqual(['show', 'shown', 'close', 'closed']);
	});

	it.each([0, -1])('stays open with a delay of %i', async (delay) => {
		const notify = new Notify('a', { delay });

		await sleep(600);
		expect(notify.$ele.isConnected).toBe(true);
		expect(getComputedStyle(notify.$ele).display).toBe('block');
		expect(getComputedStyle(notify.$ele).opacity).toBe('1');
	});

	it('does not close before the timer has run once', async () => {
		const notify = new Notify('a', { delay: 50, timer: 400, animate: none });

		await sleep(250);
		expect(notify.$ele.isConnected).toBe(true);
		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false));
	});

	it('removes notifications which are not a .toast', async () => {
		const notify = new Notify('a', { delay: 200, timer: 100, template: ALERT });

		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false));
	});

	it('plays the exit animation', async () => {
		const notify = new Notify('a', { delay: 0 });
		await sleep(200);
		notify.close();

		const style = getComputedStyle(notify.$ele);
		expect(style.animationName).toBe('fadeOutUp');
		expect(style.display).toBe('block');
		await sleep(50);
		expect(Number(style.opacity)).toBeLessThan(1);
		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false));
	});

	it('removes the element at once without an exit animation', () => {
		const notify = new Notify('a', { animate: none });
		notify.close();
		expect(notify.$ele.isConnected).toBe(false);
	});

	it('does not wait for endless animations', async () => {
		const notify = new Notify('a', { delay: 0 });
		notify.$ele.style.animationIterationCount = 'infinite';
		notify.close();
		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false));
	});

	it('runs the callbacks only once', async () => {
		const onClose = vi.fn();
		const onClosed = vi.fn();
		const notify = new Notify('a', { delay: 300, timer: 100, onClose, onClosed });

		await sleep(200);
		find(notify, 'dismiss').click();
		notify.close();
		notify.notify!.close();
		await sleep(400);
		expect(onClose).toHaveBeenCalledTimes(1);
		expect(onClosed).toHaveBeenCalledTimes(1);
	});

	it.each([['at once', 0], ['later', 300]])('disposes the bootstrap toast if it is dismissed %s', async (_, wait) => {
		const hidden = vi.fn();
		document.addEventListener('hidden.bs.toast', hidden, { once: true });

		const notify = new Notify('a', { animate: none });
		await sleep(wait);
		expect(bootstrap.Toast.getInstance(notify.$ele)).not.toBeNull();
		find(notify, 'dismiss').click();
		expect(notify.$ele.isConnected).toBe(false);
		expect(hidden).toHaveBeenCalledTimes(1);
		await vi.waitFor(() => expect(bootstrap.Toast.getInstance(notify.$ele)).toBeNull());
	});

	it('closes when bootstrap hides the toast', async () => {
		const onClose = vi.fn();
		const notify = new Notify('a', { delay: 0, animate: none, onClose });

		await sleep(200);
		bootstrap.Toast.getInstance(notify.$ele)!.hide();
		expect(onClose).toHaveBeenCalledTimes(1);
		expect(notify.$ele.isConnected).toBe(false);
	});

	it('can be dismissed if a custom template is not a .toast', () => {
		const notify = new Notify('a', {
			animate: none,
			template: '<div data-notify="container" class="alert">{2}<button data-bs-dismiss="toast">x</button></div>'
		});

		notify.$ele.querySelector('button')!.click();
		expect(notify.$ele.isConnected).toBe(false);
	});

	it('does not run onShown if it is closed before', async () => {
		const onShown = vi.fn();
		new Notify('a', { onShown }).close();
		await sleep(400);
		expect(onShown).not.toHaveBeenCalled();
	});
});

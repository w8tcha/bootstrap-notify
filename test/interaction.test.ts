import { describe, expect, it, vi } from 'vitest';
import Notify from '../src/bootstrap-notify.ts';
import { ALERT, none, sleep, find, barWidth } from './helpers.ts';

describe('interaction', () => {
	it('pauses while hovered and continues from the last tick', async () => {
		const notify = new Notify('a', { delay: 600, timer: 100, animate: none });

		await sleep(450);
		notify.$ele.dispatchEvent(new MouseEvent('mouseenter'));
		expect(notify.$ele.dataset.hover).toBe('true');
		await sleep(500);
		expect(notify.$ele.isConnected).toBe(true);

		const left = performance.now();
		notify.$ele.dispatchEvent(new MouseEvent('mouseleave'));
		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false), { interval: 10 });
		expect(performance.now() - left).toBeLessThan(500);
	});

	it('pauses while it has the focus', async () => {
		const notify = new Notify('a', { delay: 200, timer: 100, animate: none });

		find(notify, 'dismiss').focus();
		await sleep(400);
		expect(notify.$ele.isConnected).toBe(true);
		find(notify, 'dismiss').blur();
		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false));
	});

	it('does not pause if mouse_over is null', async () => {
		const notify = new Notify('a', { delay: 200, timer: 100, animate: none, mouse_over: null });

		notify.$ele.dispatchEvent(new MouseEvent('mouseenter'));
		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false), { timeout: 500 });
	});

	it('runs onClick, but not for the dismiss button', () => {
		const onClick = vi.fn();
		const notify = new Notify('a', { onClick });

		find(notify, 'message').click();
		expect(onClick).toHaveBeenCalledTimes(1);
		find(notify, 'dismiss').click();
		expect(onClick).toHaveBeenCalledTimes(1);
	});
});

describe('progress bar', () => {
	it('counts up and survives a message update', async () => {
		const notify = new Notify('a', { delay: 1000, timer: 200, showProgressbar: true });

		await sleep(500);
		expect(barWidth(notify)).toBe('40%');
		notify.update('message', '<b>b</b>');
		expect(find(notify, 'message').querySelector('b')!.textContent).toBe('b');
		await sleep(200);
		expect(barWidth(notify)).toBe('60%');
		expect(find(notify, 'progressbar').getAttribute('aria-valuenow')).toBe('60');
	});

	it('is not needed in a custom template', async () => {
		const notify = new Notify('a', { delay: 200, timer: 50, showProgressbar: true, template: ALERT });
		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false));
	});

	it('continues from an updated progress', async () => {
		const notify = new Notify('a', { delay: 2000, timer: 100, showProgressbar: true, animate: none });

		notify.update('progress', 90);
		expect(barWidth(notify)).toBe('90%');
		notify.update('progress', 'abc');
		expect(barWidth(notify)).toBe('90%');
		await vi.waitFor(() => expect(notify.$ele.isConnected).toBe(false), { timeout: 600 });
	});

	it('can be controlled manually without a delay', () => {
		const notify = new Notify('a', { delay: 0, showProgressbar: true });
		notify.update({ progress: 150 });
		expect(barWidth(notify)).toBe('100%');
	});
});

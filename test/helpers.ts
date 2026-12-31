import 'bootstrap/dist/css/bootstrap.min.css';
import { afterEach, beforeEach, expect } from 'vitest';
import type Notify from '../src/bootstrap-notify.ts';

export const ALERT = '<div data-notify="container" class="m-3 alert alert-{0}" role="alert">' +
	'<span data-notify="title">{1}</span><span data-notify="message">{2}</span></div>';

export const none = { enter: '', exit: '' };
export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const containers = () => document.querySelectorAll('.toast-container');
export const shown = () => document.querySelectorAll('[data-notify="container"]');
export const find = (notify: Notify, name: string) => notify.$ele.querySelector<HTMLElement>(`[data-notify="${name}"]`)!;
export const barWidth = (notify: Notify) => find(notify, 'progressbar').querySelector<HTMLElement>('div')!.style.width;
const errors: string[] = [];

window.addEventListener('error', (event) => {
	errors.push(event.message);
	event.preventDefault();
});

beforeEach(() => {
	errors.length = 0;

	// Short animations keep the tests fast
	const style = document.createElement('style');
	style.id = 'test-styles';
	style.textContent = '.animated { animation-duration: 100ms }';
	document.head.append(style);
});

afterEach(async () => {
	// Give bootstrap the time to finish its callbacks, they must not throw
	await sleep(200);
	document.body.innerHTML = '';
	document.getElementById('test-styles')!.remove();
	expect(errors).toEqual([]);
});

/*
* Project: Bootstrap Notify
* Description: Turns standard Bootstrap toasts into "Growl-like" notifications.
* Author: Mouse0270 aka Robert McIntosh
* Fork by w8tcha
* License: MIT License
* Website: https://w8tcha.github.io/bootstrap-notify/
*/

export type NotifyOptions = {
	element?: string;
	type?: string;
	allow_dismiss?: boolean;
	allow_duplicates?: boolean;
	newest_on_top?: boolean;
	showProgressbar: boolean;
	placement?: {
		from: string;
		align: string;
	};
	delay?: number;
	timer: number;
	mouse_over?: string | null;
	animate: {
		enter: string;
		exit: string;
	};
	onShow?: (() => void) | null;
	onShown?: (() => void) | null;
	onClose?: (() => void) | null;
	onClosed?: (() => void) | null;
	onClick?: (() => void) | null;
	icon_type?: string;
	template?: string;
	offset?: { x: number; y: number } | number;
	content?: {
		message: string;
		title?: string;
		icon?: string;
	};
};

// The options passed by the user, where every value has a default
export type NotifyUserOptions = Partial<Omit<NotifyOptions, 'placement' | 'animate' | 'offset'>> & {
	placement?: Partial<NonNullable<NotifyOptions['placement']>>;
	animate?: Partial<NotifyOptions['animate']>;
	offset?: { x?: number; y?: number } | number;
};

import { default as NotifyContent } from './Interfaces/NotifyContent.cjs';
import { NotifyOptions, NotifyUserOptions } from './Types/NotifyOptions.cjs';
declare class Notify {
    $ele: HTMLElement;
    settings: NotifyOptions;
    _defaults: NotifyOptions;
    animations: {
        start: string;
        end: string;
    };
    notify?: {
        $ele: HTMLElement;
        close: () => void;
    };
    private toast?;
    private timeout?;
    private remaining;
    private hovered;
    private focused;
    private closing;
    constructor(content: string | NotifyContent, options?: NotifyUserOptions);
    isDuplicateNotification(notification: Notify): boolean;
    init(): void;
    update(command: string | Record<string, string | number>, update?: string | number): void;
    buildNotify(): void;
    setIcon(icon: string): void;
    placement(): void;
    bind(): void;
    close(): void;
    formatTemplate(...args: any[]): string;
    private remove;
    private getContainer;
    private setInteraction;
    private startTimer;
    private renderProgress;
    private updateProgress;
    private updateElement;
    private updateType;
    private isUserContent;
}

export = Notify;

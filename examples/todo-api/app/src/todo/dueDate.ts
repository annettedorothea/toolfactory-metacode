import { invalid, type BagIds } from '../generated/utils/domainError.js';

export function isDueDate(value: string): boolean {
    const day = value.length >= 10 ? value.slice(0, 10) : value;
    if (!isCalendarDay(day)) {
        return false;
    }
    if (value.length === 10) {
        return true;
    }
    return /^T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(value.slice(10));
}

export function requireDueDate(bag: BagIds, value: unknown): void {
    if (value === undefined || value === null || value === '') {
        return;
    }
    if (typeof value !== 'string' || !isDueDate(value)) {
        invalid(bag, 'dueDate is invalid.');
    }
}

function isCalendarDay(value: string): boolean {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) {
        return false;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1) {
        return false;
    }
    return day <= daysInMonth(year, month);
}

function daysInMonth(year: number, month: number): number {
    if (month === 2) {
        return isLeapYear(year) ? 29 : 28;
    }
    return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

function isLeapYear(year: number): boolean {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

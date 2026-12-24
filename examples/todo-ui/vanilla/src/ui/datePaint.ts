export function isDatePickerEditing(root: HTMLElement): boolean {
    const active = document.activeElement;
    return active instanceof HTMLInputElement && active.type === 'date' && root.contains(active);
}

export function scheduleDatePickerPaint(root: HTMLElement, paint: () => void): () => void {
    let deferred = false;
    let pointerDown = false;

    const flush = () => {
        window.setTimeout(() => {
            if (pointerDown) {
                return;
            }
            if (deferred && !isDatePickerEditing(root)) {
                deferred = false;
                paint();
            }
        }, 0);
    };

    const requestPaint = () => {
        if (isDatePickerEditing(root)) {
            deferred = true;
            return;
        }
        deferred = false;
        paint();
    };

    root.addEventListener('focusout', () => {
        flush();
    });
    window.addEventListener(
        'pointerdown',
        () => {
            pointerDown = true;
        },
        true
    );
    window.addEventListener(
        'pointerup',
        () => {
            pointerDown = false;
            flush();
        },
        true
    );
    window.addEventListener(
        'pointercancel',
        () => {
            pointerDown = false;
            flush();
        },
        true
    );
    return requestPaint;
}

window.togglePassword = function() {
    var x = document.querySelector("#password-container input");
    if (x) {
        if (x.type === "password") {
            x.type = "text";
        } else {
            x.type = "password";
        }
    }
};

// CPF mask applied in the browser. MudBlazor's Mask is implemented in C# and needs a
// server round-trip per keystroke to move the caret, which drops/overwrites digits on Blazor Server.
(function() {
    function formatCpf(value) {
        var digits = value.replace(/\D/g, '').slice(0, 11);
        var result = '';
        for (var i = 0; i < digits.length; i++) {
            if (i === 3 || i === 6) {
                result += '.';
            } else if (i === 9) {
                result += '-';
            }
            result += digits[i];
        }
        return result;
    }

    function applyCpfMask(input) {
        var value = input.value || '';
        var formatted = formatCpf(value);
        if (formatted === value) {
            return;
        }

        var caret = input.selectionStart;
        var digitsBeforeCaret = value.slice(0, caret).replace(/\D/g, '').length;

        input.value = formatted;

        if (typeof input.setSelectionRange !== 'function') {
            return;
        }

        var position = 0;
        for (var i = 0, seen = 0; i < formatted.length && seen < digitsBeforeCaret; i++) {
            if (/\d/.test(formatted[i])) {
                seen++;
            }
            position = i + 1;
        }
        input.setSelectionRange(position, position);
    }

    function handleCpfInput(event) {
        var input = event.target;
        if (input && input.hasAttribute && input.hasAttribute('data-cpf-mask')) {
            applyCpfMask(input);
        }
    }

    document.addEventListener('input', handleCpfInput, true);
    document.addEventListener('change', handleCpfInput, true);
})();

window.blurActiveElement = function() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }
}

window.monitorContractScroll = function(element, dotNetRef) {
    if (!element) return;

    var fired = false;
    var threshold = 2;

    function checkScroll() {
        if (fired) return;
        var reachedBottom =
            element.scrollHeight <= element.clientHeight ||
            element.scrollTop + element.clientHeight >= element.scrollHeight - threshold;
        if (reachedBottom) {
            fired = true;
            dotNetRef.invokeMethodAsync('OnScrolledToBottom');
            cleanup(false);
        }
    }

    function cleanup(removeDotNetReference) {
        clearInterval(poll);
        element.removeEventListener('scroll', checkScroll);
        element.removeEventListener('scrollend', checkScroll);
        if (resizeObserver) resizeObserver.disconnect();
        if (mutationObserver) mutationObserver.disconnect();
        if (removeDotNetReference) {
            try { dotNetRef.dispose(); } catch (_) {}
        }
        delete element._stopScrollMonitor;
    }

    element.addEventListener('scroll', checkScroll);
    element.addEventListener('scrollend', checkScroll);
    var poll = setInterval(checkScroll, 300);
    var resizeObserver = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(checkScroll)
        : null;
    var mutationObserver = typeof MutationObserver !== 'undefined'
        ? new MutationObserver(checkScroll)
        : null;

    if (resizeObserver) resizeObserver.observe(element);
    if (mutationObserver) {
        mutationObserver.observe(element, {
            childList: true,
            subtree: true,
            characterData: true
        });
    }
    element._stopScrollMonitor = function () { cleanup(true); };

    requestAnimationFrame(function () {
        checkScroll();
        setTimeout(checkScroll, 500);
    });
}

window.detachContractScroll = function(element) {
    if (element && typeof element._stopScrollMonitor === 'function') {
        element._stopScrollMonitor();
    }
}

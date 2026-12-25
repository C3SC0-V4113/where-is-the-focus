import { useCallback, useEffect, useRef, useState } from 'react';

interface CopyLabels {
  copied: string;
  selectAndCopy: string;
}

/**
 * Copies text with the Clipboard API and falls back to selecting `fallbackNode`
 * so the person can copy by hand. `feedback` holds the localized outcome for 1.6 s.
 */
export function useCopyFeedback(labels: CopyLabels) {
  const [feedback, setFeedback] = useState('');
  // Each copy() and clear() starts a new request; a result from an older one is ignored.
  const request = useRef(0);

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(''), 1600);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  async function copy(text: string, fallbackNode: Node | null) {
    const current = ++request.current;
    // Empty first so the live region announces the new result even when the text repeats.
    setFeedback('');
    try {
      await navigator.clipboard.writeText(text);
      if (current !== request.current) return;
      setFeedback(labels.copied);
    } catch {
      if (current !== request.current) return;
      if (fallbackNode) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(fallbackNode);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setFeedback(labels.selectAndCopy);
    }
  }

  const clear = useCallback(() => {
    request.current += 1;
    setFeedback('');
  }, []);

  return { feedback, copy, clear };
}

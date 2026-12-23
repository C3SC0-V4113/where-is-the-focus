import { useCallback, useEffect, useState } from 'react';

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

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(''), 1600);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  async function copy(text: string, fallbackNode: Node | null) {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(labels.copied);
    } catch {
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

  const clear = useCallback(() => setFeedback(''), []);

  return { feedback, copy, clear };
}

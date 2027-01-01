'use client';

import { useRef, useState } from 'react';
import { Icon } from './icon';

export function CopyLink({ url }: { url: string }) {
  const field = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setIsBlocked(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Browsers can refuse this, for example inside another app. Selecting the link
      // leaves only the copying itself to do by hand.
      field.current?.focus();
      field.current?.select();
      setIsBlocked(true);
    }
  }

  return (
    <div>
      <div className="copy-link">
        {/* Read-only text field, so the link can still be selected by hand. */}
        <input
          ref={field}
          readOnly
          value={url}
          aria-label="Your booking link"
          onFocus={(e) => e.target.select()}
        />
        <button type="button" className="button" onClick={copy}>
          <Icon name={copied ? 'check' : 'copy'} />
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      {isBlocked && (
        <p className="hint copy-blocked" role="status">
          Your browser blocked copying. The link is selected, so press Ctrl+C, or ⌘C on a Mac.
        </p>
      )}
    </div>
  );
}

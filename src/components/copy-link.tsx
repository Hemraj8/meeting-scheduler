'use client';

import { useState } from 'react';
import { Icon } from './icon';

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="copy-link">
      {/* Read-only text field, so the link can still be selected by hand. */}
      <input readOnly value={url} aria-label="Your booking link" onFocus={(e) => e.target.select()} />
      <button type="button" className="button" onClick={copy}>
        <Icon name={copied ? 'check' : 'copy'} />
        {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  );
}

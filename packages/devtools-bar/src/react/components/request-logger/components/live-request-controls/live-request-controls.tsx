import { IconCopy, IconTrash } from '../../../icons';
import { useState } from 'react';

import { clearRequestLog } from '../../../../utils/request-log';
import {
  REQUEST_LOG_SCOPES,
  REQUEST_LOG_SOURCE_FILTERS,
} from '../../request-logger.constants';
import { formatBytes, formatDuration } from '../../request-logger.utils';
import type { LiveRequestControlsProps } from './live-request-controls.constants';

/** Controls for the live log: filters, totals, copy, clear. */
export const LiveRequestControls = ({
  sourceFilter,
  scope,
  onScopeChange,
  source,
  onSourceChange,
  pathname,
  visible,
  summary,
}: LiveRequestControlsProps) => {
  const [copied, setCopied] = useState(false);

  const copyAsJson = () => {
    void navigator.clipboard
      ?.writeText(
        JSON.stringify({ pathname, summary, requests: visible }, null, 2)
      )
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      });
  };

  return (
    <>
      {REQUEST_LOG_SCOPES.map((option) => (
        <button
          key={option.value}
          type='button'
          onClick={() => onScopeChange(option.value)}
          aria-pressed={scope === option.value}
          className='dtb-filter'
        >
          {option.label}
        </button>
      ))}
      {sourceFilter ? (
        <>
          <span className='dtb-sep'>|</span>
          {REQUEST_LOG_SOURCE_FILTERS.map((option) => (
            <button
              key={option.value}
              type='button'
              onClick={() => onSourceChange(option.value)}
              aria-pressed={source === option.value}
              className='dtb-filter'
            >
              {option.label}
            </button>
          ))}
        </>
      ) : null}
      <span className='dtb-sep'>|</span>
      <span className='dtb-strong'>{summary.count} req</span>
      <span className={summary.duplicates ? 'dtb-tone-warn' : ''}>
        {summary.duplicates} dup
      </span>
      <span title='Sum of known response sizes'>
        {formatBytes(summary.totalBytes)}
        {summary.unknownSize > 0 && ` (+${summary.unknownSize} ?)`}
      </span>
      {summary.slowestMs !== null && (
        <span>max {formatDuration(summary.slowestMs)}</span>
      )}
      {summary.errors > 0 && (
        <span className='dtb-tone-error'>{summary.errors} err</span>
      )}
      <button
        type='button'
        onClick={copyAsJson}
        aria-label='Copy requests as JSON'
        title='Copy requests as JSON'
        className='dtb-button'
      >
        <IconCopy size={12} />
        {copied && 'copied'}
      </button>
      <button
        type='button'
        onClick={clearRequestLog}
        aria-label='Clear request log'
        title='Clear request log'
        className='dtb-button'
      >
        <IconTrash size={12} />
      </button>
    </>
  );
};

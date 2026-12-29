import { REQUEST_SUGGESTION_RULES } from '../../../../utils/request-suggestions';
import type { SuggestionListProps } from './suggestion-list.constants';

/** Renders `code` spans for the backticked parts of a fix. */
const withCode = (text: string) =>
  text.split(/(`[^`]+`)/).map((part, i) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code key={i} className='dtb-code'>
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    )
  );

/**
 * What the recorded requests suggest improving, worst first: each names
 * the route, the requests, what was measured and what to change.
 */
export const SuggestionList = ({ model }: SuggestionListProps) => {
  if (model.suggestions.length === 0) {
    return (
      <p className='dtb-empty'>
        {model.routes === 0
          ? 'No requests recorded yet. Play the route map to visit every route, then come back.'
          : `Nothing to improve in the requests of ${model.routes} ${model.routes === 1 ? 'route' : 'routes'}.`}
      </p>
    );
  }
  return (
    <ul>
      {model.suggestions.map((suggestion) => (
        <li
          key={suggestion.id}
          className='dtb-suggestion'
          data-severity={suggestion.severity}
        >
          <div className='dtb-suggestion__head'>
            <span
              className={`dtb-tag ${suggestion.severity === 'high' ? 'dtb-tone-error' : 'dtb-tone-warn'}`}
            >
              {REQUEST_SUGGESTION_RULES[suggestion.rule].label}
            </span>
            <span className='dtb-strong'>{suggestion.path}</span>
            <span className='dtb-tone-dim'>{suggestion.finding}</span>
          </div>
          <ul className='dtb-suggestion__requests'>
            {suggestion.requests.map((request, i) => (
              <li key={`${i}:${request}`} className='dtb-tone-faint'>
                {request}
              </li>
            ))}
          </ul>
          <p className='dtb-suggestion__fix'>{withCode(suggestion.fix)}</p>
        </li>
      ))}
    </ul>
  );
};

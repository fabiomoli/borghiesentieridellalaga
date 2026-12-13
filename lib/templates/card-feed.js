// lib/templates/card-feed.js
// Template della card del feed. Sintassi DVE.

export const cardFeedTemplate = `
<div class="mag-card">
  <a href="{{ url }}" class="mag-card-link" title="{{ titolo }}">
    <div class="{{ classeImg }}">
      {{{ imgHtml }}}
    </div>
    <div class="mag-card-cap">
      {{#if data}}<b>{{ data }}</b> - {{/if}}{{ titolo }}
    </div>
  </a>
  {{{ localitaHtml }}}
  {{{ extraPills }}}
</div>
`.trim();
// lib/templates/card-feed.js
// Template della card del feed. Un solo file, usato da Worker e Browser.

export const cardFeedTemplate = `
<div class="mag-card">
  <a href="<%= it.url %>" class="mag-card-link" title="<%= it.titolo %>">
    <div class="<%= it.classeImg %>">
      <%= it.imgHtml %>
    </div>
    <div class="mag-card-cap">
      <% if (it.data) { %><b><%= it.data %></b> - <% } %><%= it.titolo %>
    </div>
  </a>
  <%= it.localitaHtml %>
  <%= it.extraPills %>
</div>
`.trim();
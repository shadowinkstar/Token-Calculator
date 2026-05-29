export function highlightJinja2(template: string): string {
  let html = template
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  html = html.replace(
    /\{#(.*?)#\}/gs,
    '<span class="jinja-comment">$&</span>'
  );

  html = html.replace(
    /\{%[-+]?(.*?)[-+]?%\}/gs,
    (match) => `<span class="jinja-block">${match}</span>`
  );

  html = html.replace(
    /\{\{[-+]?(.*?)[-+]?\}\}/gs,
    (match) => `<span class="jinja-expr">${match}</span>`
  );

  return html;
}

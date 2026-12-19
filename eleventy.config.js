export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ 'src/assets': 'assets' });
  eleventyConfig.addPassthroughCopy({ 'src/favicon.ico': 'favicon.ico' });
  eleventyConfig.addPassthroughCopy({ 'src/apple-touch-icon.png': 'apple-touch-icon.png' });

  // "0.59" -> "59" (percentage of the chart's 0–1 axis)
  eleventyConfig.addFilter('pct', (value) => Math.round(Number(value) * 100));

  // Absolute URL for canonical links and social metadata
  eleventyConfig.addFilter('absolute', (path, base) => new URL(path, base).href);

  // Items whose key equals value (Nunjucks' selectattr only tests truthiness)
  eleventyConfig.addFilter('where', (list, key, value) => (list || []).filter((item) => item[key] === value));

  // Space-separated list for data attributes
  eleventyConfig.addFilter('spaced', (list) => (list || []).join(' '));

  eleventyConfig.addShortcode('icon', (name, label) => {
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
    return `<svg class="icon" ${a11y}><use href="#i-${name}"></use></svg>`;
  });

  return {
    dir: { input: 'src', output: '_site', includes: '_includes', data: '_data' },
    templateFormats: ['njk', 'md'],
    htmlTemplateEngine: 'njk',
    markdownTemplateEngine: 'njk',
  };
}

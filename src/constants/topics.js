export const articleTopics = {
  'before-the-operating-system': ['Systems', 'Networking', 'Boot'],

  'wraping-up-gsoc-2024-with-videolan': ['Rust', 'WebAssembly', 'VideoLAN'],
  'a-summer-of-code-my-gsoc-2023-conclusion': ['Rust', 'VideoLAN', 'GSoC'],
  'quest-for-the-right-project': ['GSoC', 'Open source'],
  'a-twist-of-fate': ['GNOME', 'Open source'],
  'crafting-a-distinctive-path': ['Rust', 'GTK', 'GSoC'],
  'embarking-on-a-code-odyssey': ['GSoC', 'Open source'],
};
export function topicsFor(slug) {
  return articleTopics[slug] || ['Open source'];
}

export function relatedArticles(articles, slug, limit = 2) {
  const topics = topicsFor(slug);
  const frequency = (topic) =>
    articles.filter((article) => topicsFor(article.slug).includes(topic)).length;
  return articles
    .filter((article) => article.slug !== slug)
    .map((article) => ({
      article,
      score: topicsFor(article.slug).reduce(
        (sum, topic) => sum + (topics.includes(topic) ? 1 / frequency(topic) : 0),
        0
      ),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.article.publishedAt.localeCompare(a.article.publishedAt))
    .slice(0, limit)
    .map(({ article }) => article);
}

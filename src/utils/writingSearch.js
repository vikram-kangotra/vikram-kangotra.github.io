import { topicsFor } from '@/constants/topics';

function normalize(value = '') {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function rankWriting(articles, query) {
  const phrase = normalize(query);
  const tokens = phrase.match(/[a-z0-9]+/g) || [];
  if (!tokens.length) return phrase ? [] : articles;
  return articles
    .map((article, order) => {
      const title = normalize(article.title);
      const topics = normalize(topicsFor(article.slug).join(' '));
      const summary = normalize([article.dek, article.excerpt].filter(Boolean).join(' '));
      const archiveText = normalize([article.slug?.replace(/-/g, ' '), article.publishedAt?.slice(0, 4)].filter(Boolean).join(' '));
      let score = title.includes(phrase) ? 10 : 0;
      for (const token of tokens) {
        if (title.includes(token)) score += 6;
        else if (topics.includes(token)) score += 4;
        else if (summary.includes(token) || archiveText.includes(token)) score += 1;
        else return { order, score: -1, article };
      }
      return { order, score, article };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ article }) => article);
}

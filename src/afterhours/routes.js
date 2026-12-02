import { posts } from '../content.js';

const TREE_FILES = new Set(['README.md', 'blog/', 'links.md', 'stack.md', ...posts.map((p) => p.filename)]);

export function isTreeFile(name) {
  return TREE_FILES.has(name);
}

export function pathToFile(pathname, slug) {
  if (pathname === '/' || pathname === '') return null;
  if (pathname === '/about') return 'README.md';
  if (pathname === '/blog' || pathname === '/writing') return 'blog/';
  if (pathname.startsWith('/posts/') && slug) {
    const post = posts.find((item) => item.slug === slug);
    return post?.filename ?? '__missing__';
  }
  return '__missing__';
}

export function fileToPath(file) {
  if (!file || file === '__missing__') return '/';
  if (file === 'README.md') return '/about';
  if (file === 'blog/') return '/blog';
  if (file === 'links.md' || file === 'stack.md') return '/about';
  const post = posts.find((item) => item.filename === file);
  if (post) return post.href;
  return '/';
}

export function isDeepPath(pathname) {
  return pathname !== '/' && pathname !== '';
}
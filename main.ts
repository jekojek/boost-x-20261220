// Boost X entry, round opened 21 December 2026 (03:00 WIB).
// The scored entry is the four quote posts named in POSTS.json, all from
// @nindimus, each answering a different @makefunai pool post and each
// carrying @makefunai, make.fun and its own play code in its own text.
// This entrypoint refuses a malformed list locally, then copies the file
// byte for byte into the output directory and exits 0.
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const listPath = join(botDir, 'POSTS.json');

function refuse(reason: string): never {
  console.error(`POSTS.json refused: ${reason}`);
  process.exit(1);
}

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(listPath, 'utf8'));
} catch (err) {
  refuse(`unparseable JSON (${(err as Error).message})`);
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) refuse('posts array missing');
if (posts.length < 1 || posts.length > 4) {
  refuse(`want 1 to 4 posts, found ${posts.length}`);
}

const statusUrl = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;
const handles = new Set<string>();
const seenIds = new Set<string>();

for (const post of posts) {
  if (typeof post !== 'string') refuse('each post must be a URL string');
  if (post.includes('?') || post.includes('#') || post.endsWith('/')) {
    refuse(`query, fragment or trailing slash not allowed: ${post}`);
  }
  const m = statusUrl.exec(post);
  if (!m) refuse(`not an X status URL: ${post}`);
  const [, handle, id] = m;
  if (id.length < 10 || id.length > 20 || id.startsWith('0')) {
    refuse(`implausible status id: ${post}`);
  }
  if (seenIds.has(id)) refuse(`same post listed twice: ${post}`);
  seenIds.add(id);
  handles.add(handle.toLowerCase());
}

if (handles.size !== 1) refuse('posts must all come from one account');
const handle = [...handles][0];
if (handle === 'makefunai') refuse('posts must not be @makefunai itself');

mkdirSync(outputDir, { recursive: true });
copyFileSync(listPath, join(outputDir, 'POSTS.json'));
console.log(`ok: ${posts.length} posts from @${handle}`);

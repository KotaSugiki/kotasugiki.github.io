import { posts } from '../content.js';
import { Markdown } from '../markdown.jsx';
import { segmentArticle } from '../outline.js';
import { PostToc } from './PostToc.jsx';

const ABOUT = {
  ja: [
    '杉木航太です。三重で、ローカルLLMの環境構築と音に関する機械学習を担当するソフトウェアエンジニアをしています。',
    '最近では生成AIに関する教育・アウトリーチも行っています。',
    'エンジニアリング以外のことも含め、試してみてわかったことや日記を、このサイトに書いています。',
    'うまくいった話だけでなく、遠回りした記録も残すようにしています。どこかの誰かの検証時間が少しでも減れば嬉しいです。',
  ],
  en: [
    "I'm Kota Sugiki, a software engineer based in Mie, Japan, working on local LLM infrastructure and machine learning for audio.",
    "Recently, I've also been involved in education and outreach around generative AI.",
    "On this site, I write about what I've learned by trying things out, including things outside of engineering, along with a personal journal.",
    "I try to record not only what worked, but also the detours along the way. I'd be glad if it saves someone, somewhere, a little time in their own experiments.",
  ],
  focus: 'ローカルLLMの環境構築 / ML / アプリ開発 / 生成AIに関する教育 / マネジメント',
  tools: 'vLLM / LiteLLM / LM Studio / Docker / Claude Code / Grok Bots / Cursor / Python / PyTorch',
  loc: '三重（JST）',
  now: '個人開発やスキル作成、ブログの更新をしています。',
};

const LINKS = [
  ['GitHub', 'github.com/KotaSugiki', 'https://github.com/KotaSugiki'],
  ['Qiita', 'qiita.com/SK5uta', 'https://qiita.com/SK5uta'],
  ['X', 'x.com/ai_dev_radar_jp', 'https://x.com/ai_dev_radar_jp'],
  ['RSS', '/rss.xml', '/rss.xml'],
  ['Mail', 'sgk5utaa@gmail.com', 'mailto:sgk5utaa@gmail.com'],
];

function LinksGrid() {
  return (
    <div className="links">
      {LINKS.flatMap(([label, text, href]) => [
        <span key={`${label}-l`}>{label}</span>,
        <a
          key={`${label}-a`}
          href={href}
          target={href.startsWith('http') ? '_blank' : undefined}
          rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
        >
          {text}
        </a>,
      ])}
    </div>
  );
}

export function EditorBody({ file, onOpenFile, scrollRootRef }) {
  if (file === 'README.md') {
    return (
      <article className="doc readme">
        <div className="crumb">afterhours / README.md</div>
        <h1>
          <span className="jp">杉木 航太</span>
          <span className="en">Kōta Sugiki</span>
        </h1>
        <div>
          {ABOUT.ja.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
        <div className="sec">
          <div className="lbl">English</div>
          <div className="en-text">
            {ABOUT.en.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        </div>
        <div className="sec">
          <div className="lbl">Profile</div>
          <dl>
            <dt>Focus</dt>
            <dd>{ABOUT.focus}</dd>
            <dt>Tools</dt>
            <dd>{ABOUT.tools}</dd>
            <dt>Location</dt>
            <dd>{ABOUT.loc}</dd>
            <dt>Now</dt>
            <dd>{ABOUT.now}</dd>
          </dl>
        </div>
        <div className="sec">
          <div className="lbl">Elsewhere</div>
          <LinksGrid />
        </div>
        <div className="fbtn">© 2026 Kōta Sugiki</div>
      </article>
    );
  }

  if (file === 'links.md') {
    return (
      <article className="doc">
        <div className="crumb">afterhours / links.md</div>
        <div className="lbl">Elsewhere</div>
        <LinksGrid />
      </article>
    );
  }

  if (file === 'stack.md') {
    return (
      <article className="doc">
        <div className="crumb">afterhours / stack.md</div>
        <div className="lbl">Focus</div>
        <p>{ABOUT.focus}</p>
        <div className="sec" style={{ marginTop: 64 }}>
          <div className="lbl">Tools</div>
          <p>{ABOUT.tools}</p>
        </div>
        <div className="sec" style={{ marginTop: 64 }}>
          <div className="lbl">Now</div>
          <p>{ABOUT.now}</p>
        </div>
      </article>
    );
  }

  if (file === 'blog/') {
    return (
      <article className="doc blog">
        <div className="crumb">afterhours / blog/</div>
        <h1>BLOG</h1>
        <div className="cnt">{posts.length} files · .md</div>
        {posts.map((post) => (
          <button key={post.slug} type="button" className="row" onClick={() => onOpenFile(post.filename)}>
            <span className="d">{post.date}</span>
            <span>
              <span className="fn">{post.filename}</span>
              <span className="t">{post.title}</span>
              <span className="tags">{post.tags.map((t) => `#${t}`).join('  ')}</span>
            </span>
            <span className="ar">→</span>
          </button>
        ))}
      </article>
    );
  }

  const post = posts.find((item) => item.filename === file);
  if (post) {
    const segmented = segmentArticle(post.body);
    return (
      <div className="postwrap">
        <article className="post">
          <div className="crumb post-crumb">
            afterhours / blog / {post.filename}
          </div>
          <div className="meta">
            {post.date}
            {' · '}
            {post.tags.map((t) => `#${t}`).join(' ')}
            {' · '}
            <a href={post.qiita} target="_blank" rel="noopener noreferrer">
              元記事（Qiita）↗
            </a>
          </div>
          <h1>{post.title}</h1>
          <PostToc headings={segmented.toc} mobileOnly bodyRef={scrollRootRef} />
          <div className="prose editor-prose">
            <Markdown blocks={segmented.blocks} />
          </div>
          <div className="end">
            <a href="/blog" onClick={(e) => { e.preventDefault(); onOpenFile('blog/'); }}>← ブログの一覧</a>
            <br />
            <a href={post.qiita} target="_blank" rel="noopener noreferrer">Qiitaで読む →</a>
          </div>
        </article>
        <PostToc headings={segmented.toc} bodyRef={scrollRootRef} />
      </div>
    );
  }

  return (
    <article className="doc">
      <div className="crumb">afterhours</div>
      <h1>見つかりません</h1>
      <p>このファイルはありません。</p>
    </article>
  );
}
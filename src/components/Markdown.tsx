import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// react-markdown ignore le HTML brut ; les images distantes sont remplacées par un lien.
export function Markdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
          img: ({ src, alt }) => <a href={String(src ?? "")} target="_blank" rel="noopener noreferrer">{alt || "image"}</a>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

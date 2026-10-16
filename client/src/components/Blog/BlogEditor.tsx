import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { common, createLowlight } from "lowlight";
import "highlight.js/styles/github-dark.css";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, Heading3, List, ListOrdered, Quote,
  Undo, Redo, Link as LinkIcon, Image as ImageIcon,
  AlignLeft, AlignCenter, AlignRight, Code
} from "lucide-react";
import { useState } from "react";

const lowlight = createLowlight(common);

interface BlogEditorProps {
  content: string;
  onChange: (content: string) => void;
}

const MenuBar = ({ editor }: { editor: any }) => {
  if (!editor) return null;

  const [linkUrl, setLinkUrl] = useState("");
  const [showLinkInput, setShowLinkInput] = useState(false);

  const addLink = () => {
    if (linkUrl) {
      editor.chain().focus().setLink({ href: linkUrl }).run();
      setLinkUrl("");
      setShowLinkInput(false);
    }
  };

  const addImage = () => {
    const url = window.prompt("Enter image URL");
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  const Button = ({
    onClick,
    isActive = false,
    disabled = false,
    children,
    title,
  }: any) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={`p-1.5 sm:p-2 rounded-lg flex items-center justify-center transition-all ${
        isActive
          ? "bg-gray-200 text-gray-900 shadow-sm"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      {children}
    </button>
  );

  const Divider = () => <div className="w-px h-6 bg-gray-300 mx-1 sm:mx-2" />;

  return (
    <div role="group" aria-label="Article formatting" className="border border-gray-200 bg-gray-50 rounded-t-xl p-2 flex flex-wrap items-center gap-1 sm:gap-2 sticky top-0 z-10 shadow-sm">
      <Button
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive("bold")}
        title="Bold"
      >
        <Bold size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive("italic")}
        title="Italic"
      >
        <Italic size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        isActive={editor.isActive("underline")}
        title="Underline"
      >
        <UnderlineIcon size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleStrike().run()}
        isActive={editor.isActive("strike")}
        title="Strikethrough"
      >
        <Strikethrough size={16} />
      </Button>

      <Divider />

      <Button
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        isActive={editor.isActive("heading", { level: 1 })}
        title="Heading 1"
      >
        <Heading1 size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        isActive={editor.isActive("heading", { level: 2 })}
        title="Heading 2"
      >
        <Heading2 size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        isActive={editor.isActive("heading", { level: 3 })}
        title="Heading 3"
      >
        <Heading3 size={16} />
      </Button>

      <Divider />

      <Button
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
        isActive={editor.isActive({ textAlign: "left" })}
        title="Align Left"
      >
        <AlignLeft size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
        isActive={editor.isActive({ textAlign: "center" })}
        title="Align Center"
      >
        <AlignCenter size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
        isActive={editor.isActive({ textAlign: "right" })}
        title="Align Right"
      >
        <AlignRight size={16} />
      </Button>

      <Divider />

      <Button
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        isActive={editor.isActive("bulletList")}
        title="Bullet List"
      >
        <List size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        isActive={editor.isActive("orderedList")}
        title="Numbered List"
      >
        <ListOrdered size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        isActive={editor.isActive("blockquote")}
        title="Quote"
      >
        <Quote size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        isActive={editor.isActive("codeBlock")}
        title="Code Block"
      >
        <Code size={16} />
      </Button>

      <Divider />

      <div className="relative">
        <Button
          onClick={() => setShowLinkInput(!showLinkInput)}
          isActive={editor.isActive("link")}
          title="Add Link"
        >
          <LinkIcon size={16} />
        </Button>
        {showLinkInput && (
          <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg p-2 flex gap-2 w-64 z-50">
            <input
              type="url"
              aria-label="Link URL"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:border-orange-500 font-sans"
              autoFocus
            />
            <button
              onClick={addLink}
              className="px-3 py-1 bg-gray-900 text-white text-sm rounded hover:bg-gray-800 transition-colors font-sans"
            >
              Add
            </button>
          </div>
        )}
      </div>

      <Button onClick={addImage} title="Add Image">
        <ImageIcon size={16} />
      </Button>

      <input
        type="color"
        onInput={(event) =>
          editor
            .chain()
            .focus()
            .setColor((event.target as HTMLInputElement).value)
            .run()
        }
        value={editor.getAttributes("textStyle").color || "#000000"}
        className="w-6 h-6 sm:w-8 sm:h-8 p-0 border-0 rounded cursor-pointer"
        title="Text Color"
        aria-label="Text color"
      />

      <Divider />

      <Button
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="Undo"
      >
        <Undo size={16} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="Redo"
      >
        <Redo size={16} />
      </Button>
    </div>
  );
};

const BlogEditor = ({ content, onChange }: BlogEditorProps) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        link: false,
        underline: false,
      }),
      Underline,
      TextStyle,
      Color,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-orange-600 underline hover:text-orange-700 transition-colors cursor-pointer font-medium",
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: "rounded-xl max-w-full h-auto shadow-md my-6 mx-auto",
        },
      }),
      CodeBlockLowlight.configure({
        lowlight,
        HTMLAttributes: {
          class: "bg-gray-900 text-gray-100 rounded-lg p-4 font-sans text-sm overflow-x-auto my-4 shadow-inner",
        },
      }),
      Placeholder.configure({
        placeholder: "Write your article content here...",
        emptyEditorClass:
          "cursor-text before:content-[attr(data-placeholder)] before:absolute before:text-gray-400 before:pointer-events-none",
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-label': 'Article content',
        'aria-multiline': 'true',
        'aria-required': 'true',
        class:
          "prose prose-sm sm:prose lg:prose-lg xl:prose-xl max-w-none focus:outline-none min-h-[400px] sm:min-h-[500px] px-4 py-6 font-sans text-gray-800 leading-relaxed",
      },
    },
  });

  return (
    <div className="w-full bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      <MenuBar editor={editor} />
      <div className="flex-1 bg-white relative">
        <EditorContent editor={editor} className="h-full" />
      </div>
      
      {/* Global styles for TipTap content (headings, lists, quotes, etc) */}
      <style>{`
        .ProseMirror p { margin-bottom: 1.2em; }
        .ProseMirror h1 { font-size: 2.25rem; font-weight: 800; line-height: 1.2; margin-top: 2em; margin-bottom: 0.8em; color: #042F2E; }
        .ProseMirror h2 { font-size: 1.875rem; font-weight: 700; line-height: 1.3; margin-top: 1.8em; margin-bottom: 0.8em; color: #042F2E; }
        .ProseMirror h3 { font-size: 1.5rem; font-weight: 700; line-height: 1.4; margin-top: 1.5em; margin-bottom: 0.8em; color: #042F2E; }
        .ProseMirror ul { list-style-type: disc; padding-left: 1.5em; margin-bottom: 1.2em; }
        .ProseMirror ol { list-style-type: decimal; padding-left: 1.5em; margin-bottom: 1.2em; }
        .ProseMirror li { margin-bottom: 0.5em; }
        .ProseMirror blockquote { border-left: 4px solid #f97316; padding-left: 1rem; color: #4b5563; font-style: italic; margin-left: 0; margin-right: 0; background: #fff7ed; padding-top: 0.5rem; padding-bottom: 0.5rem; border-radius: 0 0.5rem 0.5rem 0; }
        .ProseMirror img { max-width: 100%; height: auto; border-radius: 0.75rem; margin-top: 2em; margin-bottom: 2em; }
        .ProseMirror pre { background-color: #111827; color: #f3f4f6; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; font-family: var(--font-sans); font-size: 0.875rem; line-height: 1.5; margin-top: 1.5em; margin-bottom: 1.5em; }
        .ProseMirror code { font-family: var(--font-sans); font-size: 0.9em; background-color: #f3f4f6; padding: 0.2em 0.4em; border-radius: 0.25rem; color: #ef4444; }
        .ProseMirror pre code { background-color: transparent; padding: 0; color: inherit; }
        .ProseMirror a { color: #f97316; text-decoration: underline; font-weight: 500; }
        .ProseMirror a:hover { color: #c2410c; }
        .ProseMirror hr { border: 0; border-top: 1px solid #e5e7eb; margin: 2em 0; }
      `}</style>
    </div>
  );
};

export default BlogEditor;

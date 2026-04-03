import { useEffect, useRef, type JSX } from "react";
import * as monaco from "monaco-editor";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import toast, { Toaster } from "react-hot-toast";

// @ts-ignore
self.MonacoEnvironment = {
  getWorker(_: unknown, label: string) {
    if (label === "json") return new jsonWorker();
    return new editorWorker();
  },
};

// ── JSON Schema for ui_config autocomplete ──────────────────
const SCHEMA_URI = "json://devusagi/ui_config.json";

const blockDataSchemas: Record<string, object> = {
  profile_header: {
    type: "object",
    properties: {
      name: { type: "string" },
      bio: { type: "string" },
    },
  },
  tech_stack: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            icon: { type: "string" },
          },
          required: ["name", "icon"],
        },
      },
    },
  },
  link: {
    type: "object",
    properties: {
      title: { type: "string" },
      url: { type: "string", format: "uri" },
      icon: { type: "string" },
    },
    required: ["title", "url"],
  },
  blog: {
    type: "object",
    properties: {
      source: { type: "string", enum: ["devto", "hashnode", "both"] },
    },
    required: ["source"],
  },
  spotify: {
    type: "object",
    properties: {
      track_id: { type: "string" },
    },
    required: ["track_id"],
  },
  text: {
    type: "object",
    properties: {
      content: { type: "string" },
    },
    required: ["content"],
  },
  image_block: {
    type: "object",
    properties: {
      url: { type: "string", format: "uri" },
      caption: { type: "string" },
    },
    required: ["url"],
  },
};

const blockSchema = {
  type: "object",
  required: ["id", "type", "cols"],
  properties: {
    id: { type: "string", description: "Unique block ID (use crypto.randomUUID())" },
    type: {
      type: "string",
      enum: [
        "profile_header", "github_stats", "github_contribs", "github_pinned",
        "wakatime", "tech_stack", "link", "blog", "spotify", "text", "image_block",
      ],
      description: "Block type",
    },
    cols: { type: "number", enum: [1, 2, 3, 4], description: "Width in grid columns (1–4)" },
    data: {
      description: "Block-specific configuration",
      oneOf: Object.values(blockDataSchemas),
    },
  },
  additionalProperties: false,
};

const uiConfigSchema = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "UIConfig",
  type: "object",
  required: ["ui_mode"],
  properties: {
    theme: { type: "string", description: "Theme name" },
    ui_mode: {
      type: "string",
      enum: ["stack", "tabs"],
      description: "Layout mode: stack (single list) or tabs (categorized)",
    },
    layout: {
      type: "array",
      description: "Blocks shown in stack mode",
      items: blockSchema,
    },
    tabs: {
      type: "array",
      description: "Tab groups shown in tabs mode",
      items: {
        type: "object",
        required: ["name", "icon", "layout"],
        properties: {
          name: { type: "string", description: "Tab label" },
          icon: { type: "string", description: "Lucide icon name" },
          layout: { type: "array", items: blockSchema },
        },
        additionalProperties: false,
      },
    },
    active_tab: { type: "string", description: "Default active tab name" },
  },
  additionalProperties: false,
};

// ── Block types & defaults ───────────────────────────────────
const BLOCK_TYPES = [
  { type: "profile_header", icon: "user", label: "Profile Header", desc: "Avatar, name, bio, tags" },
  { type: "github_stats", icon: "bar-chart-2", label: "GitHub Stats", desc: "Stars, repos, followers" },
  { type: "github_contribs", icon: "calendar", label: "Contribution Graph", desc: "Last year activity" },
  { type: "github_pinned", icon: "bookmark", label: "Pinned Repos", desc: "Your pinned projects" },
  { type: "wakatime", icon: "clock", label: "WakaTime", desc: "Coding hours & languages" },
  { type: "tech_stack", icon: "code", label: "Tech Stack", desc: "Your tools & technologies" },
  { type: "link", icon: "link", label: "Link", desc: "Any URL with title & icon" },
  { type: "blog", icon: "pen-tool", label: "Blog Posts", desc: "Dev.to or Hashnode articles" },
  { type: "spotify", icon: "music", label: "Spotify Track", desc: "Embed a song or podcast" },
  { type: "text", icon: "type", label: "Text / Heading", desc: "Custom text or markdown" },
  { type: "image_block", icon: "image", label: "Image", desc: "Showcase your waifu or art" },
] as const;

const BLOCK_DEFAULTS: Record<string, object> = {
  profile_header: { type: "profile_header", cols: 4, data: { name: "Your Name", bio: "Bio" } },
  github_stats: { type: "github_stats", cols: 2, data: {} },
  github_contribs: { type: "github_contribs", cols: 2, data: {} },
  github_pinned: { type: "github_pinned", cols: 4, data: {} },
  wakatime: { type: "wakatime", cols: 2, data: {} },
  tech_stack: { type: "tech_stack", cols: 2, data: { items: [] } },
  link: { type: "link", cols: 2, data: { title: "Link", url: "https://", icon: "lucide:link" } },
  blog: { type: "blog", cols: 4, data: { source: "devto" } },
  spotify: { type: "spotify", cols: 4, data: { track_id: "" } },
  text: { type: "text", cols: 4, data: { content: "Hello" } },
  image_block: { type: "image_block", cols: 2, data: { url: "", caption: "" } },
};

interface Props {
  initialUI: object;
  username: string;
}

export default function UIMonacoEditor({ initialUI }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Register JSON schema for autocomplete
    monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
      validate: true,
      schemas: [
        {
          uri: SCHEMA_URI,
          fileMatch: ["*"],
          schema: uiConfigSchema,
        },
      ],
    });

    monaco.editor.defineTheme("devusagi", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "string.key.json", foreground: "00ff80" },
        { token: "string.value.json", foreground: "c0c0bb" },
        { token: "number", foreground: "f472b6" },
      ],
      colors: {
        "editor.background": "#0d0d12",
        "editor.foreground": "#e2e2e0",
        "editorCursor.foreground": "#00ff80",
      },
    });

    const model = monaco.editor.createModel(
      JSON.stringify(initialUI, null, 2),
      "json",
      monaco.Uri.parse(SCHEMA_URI),
    );

    const editor = monaco.editor.create(containerRef.current, {
      model,
      theme: "devusagi",
      fontSize: 13,
      minimap: { enabled: false },
      automaticLayout: true,
      tabSize: 2,
      wordWrap: "on",
      quickSuggestions: { strings: true },
      suggest: { insertMode: "replace" },
    });

    editorRef.current = editor;

    editor.onDidChangeModelContent(() => {
      try {
        const data = JSON.parse(editor.getValue());
        const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
        iframe?.contentWindow?.postMessage({ type: "ui_update", ui_config: data }, "*");
      } catch {}
    });

    return () => {
      model.dispose();
      editor.dispose();
    };
  }, []);

  async function save() {
    const editor = editorRef.current;
    if (!editor) return;
    let config: object;
    try {
      config = JSON.parse(editor.getValue());
    } catch (e: any) {
      toast.error("Invalid JSON: " + e.message);
      return;
    }
    toast.promise(
      fetch("/api/me/ui-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      }).then((res) => {
        if (!res.ok) throw new Error("Server error");
        return res;
      }),
      { loading: "Saving...", success: "Successfully saved!", error: (e: Error) => "Error: " + e.message }
    );
  }

  useEffect(() => {
    function onKeydown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        save();
      }
    }
    window.addEventListener("keydown", onKeydown);
    return () => window.removeEventListener("keydown", onKeydown);
  }, []);

  function addBlock(type: string) {
    const editor = editorRef.current;
    if (!editor) return;
    const newBlock = { ...BLOCK_DEFAULTS[type], id: crypto.randomUUID() };
    try {
      const current = JSON.parse(editor.getValue());
      if (current.ui_mode === "tabs" && current.tabs?.length > 0) {
        const activeTab = current.active_tab || current.tabs[0].name;
        const tab = current.tabs.find((t: any) => t.name === activeTab) || current.tabs[0];
        tab.layout.push(newBlock);
      } else {
        if (!current.layout) current.layout = [];
        current.layout.push(newBlock);
      }
      editor.setValue(JSON.stringify(current, null, 2));
    } catch {
      alert("Fix JSON errors first");
    }
    if (pickerRef.current) pickerRef.current.style.display = "none";
  }

  return (
    <div className="flex-1 flex flex-col border-r border-[rgba(255,255,255,0.06)]">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-[rgba(255,255,255,0.02)] border-b border-[rgba(255,255,255,0.06)] flex-shrink-0">
        <span className="font-mono text-[11px] text-[#555550] flex items-center gap-1">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          ui_config.json
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => { if (pickerRef.current) pickerRef.current.style.display = "flex"; }}
            className="font-mono text-[11px] text-[#8a8a85] border border-[rgba(255,255,255,0.08)] rounded px-[10px] py-1 cursor-pointer transition-all duration-150 bg-transparent hover:border-[rgba(0,255,128,0.3)] hover:text-[#00ff80] flex items-center gap-1"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Block
          </button>
          <button
            onClick={save}
            className="font-mono text-[11px] font-bold bg-[#00ff80] text-[#0a0a0f] border border-[#00ff80] rounded px-[10px] py-1 cursor-pointer transition-all duration-150 hover:bg-[#00e870] flex items-center gap-1"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
            </svg>
            Save
          </button>
        </div>
      </div>

      {/* Editor */}
      <div ref={containerRef} className="flex-1 min-h-0" />

      {/* Status bar */}
      <div className="h-6 px-3 font-mono text-[11px] flex items-center bg-[rgba(255,255,255,0.02)] border-t border-[rgba(255,255,255,0.06)] flex-shrink-0 text-[#555550]" />

      {/* Toaster (owned by this component) */}
      <Toaster position="bottom-left" />

      {/* Block Picker Modal */}
      <div
        ref={pickerRef}
        style={{ display: "none" }}
        className="fixed inset-0 bg-black/70 z-200 items-center justify-center flex"
      >
        <div className="bg-[#0d0d12] border border-border-hover rounded-xl w-[560px] max-h-[80vh] overflow-y-auto">
          <div className="flex justify-between items-center px-5 py-4 border-b border-border">
            <h3 className="text-base font-semibold text-[#f0f0ee]">Add Block</h3>
            <button
              onClick={() => { if (pickerRef.current) pickerRef.current.style.display = "none"; }}
              className="text-text-dim cursor-pointer bg-transparent border-0 p-1 rounded transition-all hover:text-[#f0f0ee] hover:bg-border"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 p-4">
            {BLOCK_TYPES.map((bt) => (
              <button
                key={bt.type}
                onClick={() => addBlock(bt.type)}
                className="flex flex-col items-start bg-surface border border-border rounded-lg p-[14px] cursor-pointer transition-all duration-150 text-left hover:border-[rgba(0,255,128,0.25)] hover:bg-[rgba(0,255,128,0.04)]"
              >
                <span className="text-accent mb-[6px]">
                  <BlockIcon name={bt.icon} />
                </span>
                <span className="text-[13px] font-medium text-[#d0d0cc] mb-[3px]">{bt.label}</span>
                <span className="text-[11px] text-text-muted leading-snug">{bt.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BlockIcon({ name }: { name: string }) {
  const icons: Record<string, JSX.Element> = {
    user: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    "bar-chart-2": <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
    calendar: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    bookmark: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>,
    clock: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
    code: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
    link: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
    "pen-tool": <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>,
    music: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>,
    type: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>,
    image: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  };
  return icons[name] ?? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg>;
}

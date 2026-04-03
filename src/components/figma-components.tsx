import type { CSSProperties, ReactNode } from "react";

type CharacterCardState = "Default" | "Disable" | "Selected";
type UploadImageState = "Default" | "Hover" | "Loading" | "No image" | "Variant5";
type OptionState = "Default" | "Selected";
type OptionBadgeType = "Default" | "Badge" | "Select" | "input";
type ChatBoxState = "Default" | "Fill in text" | "AI Editor";
type BaseState = "Default" | "Checked";
type MultiOptionType = "Text" | "Color" | "Clipart";
type MultiOptionState = "Default" | "Hover" | "Select";
type SelectState = "Default" | "Selected" | "Hover";
type StatusState = "Default" | "Completed" | "Loading";
type LineState = "Done" | "Waiting";
type PreviewModeState = "Edit option" | "Buyer preview";
type OptionCardType = "1" | "2";
type OptionCardStatus =
  | "Default"
  | "Hover Tilte"
  | "Hover card"
  | "Click"
  | "Double click"
  | "Click card"
  | "Select & move"
  | "Select & Move"
  | "Hover input filed"
  | "Click edit"
  | "Selected"
  | "Hover specific value"
  | "Hover all values";
type InlineOptionState = "Default" | "Hover" | "Edit";
type MenuItemState = "Close" | "Open";
type HeadingState = "Default" | "Hover";
type FloatingState = "Default" | "Click" | "Click-Fill" | "More act" | "Generate image";
type AiButtonState = "Default" | "Hover" | "Selected";
type ValuesState =
  | "Default"
  | "Hover input field"
  | "Edit"
  | "Set as default"
  | "Hover row"
  | "Default - hover row";
type LayoutGenState = "Default" | "Hover" | "Gen AI" | "Almost done";

function toStateClass(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function SectionCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="fig-section-card">
      <header className="fig-section-header">
        <h2>{title}</h2>
      </header>
      <div className="fig-section-body">{children}</div>
    </section>
  );
}

export function ListItemPanel() {
  const items = ["Design", "Content", "Color", "Image", "Pricing", "Advanced"];
  return (
    <aside className="fig-list-item-panel">
      <header>
        <strong>Top list danh sach option</strong>
        <small>All list options by category</small>
      </header>
      <div className="fig-list-items">
        {items.map((item, index) => (
          <button key={item} type="button" className={index === 0 ? "is-active" : ""}>
            {item}
          </button>
        ))}
      </div>
    </aside>
  );
}

export function CharacterCard({
  state = "Default",
  name = "DOG 1",
  description = "May they can aid for each character",
}: {
  state?: CharacterCardState;
  name?: string;
  description?: string;
}) {
  return (
    <article className={`fig-character-card is-${state.toLowerCase()}`}>
      <div className="fig-character-row">
        <div className="fig-character-check" aria-hidden />
        <div>
          <p className="fig-character-title">{name}</p>
          <p className="fig-character-note">{description}</p>
        </div>
      </div>
      <span className="fig-chevron" aria-hidden>
        &gt;
      </span>
    </article>
  );
}

export function SlideBar({ value = 3, max = 7 }: { value?: number; max?: number }) {
  const clamped = Math.max(0, Math.min(value, max));
  const percent = `${(clamped / max) * 100}%`;
  return (
    <div className="fig-slider-wrap">
      <div className="fig-slider-track">
        <div className="fig-slider-fill" style={{ width: percent }} />
      </div>
      <span className="fig-slider-value">{clamped}</span>
    </div>
  );
}

export function ActionCard({ hovered = false }: { hovered?: boolean }) {
  return (
    <article className={`fig-action-card ${hovered ? "is-hovered" : ""}`}>
      <button type="button">Generate images</button>
      <button type="button">AI Editor</button>
      <button type="button">Set conditional</button>
      <button type="button">Duplicate option</button>
      <button type="button" className="danger">
        Delete
      </button>
    </article>
  );
}

export function UploadImageCard({
  state = "Default",
}: {
  state?: UploadImageState;
}) {
  return (
    <article className={`fig-upload-card is-${state.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="fig-upload-preview">
        {state === "No image" ? <p>No image</p> : <p>Image preview</p>}
      </div>
      <div className="fig-upload-content">
        <button type="button">Watch video</button>
        <p>Instructions for uploading artwork with the video to follow each step.</p>
      </div>
      {state === "Loading" ? <span className="fig-spinner" aria-hidden /> : null}
    </article>
  );
}

export function ColorSwatch({
  label,
  color,
  state = "Default",
}: {
  label: string;
  color: string;
  state?: "Default" | "Hover";
}) {
  return (
    <div className={`fig-color-swatch is-${state.toLowerCase()}`}>
      <span className="fig-color-dot" style={{ ["--swatch" as string]: color } as CSSProperties} />
      <small>{label}</small>
    </div>
  );
}

export function OptionChip({
  state = "Default",
  label = "Text",
}: {
  state?: OptionState;
  label?: string;
}) {
  return <button className={`fig-chip is-${state.toLowerCase()}`}>{label}</button>;
}

export function OptionBadge({ type = "Default" }: { type?: OptionBadgeType }) {
  if (type === "Select") {
    return (
      <label className="fig-select-lite">
        <span>Option list</span>
        <span>&or;</span>
      </label>
    );
  }

  if (type === "input") {
    return (
      <label className="fig-input-lite">
        <span>#Number of People</span>
        <input defaultValue="Rename Number of People" />
      </label>
    );
  }

  return (
    <span className={`fig-badge ${type === "Badge" ? "is-filled" : ""}`}>
      <span>BOY 1</span>
      <button type="button" aria-label="Remove">
        x
      </button>
    </span>
  );
}

export function MenubarItem({
  selected = false,
  label = "BOY",
}: {
  selected?: boolean;
  label?: string;
}) {
  return (
    <button className={`fig-menubar-item ${selected ? "is-selected" : ""}`}>
      <span className="fig-menubar-square" />
      <span>{label}</span>
      <small>{selected ? "edit" : "copy"}</small>
    </button>
  );
}

export function MenuBar() {
  return (
    <nav className="fig-menu-bar">
      <MenubarItem label="BOY" selected />
      <MenubarItem label="BOY" />
      <MenubarItem label="BOY" />
    </nav>
  );
}

export function ChatBox({ state = "Default" }: { state?: ChatBoxState }) {
  const value =
    state === "Fill in text" ? "Rename Number of People" : state === "AI Editor" ? "Rewrite and improve this option title" : "";
  return (
    <div className="fig-chat-box">
      <input placeholder="Ask for changes..." defaultValue={value} />
      <button type="button">{state === "AI Editor" ? "Generate image" : "Send"}</button>
      {state === "AI Editor" ? (
        <div className="fig-chat-actions">
          <button type="button">Edit character quantities</button>
          <button type="button">Set as default</button>
        </div>
      ) : null}
    </div>
  );
}

export function BaseToggle({
  state = "Default",
  label = "Man",
}: {
  state?: BaseState;
  label?: string;
}) {
  return (
    <label className={`fig-base-toggle is-${state.toLowerCase()}`}>
      <span className="fig-base-dot" aria-hidden />
      <span>{label}</span>
    </label>
  );
}

export function MultiOption({
  type = "Text",
  state = "Default",
  text = "Text",
}: {
  type?: MultiOptionType;
  state?: MultiOptionState;
  text?: string;
}) {
  return (
    <button
      type="button"
      className={`fig-multi-option type-${type.toLowerCase()} state-${state.toLowerCase()}`}
    >
      {type === "Color" ? <span className="fig-multi-color" /> : null}
      {type === "Clipart" ? <span className="fig-multi-clipart" /> : null}
      <span>{text}</span>
    </button>
  );
}

export function SelectBox({
  state = "Default",
}: {
  state?: SelectState;
}) {
  return (
    <label className={`fig-select-box is-${state.toLowerCase()}`}>
      <span>Option List</span>
      <span>&or;</span>
    </label>
  );
}

export function StatusChip({
  state = "Default",
}: {
  state?: StatusState;
}) {
  return (
    <span className={`fig-status-chip is-${state.toLowerCase()}`}>
      {state === "Loading" ? <span className="fig-spinner tiny" aria-hidden /> : null}
      <span>{state}</span>
    </span>
  );
}

export function VerticalLine({ state = "Waiting" }: { state?: LineState }) {
  return (
    <div className="fig-line">
      <span className={`fig-line-dot ${state === "Done" ? "is-done" : ""}`} />
      <span className="fig-line-bar" />
    </div>
  );
}

export function ProgressBarVertical() {
  return (
    <div className="fig-progress-vertical">
      <VerticalLine state="Done" />
      <VerticalLine state="Done" />
      <VerticalLine state="Waiting" />
      <VerticalLine state="Waiting" />
    </div>
  );
}

export function PreviewModeSwitch({
  mode = "Edit option",
}: {
  mode?: PreviewModeState;
}) {
  return (
    <div className="fig-preview-switch">
      <button type="button" className={mode === "Edit option" ? "active" : ""}>
        Edit mode
      </button>
      <button type="button" className={mode === "Buyer preview" ? "active" : ""}>
        Preview mode
      </button>
    </div>
  );
}

const OPTION_VALUES = [1, 2, 3, 4, 5, 6];

export function OptionCard({
  type = "1",
  status = "Default",
}: {
  type?: OptionCardType;
  status?: OptionCardStatus;
}) {
  const normalized = toStateClass(status);
  return (
    <article className={`fig-option-card type-${type} status-${normalized}`}>
      <header>
        <small>Number of Dogs *</small>
        {type === "2" ? <input placeholder="Enter name" /> : null}
      </header>
      <div className="fig-option-values">
        {OPTION_VALUES.map((item, index) => (
          <button
            key={item}
            type="button"
            className={
              status === "Hover specific value" && index === 0
                ? "is-focused"
                : status === "Selected" && index === 1
                  ? "is-selected"
                  : ""
            }
          >
            {item}
          </button>
        ))}
      </div>
      {status === "Double click" || status === "Click edit" ? (
        <input className="fig-inline-input" defaultValue="Rename value" />
      ) : null}
      {status === "Select & move" || status === "Select & Move" ? (
        <footer>
          <span>Move</span>
        </footer>
      ) : null}
    </article>
  );
}

export function InlineOption({
  state = "Default",
}: {
  state?: InlineOptionState;
}) {
  return (
    <label className={`fig-inline-option is-${state.toLowerCase()}`}>
      <span>Dog #1</span>
      {state === "Edit" ? <input defaultValue="Dog #1" /> : <span>&gt;</span>}
    </label>
  );
}

export function MenuItem({
  state = "Close",
}: {
  state?: MenuItemState;
}) {
  return (
    <div className={`fig-menu-item is-${state.toLowerCase()}`}>
      <button type="button">
        <span>Option List</span>
        <span>{state === "Open" ? "^" : "v"}</span>
      </button>
      {state === "Open" ? (
        <div className="fig-menu-content">
          <p>Edit character quantities</p>
          <p>Set as default</p>
        </div>
      ) : null}
    </div>
  );
}

export function Heading({
  state = "Default",
  title = "Set up personalization options",
}: {
  state?: HeadingState;
  title?: string;
}) {
  return (
    <header className={`fig-heading is-${state.toLowerCase()}`}>
      <strong>{title}</strong>
      <button type="button">+</button>
    </header>
  );
}

export function CoverCard({ loading = false }: { loading?: boolean }) {
  return (
    <article className={`fig-cover ${loading ? "is-loading" : ""}`}>
      <div className="fig-cover-media" />
      <button type="button">Edit layout</button>
    </article>
  );
}

export function AiChatFloating({
  state = "Default",
}: {
  state?: FloatingState;
}) {
  const showActions = state === "More act" || state === "Generate image";
  return (
    <div className={`fig-ai-floating state-${toStateClass(state)}`}>
      <input
        placeholder="Ask for changes..."
        defaultValue={state === "Click-Fill" ? "Make text concise and more playful" : ""}
      />
      <button type="button">{state === "Generate image" ? "Generate image" : "AI"}</button>
      {showActions ? (
        <div className="fig-ai-actions">
          <button type="button">Ask for changes</button>
          <button type="button">Generate image</button>
        </div>
      ) : null}
    </div>
  );
}

export function AiButton({
  state = "Default",
}: {
  state?: AiButtonState;
}) {
  return (
    <button className={`fig-ai-button is-${state.toLowerCase()}`} type="button">
      {state === "Selected" ? "AI is active" : "AI"}
    </button>
  );
}

export function ValuesRow({
  state = "Default",
}: {
  state?: ValuesState;
}) {
  return (
    <label className={`fig-values-row state-${toStateClass(state)}`}>
      <span>Dog Name</span>
      <input defaultValue={state === "Edit" ? "Dog Breed" : ""} placeholder="Enter name" />
      {state === "Set as default" ? <button type="button">Set as default</button> : null}
    </label>
  );
}

export function LayoutGenCard({
  state = "Default",
}: {
  state?: LayoutGenState;
}) {
  return (
    <article className={`fig-layout-gen state-${toStateClass(state)}`}>
      <div className="fig-layout-image" />
      <button type="button">
        {state === "Gen AI" ? "Generate image..." : state === "Almost done" ? "Almost done..." : "Edit layout"}
      </button>
    </article>
  );
}

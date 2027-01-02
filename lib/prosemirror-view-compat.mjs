// novel 0.1.x imports __serializeForClipboard, which prosemirror-view replaced with a method
// on the editor view. next.config.js points "@tiptap/pm/view" here so novel keeps working
// with the current, patched prosemirror-view. Remove this once novel is upgraded.
export * from "prosemirror-view";

export const __serializeForClipboard = (view, slice) => view.serializeForClipboard(slice);

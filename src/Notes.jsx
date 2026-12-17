import React, { useState, useEffect } from "react";
import Markdown from "react-markdown";
import {
  Plus,
  Pin,
  Trash2,
  Pencil,
  Printer,
  Download,
  NotebookPen,
} from "lucide-react";
import { Modal, api, download } from "./common";
const colours = ["mint", "sky", "peach", "lilac", "lemon"];
const board = localStorage.getItem("board") || crypto.randomUUID();
localStorage.setItem("board", board);
const call = (path = "", method, data) =>
  api("/notes" + path, method, data, board);
function Body({ text }) {
  return (
    <Markdown skipHtml disallowedElements={["img"]}>
      {text}
    </Markdown>
  );
}
export default function Notes() {
  const [notes, set] = useState([]),
    [edit, open] = useState(null),
    [filter, tag] = useState(""),
    [q, search] = useState(""),
    [preview, show] = useState(false),
    [err, error] = useState("");
  const tags = [...new Set(notes.flatMap((n) => n.tags))];
  async function refresh() {
    try {
      const r = await call();
      set(r.data);
      error("");
    } catch (e) {
      error(e.message);
    }
  }
  useEffect(() => {
    refresh();
    const t = setInterval(() => {
      if (!document.hidden) refresh();
    }, 6000);
    window.onstorage = refresh;
    window.onfocus = refresh;
    return () => {
      clearInterval(t);
      window.onstorage = null;
      window.onfocus = null;
    };
  }, []);
  async function save(note, remove = false) {
    try {
      await call(
        note._id ? "/" + note._id : "",
        remove ? "DELETE" : note._id ? "PUT" : "POST",
        note,
      );
      open(null);
      show(false);
      tag("");
      search("");
      await refresh();
      localStorage.setItem("changed", crypto.randomUUID());
    } catch (e) {
      alert(e.message);
    }
  }
  const list = notes
    .filter(
      (n) =>
        (!filter || n.tags.includes(filter)) &&
        [n.title, n.content, ...n.tags]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort(
      (a, b) => b.pinned - a.pinned || b.createdAt.localeCompare(a.createdAt),
    );
  return (
    <>
      <div className="row">
        <div>
          <small>YOUR NOTEBOOK</small>
          <h1>NoteNest</h1>
        </div>
        <div className="actions">
          <button onClick={() => print()}>
            <Printer />
            Print / PDF
          </button>
          <button
            onClick={() =>
              download(
                notes
                  .map(
                    (n) =>
                      "# " +
                      n.title +
                      "\n\n" +
                      n.content +
                      "\n\n" +
                      n.tags.map((t) => "#" + t).join(" "),
                  )
                  .join("\n\n---\n\n"),
                "NoteNest.md",
              )
            }
          >
            <Download />
            All notes .md
          </button>
          <button
            className="primary"
            onClick={() =>
              open({
                title: "",
                content: "",
                tags: [],
                colour: "lemon",
                pinned: false,
              })
            }
          >
            <Plus />
            New note
          </button>
        </div>
      </div>
      <section className="actions">
        <input
          type="search"
          placeholder="Search notes and tags"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <button onClick={() => tag("")}>All ({notes.length})</button>
        {tags.map((t) => (
          <button
            key={t}
            className={filter === t ? "active" : ""}
            onClick={() => tag(t)}
          >
            #{t}
          </button>
        ))}
      </section>
      {err && <p role="alert">{err}</p>}
      {!list.length ? (
        <article className="empty">
          <NotebookPen />
          <h3>
            {notes.length ? "No matching notes" : "Capture your first idea"}
          </h3>
          Notes sync across tabs in this browser.
        </article>
      ) : (
        <section className="grid">
          {list.map((n) => (
            <article key={n._id} className={n.colour}>
              <div className="row">
                <small>
                  {n.pinned ? "PINNED · " : ""}
                  {new Date(n.createdAt).toLocaleDateString()}
                </small>
                <button
                  className="icon"
                  aria-label="Toggle pin"
                  onClick={() => save({ ...n, pinned: !n.pinned })}
                >
                  <Pin fill={n.pinned ? "currentColor" : "none"} />
                </button>
              </div>
              <h2>{n.title}</h2>
              <Body text={n.content} />
              {n.tags.map((t) => (
                <button key={t} className="tag" onClick={() => tag(t)}>
                  #{t}
                </button>
              ))}
              <div className="actions">
                <button
                  className="icon"
                  aria-label="Edit note"
                  onClick={() => open(n)}
                >
                  <Pencil />
                </button>
                <button
                  className="icon"
                  aria-label="Delete note"
                  onClick={() => confirm("Delete note?") && save(n, true)}
                >
                  <Trash2 />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
      {edit && (
        <Modal
          title={edit._id ? "Edit note" : "New note"}
          close={() => {
            open(null);
            show(false);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({
                ...edit,
                tags: [
                  ...new Set(
                    e.target.elements.tags.value
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean),
                  ),
                ],
              });
            }}
          >
            <label>
              Title
              <input
                required
                pattern=".*\S.*"
                maxLength="100"
                value={edit.title}
                onChange={(e) => open({ ...edit, title: e.target.value })}
              />
            </label>
            <button type="button" onClick={() => show(!preview)}>
              {preview ? "Edit" : "Preview"}
            </button>
            {preview ? (
              <div className="preview">
                <Body text={edit.content} />
              </div>
            ) : (
              <textarea
                placeholder="Write in Markdown…"
                maxLength="10000"
                value={edit.content}
                onChange={(e) => open({ ...edit, content: e.target.value })}
              />
            )}
            <label>
              Tags, separated by commas
              <input name="tags" defaultValue={edit.tags.join(", ")} />
            </label>
            <select
              aria-label="Card colour"
              value={edit.colour}
              onChange={(e) => open({ ...edit, colour: e.target.value })}
            >
              {colours.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <div>
              <input
                type="checkbox"
                checked={edit.pinned}
                onChange={(e) => open({ ...edit, pinned: e.target.checked })}
              />{" "}
              Pin to top
            </div>
            <button className="primary">Save note</button>
          </form>
        </Modal>
      )}
    </>
  );
}

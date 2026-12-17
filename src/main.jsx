import React from "react";
import { createRoot } from "react-dom/client";
import { NotebookPen } from "lucide-react";
import Page from "./Notes";
import "./style.css";
createRoot(document.querySelector("#root")).render(
  <>
    <header>
      <nav>
        <strong>
          <NotebookPen /> NoteNest
        </strong>
        <small>MARKDOWN NOTEBOOK</small>
      </nav>
    </header>
    <main>
      <Page />
    </main>
  </>,
);

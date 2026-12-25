"use client";

import { useId } from "react";
import { FiArchive, FiEdit2, FiExternalLink, FiMoreHorizontal, FiRotateCcw, FiTrash2 } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import styles from "./styles/ProjectActions.module.css";

// The popover API closes the menu on Escape and outside clicks, and keeps it
// above scrolling tables and neighbouring cards.
export function ProjectActions({ actions, project }) {
  const id = useId();
  const isArchived = project.status === "ARCHIVED";

  const items = [
    { icon: FiExternalLink, label: "Open project", run: actions.onOpen },
    ...(actions.canManage
      ? [
          { icon: FiEdit2, label: "Edit project", run: actions.onEdit },
          {
            icon: isArchived ? FiRotateCcw : FiArchive,
            label: isArchived ? "Restore project" : "Archive project",
            run: actions.onArchive,
          },
          { icon: FiTrash2, label: "Delete project", run: actions.onDelete, danger: true },
        ]
      : []),
  ];

  function place(event) {
    if (event.newState !== "open") return;

    const menu = event.currentTarget;
    const button = menu.previousElementSibling.getBoundingClientRect();
    const below = button.bottom + 6 + menu.offsetHeight < window.innerHeight;

    menu.style.top = `${below ? button.bottom + 6 : button.top - menu.offsetHeight - 6}px`;
    menu.style.left = `${Math.max(8, button.right - menu.offsetWidth)}px`;
  }

  return (
    <div className={styles.container}>
      <Button aria-label={`Actions for ${project.name}`} popoverTarget={id} size="icon" variant="ghost">
        <FiMoreHorizontal aria-hidden="true" />
      </Button>
      <div className={styles.menu} id={id} onToggle={place} popover="auto">
        {items.map(({ danger, icon: Icon, label, run }) => (
          <button
            className={danger ? styles.danger : ""}
            key={label}
            onClick={(event) => {
              event.currentTarget.parentElement.hidePopover();
              run(project);
            }}
            type="button"
          >
            <Icon aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
    </div>
  );
}

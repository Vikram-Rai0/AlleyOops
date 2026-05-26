// Brand palette — import from here, never hardcode hex strings in components.
export const CRIMSON = "#C8341A";
export const GREEN   = "#1D7245";
export const AMBER   = "#B45309";
export const BLUE    = "#185FA5";

export const STATUS_COLORS = {
  pending:        { bg: `${AMBER}18`,   text: AMBER   },
  confirmed:      { bg: `${GREEN}18`,   text: GREEN   },
  completed:      { bg: `${BLUE}18`,    text: BLUE    },
  auto_completed: { bg: "#FEF3C7",      text: "#92400E" },
  rejected:       { bg: `${CRIMSON}18`, text: CRIMSON },
  active:         { bg: `${GREEN}18`,   text: GREEN   },
  inactive:       { bg: `${CRIMSON}18`, text: CRIMSON },
};
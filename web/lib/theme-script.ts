// Plain constants, safe to import from Server Components (the hooks live in ./theme).

export const THEME_STORAGE_KEY = "theme";

/** Inline <head> script: applies the saved choice before the page paints, so there is no flash. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}})()`;

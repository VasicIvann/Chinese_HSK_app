/** Runs in the page before the first paint: puts the saved design on <html> (see lib/design.ts). */
export const DESIGN_SCRIPT = `try{var h=document.documentElement,d=localStorage.getItem("hsk.design");if(/^(porcelain|pixel|lanterns)$/.test(d))h.dataset.design=d;if(localStorage.getItem("hsk.designMotion")==="off")h.dataset.motion="off"}catch(e){}`;

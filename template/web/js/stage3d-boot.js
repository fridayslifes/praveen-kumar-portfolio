/* Versioned bridge loaded by app.js only when the hero stage approaches the viewport.
   Keeping the module import out of index.html means the stage code never joins the initial
   module graph. Three.js has a second dynamic import inside stage3d.js, so the engine is also
   fetched on demand. Reduced-motion and failed-WebGL paths never request either module. */
export { bootStage3D } from './stage3d.js?v=6';

/* A one-line bridge so a classic script can reach the ES module.

   stage3d.js is an ES module because it imports three.js, and ES modules cannot be loaded by a
   classic <script src>. app.js is classic and stays classic -- converting the whole site to modules
   would change how every existing file resolves and is not a change this feature needs.

   So this file is loaded as a module, and it hands the boot function to window. app.js then calls
   window.Stage3D(canvas) exactly as it called window.ParticleField before. The dynamic import of
   three.js stays inside the module, which is the point: the engine is only fetched when a stage
   actually asks for it.
*/

/* The version on this import is the cache-buster for stage3d.js, which no <script> tag references
   directly. Keep it equal to the stamp on this file's own tag in index.html and raise both
   together; without it a returning visitor keeps whatever stage3d.js their browser cached. */
import { bootStage3D } from './stage3d.js?v=3';

window.Stage3D = bootStage3D;

// app.js is deferred and runs after this module in document order, but the hero can be initialised
// before the module graph resolves on a slow connection. Announcing readiness lets app.js retry
// rather than silently losing the 3D layer.
window.dispatchEvent(new Event('stage3d:ready'));

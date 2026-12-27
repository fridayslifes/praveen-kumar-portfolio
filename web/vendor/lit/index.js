/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
/* Vendored entry for Lit 3 (see docs/lit-migration.md). The upstream lit/index.js re-exports the
   published sub-packages through bare specifiers, which a plain browser cannot resolve without an
   import map; this file points at the vendored siblings instead. Import surface is unchanged:
   import { LitElement, html } from '../vendor/lit/index.js' */
import './reactive-element.js';
import './lit-html.js';
export * from './lit-element.js';
export * from './is-server.js';

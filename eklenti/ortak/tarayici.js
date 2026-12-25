"use strict";
/* Firefox ve Chrome farkları tek yerde. Sayfada id="browser" olan bir öğe olabileceği için runtime.id'ye bakılır. */
if (!(globalThis.browser && globalThis.browser.runtime && globalThis.browser.runtime.id)) globalThis.browser = chrome;

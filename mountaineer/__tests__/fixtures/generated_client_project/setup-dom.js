const { JSDOM } = require("jsdom");

// Vue captures the document when imported. Install it first, keeping Node fetch.
const { window } = new JSDOM("<!DOCTYPE html><html><body></body></html>");
global.window = window;
global.document = window.document;
global.SVGElement = window.SVGElement;
global.Element = window.Element;

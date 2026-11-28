import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, test, expect } from "vitest";
import ejs from "ejs";
import inject from "light-my-request";
import app from "../index.js";
import haikus from "../haikus.json";

const templatePath = fileURLToPath(new URL("../views/index.ejs", import.meta.url));
const template = readFileSync(templatePath, "utf8");
const compiled = ejs.compile(template, { filename: templatePath });

// A larger page, to show how rendering scales with the number of haikus.
const manyHaikus = Array.from({ length: 100 }, (_, i) => haikus[i % haikus.length]);

describe("index template", () => {
  // Express only caches compiled views when NODE_ENV=production, so by
  // default every request compiles the template again.
  test("compile and render", async ({ bench }) => {
    const render = () => ejs.render(template, { haikus }, { filename: templatePath });
    expect(render()).toContain(haikus[0].image);
    await bench("compile and render", render).run();
  });

  test("render precompiled", async ({ bench }) => {
    const render = () => compiled({ haikus });
    expect(render()).toContain(haikus[0].image);
    await bench("render precompiled", render).run();
  });

  test("render precompiled, 100 haikus", async ({ bench }) => {
    const render = () => compiled({ haikus: manyHaikus });
    expect(render().split("haiku-containers").length).toBe(101);
    await bench("render precompiled, 100 haikus", render).run();
  });
});

// Requests go through the full Express stack in memory, without a socket.
describe("http", () => {
  test("GET /", async ({ bench }) => {
    const request = async () => await inject(app, { method: "GET", url: "/" });
    expect((await request()).statusCode).toBe(200);
    await bench("GET /", request).run();
  });
});

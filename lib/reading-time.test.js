import test from "node:test";
import assert from "node:assert/strict";
import { readingTime } from "./reading-time.js";

test("counts plain words at 220 wpm", () => {
  const words = Array(220).fill("word").join(" ");
  assert.equal(readingTime(words), 1);
});

test("rounds up past the boundary", () => {
  const words = Array(221).fill("word").join(" ");
  assert.equal(readingTime(words), 2);
});

test("never returns less than one minute", () => {
  assert.equal(readingTime(""), 1);
  assert.equal(readingTime("   "), 1);
});

test("strips HTML tags before counting", () => {
  const html = "<p>" + Array(440).fill("word").join(" ") + "</p>";
  assert.equal(readingTime(html), 2);
});

test("does not merge words across tag boundaries", () => {
  // <p>one</p><p>two</p> is two words, not one ("onetwo")
  assert.equal(readingTime("<p>one</p><p>two</p>"), 1);
  const many = Array(110).fill("<p>a b</p>").join("");
  assert.equal(readingTime(many), 1); // 220 words exactly
});

test("counts code block contents", () => {
  const code = "<pre><code>" + Array(220).fill("x").join(" ") + "</code></pre>";
  assert.equal(readingTime(code), 1);
});

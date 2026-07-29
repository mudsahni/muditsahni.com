import { readingTime } from "./lib/reading-time.js";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addFilter("readingTime", readingTime);
  eleventyConfig.addFilter("readableDate", (value) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
    }).format(value)
  );
  eleventyConfig.addCollection("posts", (api) =>
    api.getFilteredByTag("posts").filter((p) => !p.data.draft)
  );

  return {
    // Served from github.io/muditsahni.com/ until DNS points muditsahni.com
    // here. Every internal link goes through the `url` filter, which applies
    // this prefix. Set back to "/" when the custom domain goes live.
    pathPrefix: "/muditsahni.com/",
    dir: {
      input: "content",
      includes: "../_includes",
      data: "../_data",
      output: "_site",
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}

import { describe, expect, it } from "vitest";
import {
  isProjectImageKind,
  projectCoverPath,
  projectFolder,
  projectImagePath,
  rewriteProjectPath,
} from "./paths";

describe("project storage paths", () => {
  it("builds {user}/{project}/{kind}.jpg paths", () => {
    expect(projectFolder("u1", "p1")).toBe("u1/p1");
    expect(projectImagePath("u1", "p1", "original")).toBe("u1/p1/original.jpg");
    expect(projectImagePath("u1", "p1", "render-abc_1")).toBe("u1/p1/render-abc_1.jpg");
  });

  it("only allows known image kinds", () => {
    expect(isProjectImageKind("thumbnail")).toBe(true);
    expect(isProjectImageKind("render-d1")).toBe(true);
    expect(isProjectImageKind("render-")).toBe(false);
    expect(isProjectImageKind("render-../../x")).toBe(false);
    expect(isProjectImageKind("avatar")).toBe(false);
  });

  it("rewrites paths into a duplicated project's folder", () => {
    expect(rewriteProjectPath("u1/p1/original.jpg", "u1/p1", "u1/p2")).toBe("u1/p2/original.jpg");
    expect(rewriteProjectPath("u1/p10/original.jpg", "u1/p1", "u1/p2")).toBe("u1/p10/original.jpg");
  });

  it("prefers the thumbnail for dashboard covers", () => {
    expect(projectCoverPath({ thumbnail_path: "t.jpg", original_image_path: "o.jpg" })).toBe("t.jpg");
    expect(projectCoverPath({ thumbnail_path: null, original_image_path: "o.jpg" })).toBe("o.jpg");
    expect(projectCoverPath({ thumbnail_path: null, original_image_path: null })).toBeNull();
  });
});

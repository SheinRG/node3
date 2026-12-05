/**
 * Thrown when point correspondences cannot define a perspective mapping:
 * repeated points, three collinear points, a non-convex facade outline or a
 * (numerically) singular system. The UI can show `message` to the user.
 */
export class HomographyError extends Error {
  readonly code = "DEGENERATE" as const;

  constructor(message: string) {
    super(message);
    this.name = "HomographyError";
  }
}

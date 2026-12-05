/**
 * Solves the square system A · x = b by Gaussian elimination with partial
 * pivoting. Inputs are not mutated. Returns null when a pivot is (numerically)
 * zero, i.e. the system has no unique solution.
 *
 * `tolerance` is absolute, so callers should pass well-scaled systems
 * (computeHomography normalises its points first).
 */
export function solveLinearSystem(
  matrix: readonly (readonly number[])[],
  rhs: readonly number[],
  tolerance = 1e-10,
): number[] | null {
  const n = rhs.length;
  if (matrix.length !== n || matrix.some((row) => row.length !== n)) {
    throw new RangeError("solveLinearSystem expects a square matrix matching rhs");
  }
  const aug = matrix.map((row, i) => [...row, rhs[i]]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivot][col])) pivot = r;
    }
    // `!(x > tol)` also catches NaN.
    if (!(Math.abs(aug[pivot][col]) > tolerance)) return null;
    [aug[col], aug[pivot]] = [aug[pivot], aug[col]];

    for (let r = col + 1; r < n; r++) {
      const factor = aug[r][col] / aug[col][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) aug[r][c] -= factor * aug[col][c];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let acc = aug[r][n];
    for (let c = r + 1; c < n; c++) acc -= aug[r][c] * x[c];
    x[r] = acc / aug[r][r];
  }
  return x.every(Number.isFinite) ? x : null;
}

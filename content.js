function parseZipBoardFromPage() {
  const grid = document.querySelector('[data-testid="interactive-grid"]');
  if (!grid) {
    throw new Error("Zip grid not found on this page.");
  }

  const cellNodes = Array.from(
    grid.querySelectorAll('[data-testid^="cell-"]')
  );

  // Find max index actually used
  let maxIdx = -1;
  for (const cell of cellNodes) {
    const idx = parseInt(cell.getAttribute('data-cell-idx'), 10);
    if (!Number.isNaN(idx) && idx > maxIdx) maxIdx = idx;
  }
  if (maxIdx < 0) {
    throw new Error("No cells with data-cell-idx found.");
  }

  // Grid size N from CSS var or fallback
  let N = parseInt(grid.style.getPropertyValue('--d01a2c72'), 10);
  if (!N || Number.isNaN(N)) {
    N = Math.round(Math.sqrt(maxIdx + 1));
  }

  // One wall record per cell
  const walls = Array.from({ length: maxIdx + 1 }, () => ({
    left: false,
    right: false,
    down: false,  // "up" will be inferred from cell above's down
  }));

  const numToCell = {};

  // First pass: read walls + numbers
  for (const cell of cellNodes) {
    const idx = parseInt(cell.getAttribute('data-cell-idx'), 10);
    if (Number.isNaN(idx)) continue;

    // All wall divs have that base class cluster
    const wallDivs = cell.querySelectorAll(
      '.eaf0c905.d96d66b1.d6ea0753.bf950316.c120581d'
    );

    wallDivs.forEach((w) => {
      const cl = w.classList;
      if (cl.contains('dd185cab')) {
        walls[idx].right = true;
      }
      if (cl.contains('_30c7ac6a')) {
        walls[idx].left = true;
      }
      if (cl.contains('_2f62539a')) {
        // (the extra _6d9f..., _74f..., _4fcf... are just variants)
        walls[idx].down = true;
      }
    });

    // waypoints (numbers)
    const contentDiv = cell.querySelector('[data-cell-content="true"]');
    if (contentDiv) {
      const num = parseInt(contentDiv.textContent.trim(), 10);
      if (!Number.isNaN(num)) {
        numToCell[num] = idx;
      }
    }
  }

  // Second pass: build adjacency respecting walls
  const boardState = Array.from({ length: maxIdx + 1 }, () => []);

  for (let idx = 0; idx <= maxIdx; idx++) {
    const row = Math.floor(idx / N);
    const col = idx % N;
    const neigh = [];

    // UP: blocked if the cell above has a "down" wall
    if (row > 0) {
      const upIdx = idx - N;
      if (!walls[upIdx].down) {
        neigh.push(upIdx);
      }
    }

    // DOWN: blocked if *this* cell has a "down" wall
    if (row < N - 1) {
      const downIdx = idx + N;
      if (!walls[idx].down) {
        neigh.push(downIdx);
      }
    }

    // LEFT: blocked if this cell has a "left" wall
    // (optionally also check neighbor.right if you ever see asymmetries)
    if (col > 0) {
      const leftIdx = idx - 1;
      if (!walls[idx].left && !walls[leftIdx].right) {
        neigh.push(leftIdx);
      }
    }

    // RIGHT: blocked if this cell has a "right" wall
    if (col < N - 1) {
      const rightIdx = idx + 1;
      if (!walls[idx].right && !walls[rightIdx].left) {
        neigh.push(rightIdx);
      }
    }

    boardState[idx] = neigh;
  }

  // Build waypoints array [cellIndexOf1, cellIndexOf2, ...]
  const numbers = Object.keys(numToCell).map(Number).sort((a, b) => a - b);
  const waypoints = numbers.map((n) => numToCell[n]);

  console.log("Parsed Zip board w/ hardcoded walls:", { N, walls, boardState, waypoints });
  return { boardState, waypoints, size: N };
}


function drawSolutionWithArrowKeys(solutionPath, N) {
  const grid = document.querySelector('[data-testid="interactive-grid"]');
  if (!grid) {
    console.error("Grid not found, cannot draw solution.");
    return;
  }

  const startIdx = solutionPath[0];
  const startCell = grid.querySelector(`[data-cell-idx="${startIdx}"]`);
  if (!startCell) {
    console.error("Start cell not found for index", startIdx);
    return;
  }

  // Put focus on the game by clicking the starting cell
  startCell.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  startCell.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  startCell.click();
  if (typeof startCell.focus === "function") {
    startCell.focus();
  }

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function sendArrow(direction) {
    const map = {
      up:    { key: "ArrowUp",    code: "ArrowUp",    keyCode: 38, which: 38 },
      down:  { key: "ArrowDown",  code: "ArrowDown",  keyCode: 40, which: 40 },
      left:  { key: "ArrowLeft",  code: "ArrowLeft",  keyCode: 37, which: 37 },
      right: { key: "ArrowRight", code: "ArrowRight", keyCode: 39, which: 39 },
    };
    const opts = {
      ...map[direction],
      bubbles: true,
      cancelable: true,
    };

    document.dispatchEvent(new KeyboardEvent("keydown", opts));
    document.dispatchEvent(new KeyboardEvent("keyup", opts));
  }

  (async () => {
    for (let i = 1; i < solutionPath.length; i++) {
      const prev = solutionPath[i - 1];
      const curr = solutionPath[i];
      const delta = curr - prev;

      let dir = null;
      if (delta === 1) dir = "right";
      else if (delta === -1) dir = "left";
      else if (delta === N) dir = "down";
      else if (delta === -N) dir = "up";
      else {
        console.warn("Non-adjacent step in solution:", prev, "->", curr);
        continue;
      }

      await sleep(15); // tweak for speed
      sendArrow(dir);
    }
  })();
}



/**
* Solves a given boardstate recursively.
*
* @param  {array} boardstate_ An array of size n*n, representing the zip game grid.
*   - each element of the array are the possible connections of a given cell.
*   - that is done in order to deal with walls.
* 
* @param  {array} waypoints_ An array containing which cell each number is.
*   - example: numberindex = [2, 4, 6] means that we start at index 2,
*   have to go through index 4 and end at index 6.
*
* @param {Array} visited_ Keeps track of already visited cells.
*
* @param {Array} solutionPath_ Solution for the game.
*
* @return {array} The cell order in which the solution line has to be drawn.
*/
function recursiveSolveGame(boardState_, waypoints_, visited_, solutionPath_) {
    const current_cell = solutionPath_.at(-1);

    // base case: all cells used AND last waypoint reached
    if (solutionPath_.length === boardState_.length &&
        current_cell === waypoints_[waypoints_.length - 1]) {
        return true; // found full valid path
    }

    const next_cells = boardState_[current_cell];

    if (!Array.isArray(next_cells)) {
        console.error("Invalid next_cells for current_cell", current_cell, next_cells, boardState_);
        return false; // dead end
    }

    for (const next_cell of next_cells) {
        // Ignores if next cell was already visited
        if (visited_.includes(next_cell)) continue;

        // try move
        visited_.push(next_cell);
        solutionPath_.push(next_cell);

        // Check waypoints
        let invalidWaypointOrder = false;
        const waypointIndex = waypoints_.indexOf(next_cell);
        if (waypointIndex !== -1) {
            // next_cell is a waypoint
            for (let i = 0; i < waypointIndex; i++) {
                if (!visited_.includes(waypoints_[i])) {
                    invalidWaypointOrder = true;
                    break;
                }
            }
        }

        if (invalidWaypointOrder) {
            // undo move and try another neighbor
            solutionPath_.pop();
            visited_.pop();
            continue; // this continues the for (next_cell of next_cells) loop
        }

        if (recursiveSolveGame(boardState_, waypoints_, visited_, solutionPath_)) {
            return true; // Upstrem success
        }

        // If not success, backtrack
        solutionPath_.pop();
        visited_.pop(); // if you always push at end, pop is fine
    }
    return false;
}


/**
* Calls recursive solver to solve a given boardstate.
*
* @param  {array} boardstate an array of size n*n, representing the zip game grid.
*   - each element of the array represents the possible indexes connections of a given cell.
*   - example: boardState_ = [ [1, 4], [1, 5, 3] ] means that cell 0 connects to cell 1 and 4
*   and cell 1 connect to cell 1, 5 and 3.
*   - that is done in order to deal with walls.
* 
* @param  {array} waypoints_ an array containing which cell each number is.
*   - example: numberindex = [2, 4, 6] means that we start at index 2,
*   have to go through index 4 and end at index 6.
*
* @return {array} the cell order in which the solution line has to be drawn.
*/
function solveGame(boardState_, waypoints_) {
    const visited = [waypoints_[0]];
    const solutionPath = [waypoints_[0]];

    const ok = recursiveSolveGame(boardState_, waypoints_, visited, solutionPath);
    return ok ? solutionPath : null; // or [] if no solution
}

console.log("LinkedIn Game Helper: content script injected!");

try {
  const { boardState, waypoints, size: N } = parseZipBoardFromPage();
  const solution = solveGame(boardState, waypoints);
  console.log("Solution:", solution);

  if (solution) {
    drawSolutionWithArrowKeys(solution, N);
  } else {
    console.warn("No solution found.");
  }
} catch (e) {
  console.error("Zip solver error:", e);
}


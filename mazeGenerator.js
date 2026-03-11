const OFFSETS = [
  { key: "top", opposite: "bottom", dr: -1, dc: 0 },
  { key: "right", opposite: "left", dr: 0, dc: 1 },
  { key: "bottom", opposite: "top", dr: 1, dc: 0 },
  { key: "left", opposite: "right", dr: 0, dc: -1 },
];

function createCell(row, col) {
  return {
    row,
    col,
    visited: false,
    walls: {
      top: true,
      right: true,
      bottom: true,
      left: true,
    },
  };
}

function shuffle(items) {
  const clone = [...items];

  for (let index = clone.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [clone[index], clone[swapIndex]] = [clone[swapIndex], clone[index]];
  }

  return clone;
}

function getCell(grid, row, col) {
  return grid[row]?.[col] ?? null;
}

export function generateMaze(rows, cols) {
  const grid = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => createCell(row, col)),
  );
  const stack = [];
  let current = grid[0][0];
  let visitedCount = 1;
  current.visited = true;

  while (visitedCount < rows * cols) {
    const neighbors = shuffle(OFFSETS)
      .map((offset) => ({
        offset,
        cell: getCell(grid, current.row + offset.dr, current.col + offset.dc),
      }))
      .filter(({ cell }) => cell && !cell.visited);

    if (neighbors.length) {
      const { offset, cell } = neighbors[0];
      current.walls[offset.key] = false;
      cell.walls[offset.opposite] = false;
      stack.push(current);
      current = cell;
      current.visited = true;
      visitedCount += 1;
    } else {
      current = stack.pop();
    }
  }

  for (const row of grid) {
    for (const cell of row) {
      delete cell.visited;
    }
  }

  grid[0][0].walls.left = false;
  grid[rows - 1][cols - 1].walls.right = false;

  return {
    rows,
    cols,
    grid,
    start: { row: 0, col: 0 },
    exit: { row: rows - 1, col: cols - 1 },
  };
}

export function getMazeCell(maze, row, col) {
  return maze.grid[row]?.[col] ?? null;
}

export function canMove(maze, row, col, directionKey) {
  const offset = OFFSETS.find((item) => item.key === directionKey);
  const currentCell = getMazeCell(maze, row, col);

  if (!offset || !currentCell || currentCell.walls[directionKey]) {
    return false;
  }

  return Boolean(getMazeCell(maze, row + offset.dr, col + offset.dc));
}

export function getReachableNeighbors(maze, row, col) {
  const currentCell = getMazeCell(maze, row, col);

  if (!currentCell) {
    return [];
  }

  return OFFSETS.filter((offset) => !currentCell.walls[offset.key])
    .map((offset) => ({
      row: row + offset.dr,
      col: col + offset.dc,
    }))
    .filter((position) => getMazeCell(maze, position.row, position.col));
}

export function findShortestPathLength(maze) {
  const queue = [{ row: maze.start.row, col: maze.start.col, distance: 0 }];
  const visited = new Set([`${maze.start.row},${maze.start.col}`]);

  while (queue.length) {
    const current = queue.shift();

    if (current.row === maze.exit.row && current.col === maze.exit.col) {
      return current.distance;
    }

    for (const neighbor of getReachableNeighbors(maze, current.row, current.col)) {
      const key = `${neighbor.row},${neighbor.col}`;

      if (visited.has(key)) {
        continue;
      }

      visited.add(key);
      queue.push({
        row: neighbor.row,
        col: neighbor.col,
        distance: current.distance + 1,
      });
    }
  }

  return 0;
}

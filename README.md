# Maze Escape Protocol

Maze Escape Protocol is a standalone browser maze game built with HTML, CSS, and JavaScript Canvas. Every run generates a new solvable maze, the maze size increases over five levels, and the later stages add fog-of-war plus timer pressure.

## Features

- Random maze generation on every new run
- Five levels with increasing maze size and difficulty
- Entrance at the top-left sector and exit at the opposite side
- Movement with `WASD` or arrow keys
- Collision-safe movement that respects maze walls
- Elapsed timer, optional time limits, move counter, and cumulative score
- Level complete, timeout, start, and full game completion screens
- Best score and fastest full-run persistence with `localStorage`
- Animated player movement and fog-of-war on advanced levels

## Maze Generation Algorithm

The game uses **Recursive Backtracking (depth-first search)** to build each maze:

1. Start from the first cell in the grid.
2. Randomly visit an unvisited neighbor.
3. Remove the wall between the current cell and that neighbor.
4. Continue until no unvisited neighbors remain.
5. Backtrack through the stack until the full grid has been visited.

Because the algorithm creates a spanning tree across the grid, every generated maze is connected and therefore solvable. The game also computes the shortest path length with a breadth-first search pass for scoring and HUD feedback.

## Screenshots

![Start Screen Preview](./assets/preview-start.svg)

![Gameplay Preview](./assets/preview-play.svg)

## Project Structure

```text
maze-game/
├── assets/
│   ├── preview-play.svg
│   └── preview-start.svg
├── game.js
├── index.html
├── levels.js
├── main.js
├── mazeGenerator.js
├── player.js
├── style.css
└── timer.js
```

## How to Run

### Option 1: Open directly

Open `index.html` in a modern browser.

### Option 2: Run a local server

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Controls

- `W / A / S / D`: move through the maze
- `Arrow keys`: alternate movement controls
- `Enter` or `Space`: trigger the main overlay action
- `R`: retry the current level

## Scoring

The score combines:

- level difficulty
- maze size
- shortest path efficiency
- time remaining on timed levels or fast completion on untimed levels

## Notes

- Best score and fastest full run are stored in browser `localStorage`.
- Levels 4 and 5 enable fog-of-war and strict time limits.

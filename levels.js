export const LEVELS = [
  {
    name: "Orientation Grid",
    rows: 10,
    cols: 10,
    difficulty: 1,
    timeLimitSeconds: null,
    fog: false,
    visionRadius: 0,
    briefing:
      "Learn the movement rules, read the walls, and get comfortable tracing the cleanest path to the exit.",
  },
  {
    name: "Maintenance Wing",
    rows: 15,
    cols: 15,
    difficulty: 2,
    timeLimitSeconds: null,
    fog: false,
    visionRadius: 0,
    briefing:
      "The maze expands and the route count explodes. Cleaner movement matters more than raw speed.",
  },
  {
    name: "Core Grid",
    rows: 20,
    cols: 20,
    difficulty: 3,
    timeLimitSeconds: null,
    fog: false,
    visionRadius: 0,
    briefing:
      "The shortest path starts to matter. Too many dead-end checks will eat into your score margin.",
  },
  {
    name: "Pressure Chamber",
    rows: 24,
    cols: 24,
    difficulty: 4,
    timeLimitSeconds: 90,
    fog: true,
    visionRadius: 2.7,
    briefing:
      "Timer pressure is active and visibility is restricted. Commit early when you spot an opening.",
  },
  {
    name: "Blackout Labyrinth",
    rows: 28,
    cols: 28,
    difficulty: 5,
    timeLimitSeconds: 80,
    fog: true,
    visionRadius: 2.25,
    briefing:
      "The final maze is larger, darker, and tighter on time. Route discipline decides the run.",
  },
];

export function getLevelLabel(levelIndex) {
  return `Level ${levelIndex + 1}`;
}

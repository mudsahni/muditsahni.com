---
title: Number of Islands
group: 2
level: Medium
link: https://leetcode.com/problems/number-of-islands/
---

You’re given a grid of `"1"`s (land) and `"0"`s (water). Land cells that touch up, down, left or right belong to the same island. Diagonals don’t count. Everything beyond the edge of the grid is water. How many islands are there?

```text
1 1 0 0 0
1 1 0 0 0
0 0 1 0 0
0 0 0 1 1      →  3
```

## Understand the problem

*What is the unknown?* How many separate pieces of land there are. Sizes and shapes don’t matter.

*What is the condition?* Touching means sharing a side. In the picture the middle 1 sits at the corner of the first island and the corner of the last one, and belongs to neither. Three islands, not one.

> Count the islands in the picture. Now try to say exactly how you knew that the top-left four cells were one island and not four.

Your eye saw a blob. A program sees one cell at a time and has no idea what a blob is. That gap is the whole problem.

## Devise a plan

Suppose you’re in a small plane with a notebook, flying along the rows, looking straight down through a hole in the floor. You see land. Is this a new island, or another bit of one you’ve counted?

If you had a way to tell, the job would be easy: fly over everything and count the new ones.

So whenever you find new land, stop the plane, parachute down and deal with the entire island at once. Walk to every cell you can reach without getting your feet wet and paint it. Then climb back up and carry on flying. Next time you see land, check for paint. Painted means counted.

> You’ve landed on one cell. What are your instructions to yourself for painting the rest? They should fit in one sentence.

“Paint this cell, then do the same at each unpainted land neighbour.” That’s all. You will never have a plan of the island, and you don’t need one.

*Have you seen something like it?* It’s the paint bucket in every drawing program. Click once and the colour spreads until it hits an edge.

## Carry it out

```python
def num_islands(grid):
    rows, cols = len(grid), len(grid[0])

    def paint(r, c):
        if not (0 <= r < rows and 0 <= c < cols) or grid[r][c] != "1":
            return
        grid[r][c] = "0"
        paint(r + 1, c)
        paint(r - 1, c)
        paint(r, c + 1)
        paint(r, c - 1)

    islands = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                islands += 1
                paint(r, c)
    return islands
```

For paint we’ve used water. Once an island is counted we sink it. Dramatic, but it saves keeping a second grid.

Two details. The painting happens *before* the visits to the neighbours. The other way round, two neighbouring cells would send you back and forth between them for ever. And the check for falling off the map lives inside `paint`, at the top, so the four calls below can be careless.

## Look back

Why is the count right? We add one only when we meet unpainted land, and the whole island is painted before we move on, so no island is counted twice. Every land cell gets flown over, so none is missed.

Each cell is painted once and glanced at by up to four neighbours. That’s O(rows × cols). The space is the depth of the recursion, which can be the entire grid if it’s one long snake of land. Python gives up at about a thousand nested calls, so for big grids keep your own list of cells to visit:

```python
def sink(grid, r, c):
    waiting = [(r, c)]
    grid[r][c] = "0"
    while waiting:
        r, c = waiting.pop()
        for nr, nc in (r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1):
            if 0 <= nr < len(grid) and 0 <= nc < len(grid[0]) and grid[nr][nc] == "1":
                grid[nr][nc] = "0"
                waiting.append((nr, nc))
```

Ask before you destroy the input, too. “Do you mind if I modify the grid?” is a question interviewers like hearing.

The grid was a disguise. Underneath are things (cells) and connections (shared sides), and the question was how many separate clumps there are. Friend groups, connected computers and electrical circuits are the same question in other clothes.

**What people call it:** flood fill, or depth-first search on a grid.

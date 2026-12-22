---
title: Rotting Oranges
group: 6
level: Medium
link: https://leetcode.com/problems/rotting-oranges/
---

A grid holds empty cells (0), fresh oranges (1) and rotten oranges (2). Every minute, each fresh orange that shares a side with a rotten one goes rotten. How many minutes until there are no fresh oranges left? Return -1 if some will stay fresh for ever.

```text
2 1 1
1 1 0        →  4
0 1 1

2 1 1
0 1 1        →  -1
1 0 1
```

## Understand the problem

*What is the unknown?* A time. The moment the *last* fresh orange turns.

*Can the condition be satisfied?* Not always. In the second grid, the orange in the bottom-left corner has no neighbours except empty cells. Diagonals don’t spread rot, so it stays fresh and we answer -1.

> What’s the answer if there are no fresh oranges at the start? And if there are fresh ones and no rotten ones?

0, and -1. Settle those now. They cause more failures than the main idea does.

## Devise a plan

*Try it by hand.* On the first grid, write a small number on each orange for the minute it goes bad. The corner is 0. Its two neighbours are 1. Their neighbours are 2. You end up with 4 in the bottom right.

What are those numbers? The distance from the nearest rotten orange. And you filled them in as rings, all the ones, then all the twos.

*Have you seen something like it?* Level Order Traversal: clear one floor completely before starting on the next. A minute here is a floor there.

> What if there are several rotten oranges to begin with? Should you run the process once for each and compare?

No need. They all start spreading at the same moment, so put them all on the first floor together. The rings grow outwards at the same time, and each fresh orange gets caught by whichever reaches it first.

## Carry it out

```python
def oranges_rotting(grid):
    rows, cols = len(grid), len(grid[0])
    rotten, fresh = [], 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                rotten.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1

    minutes = 0
    while rotten and fresh:
        spreading = []
        for r, c in rotten:
            for nr, nc in (r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1):
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    spreading.append((nr, nc))
        rotten = spreading
        minutes += 1
    return -1 if fresh else minutes
```

Keeping a count of fresh ones answers two questions. It tells us when to stop, and at the end it tells us whether any survived.

`while rotten and fresh` also prevents a classic error, the extra minute. Without `and fresh`, the last ring would take one more turn, spread to nobody and still add a minute to the clock.

We mark an orange rotten when we *find* it, and not when its turn comes, so no orange joins the list twice.

## Look back

No fresh ones: the loop never starts, 0. Fresh but nothing rotten: the loop never starts and `fresh` isn’t zero, so -1.

Every cell is handled a fixed number of times: O(rows × cols) time and space.

*What made it work?* Everything spreads at the same speed. When each step costs the same, going ring by ring reaches each place by its shortest route. If some oranges took three minutes and others one, the rings would be the wrong shape and you’d need a more careful method.

And starting from many places at once costs nothing extra. “Distance to the *nearest* hospital” for each house on a map sounds like a lot of searches. It’s one search that begins at all the hospitals.

**What people call it:** multi-source breadth-first search.
